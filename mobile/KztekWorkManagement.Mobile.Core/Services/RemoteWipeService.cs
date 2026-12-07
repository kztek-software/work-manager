using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using KztekWorkManagement.Mobile.Storage;
using Microsoft.Data.Sqlite;

namespace KztekWorkManagement.Mobile.Services
{
    public enum RemoteWipeOutcome
    {
        NoAction = 0,
        KeepOfflineQueueForReLogin = 1,
        WipedAllLocalData = 2
    }

    public sealed record RemoteWipeResult(
        RemoteWipeOutcome Outcome,
        bool OfflineQueuePreserved,
        bool TokensCleared,
        int DeletedDatabaseFiles,
        int DeletedPhotoFiles,
        string SecurityMessage);

    public interface IRemoteWipeService
    {
        event Action<RemoteWipeResult>? RemoteWiped;

        /// <summary>
        /// Phân nhánh chuẩn EC-11 khi đồng bộ hoặc gọi API nhận lỗi xác thực:
        /// - HTTP 401 (đổi mật khẩu / hết hạn token): GIỮ NGUYÊN OfflineMutationQueue trên SQLite, chỉ yêu cầu đăng nhập lại.
        /// - HTTP 403 ACCOUNT_DEACTIVATED (hoặc remoteWipe=true): XÓA SẠCH 100% SQLite WAL, ảnh đệm & token ngay lập tức.
        /// </summary>
        Task<RemoteWipeResult> HandleAuthFailureAsync(
            int statusCode,
            string? errorCode = null,
            string? responseBodyJson = null,
            CancellationToken ct = default);

        /// <summary>
        /// Thực thi xóa sạch 100% dữ liệu cục bộ ngay lập tức (SQLite WAL/SHM + ảnh đệm hiện trường + ISecureTokenStore).
        /// </summary>
        Task<RemoteWipeResult> ExecuteRemoteWipeAsync(string reason, CancellationToken ct = default);
    }

    /// <summary>
    /// Dịch vụ Xóa Dữ Liệu Từ Xa (Remote Wipe — EC-11, PLAN-11 A4):
    /// Đảm bảo tài khoản bị thu hồi hoặc nghỉ việc không thể lưu giữ dữ liệu công ty trên thiết bị cá nhân,
    /// đồng thời bảo toàn 100% hàng đợi OfflineMutationQueue khi kỹ sư chỉ đổi mật khẩu (HTTP 401).
    /// </summary>
    public sealed class RemoteWipeService : IRemoteWipeService
    {
        public static readonly string[] KnownTokenKeys =
        {
            "auth_access_token",
            "auth_refresh_token",
            "auth_token",
            "refresh_token",
            "user_profile",
            "device_id",
            "server_session"
        };

        private readonly LocalSqliteStore? _sqliteStore;
        private readonly string _databasePath;
        private readonly string _photoCacheDirectory;
        private readonly ISecureTokenStore _tokenStore;
        private readonly IReadOnlyList<string> _tokenKeys;

        public event Action<RemoteWipeResult>? RemoteWiped;

        public RemoteWipeService(
            ISecureTokenStore tokenStore,
            string databasePath,
            string photoCacheDirectory,
            LocalSqliteStore? sqliteStore = null,
            IReadOnlyList<string>? tokenKeys = null)
        {
            _tokenStore = tokenStore ?? throw new ArgumentNullException(nameof(tokenStore));
            _databasePath = databasePath ?? throw new ArgumentNullException(nameof(databasePath));
            _photoCacheDirectory = photoCacheDirectory ?? string.Empty;
            _sqliteStore = sqliteStore;
            _tokenKeys = tokenKeys ?? KnownTokenKeys;
        }

        public async Task<RemoteWipeResult> HandleAuthFailureAsync(
            int statusCode,
            string? errorCode = null,
            string? responseBodyJson = null,
            CancellationToken ct = default)
        {
            // Nhánh 1 (EC-11): HTTP 401 — hết hạn phiên hoặc đổi mật khẩu
            // TUYỆT ĐỐI giữ nguyên OfflineMutationQueue & ảnh đệm SQLite để đồng bộ sau khi đăng nhập lại.
            if (statusCode == 401)
            {
                await _tokenStore.RemoveTokenAsync("auth_access_token", ct).ConfigureAwait(false);
                await _tokenStore.RemoveTokenAsync("auth_token", ct).ConfigureAwait(false);

                return new RemoteWipeResult(
                    Outcome: RemoteWipeOutcome.KeepOfflineQueueForReLogin,
                    OfflineQueuePreserved: true,
                    TokensCleared: false,
                    DeletedDatabaseFiles: 0,
                    DeletedPhotoFiles: 0,
                    SecurityMessage: "Phiên đăng nhập hết hạn hoặc mật khẩu vừa đổi. Dữ liệu cục bộ được giữ nguyên — vui lòng đăng nhập lại để tiếp tục đồng bộ.");
            }

            // Nhánh 2 (EC-11): HTTP 403 ACCOUNT_DEACTIVATED hoặc lệnh remoteWipe=true từ máy chủ
            var isAccountDeactivated = statusCode == 403 && IsRemoteWipeSignal(errorCode, responseBodyJson);
            if (isAccountDeactivated)
            {
                return await ExecuteRemoteWipeAsync(
                    "Tài khoản đã bị vô hiệu hóa hoặc thiết bị bị thu hồi từ xa (ACCOUNT_DEACTIVATED).",
                    ct).ConfigureAwait(false);
            }

            return new RemoteWipeResult(
                Outcome: RemoteWipeOutcome.NoAction,
                OfflineQueuePreserved: true,
                TokensCleared: false,
                DeletedDatabaseFiles: 0,
                DeletedPhotoFiles: 0,
                SecurityMessage: string.Empty);
        }

        public async Task<RemoteWipeResult> ExecuteRemoteWipeAsync(string reason, CancellationToken ct = default)
        {
            // 1. Xóa sạch 100% token & thông tin định danh trong Secure Storage
            foreach (var key in _tokenKeys)
            {
                ct.ThrowIfCancellationRequested();
                await _tokenStore.RemoveTokenAsync(key, ct).ConfigureAwait(false);
            }

            // 2. Giải phóng toàn bộ SQLite connection pool trước khi xóa tệp DB + WAL + SHM
            _sqliteStore?.Dispose();
            SqliteConnection.ClearAllPools();

            var deletedDbFiles = 0;
            foreach (var candidate in new[] { _databasePath, _databasePath + "-wal", _databasePath + "-shm" })
            {
                if (!string.IsNullOrWhiteSpace(candidate) && File.Exists(candidate))
                {
                    File.Delete(candidate);
                    deletedDbFiles++;
                }
            }

            // 3. Xóa sạch 100% ảnh đệm hiện trường & chữ ký số tạm
            var deletedPhotoFiles = 0;
            if (!string.IsNullOrWhiteSpace(_photoCacheDirectory) && Directory.Exists(_photoCacheDirectory))
            {
                foreach (var file in Directory.GetFiles(_photoCacheDirectory, "*", SearchOption.AllDirectories))
                {
                    File.Delete(file);
                    deletedPhotoFiles++;
                }

                foreach (var subDir in Directory.GetDirectories(_photoCacheDirectory))
                {
                    Directory.Delete(subDir, recursive: true);
                }
            }

            var result = new RemoteWipeResult(
                Outcome: RemoteWipeOutcome.WipedAllLocalData,
                OfflineQueuePreserved: false,
                TokensCleared: true,
                DeletedDatabaseFiles: deletedDbFiles,
                DeletedPhotoFiles: deletedPhotoFiles,
                SecurityMessage: string.IsNullOrWhiteSpace(reason)
                    ? "Đã xóa sạch 100% dữ liệu cục bộ theo lệnh an ninh từ quản trị viên."
                    : reason);

            RemoteWiped?.Invoke(result);
            return result;
        }

        private static bool IsRemoteWipeSignal(string? errorCode, string? responseBodyJson)
        {
            if (string.Equals(errorCode?.Trim(), "ACCOUNT_DEACTIVATED", StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }

            if (string.IsNullOrWhiteSpace(responseBodyJson))
            {
                return false;
            }

            try
            {
                using var doc = JsonDocument.Parse(responseBodyJson);
                var root = doc.RootElement;

                if (root.TryGetProperty("code", out var codeEl) &&
                    codeEl.ValueKind == JsonValueKind.String &&
                    string.Equals(codeEl.GetString(), "ACCOUNT_DEACTIVATED", StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }

                if (root.TryGetProperty("remoteWipe", out var wipeEl) && wipeEl.ValueKind == JsonValueKind.True)
                {
                    return true;
                }
            }
            catch (JsonException)
            {
                if (responseBodyJson.Contains("ACCOUNT_DEACTIVATED", StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }
            }

            return false;
        }
    }
}
