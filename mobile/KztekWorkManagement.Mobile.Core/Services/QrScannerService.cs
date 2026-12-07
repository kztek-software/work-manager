using System;
using System.Text.RegularExpressions;

namespace KztekWorkManagement.Mobile.Services
{
    public sealed record QrScanResult(
        bool IsValid,
        string RawPayload,
        string? ProjectId,
        string? TaskId,
        string? AssetCode,
        string? ErrorMessage);

    public interface IQrScannerService
    {
        QrScanResult ParsePayload(string? rawPayload);
    }

    /// <summary>
    /// Trình giải mã mã QR dán trên tủ thiết bị / barie / camera hiện trường (A4-FEAT-03).
    /// Hỗ trợ các định dạng chuẩn KZTEK:
    /// - KZTEK:PROJECT:{projectId}:TASK:{taskId}
    /// - KZTEK:TASK:{taskId}
    /// - KZTEK:ASSET:{assetCode}
    /// - https://.../projects/{projectId}/board?task={taskId}
    /// </summary>
    public sealed class QrScannerService : IQrScannerService
    {
        private static readonly Regex ProjectTaskPattern = new(
            @"^KZTEK:PROJECT:(?<project>[A-Za-z0-9_\-]+):TASK:(?<task>[A-Za-z0-9_\-]+)$",
            RegexOptions.Compiled | RegexOptions.IgnoreCase);

        private static readonly Regex TaskOnlyPattern = new(
            @"^KZTEK:TASK:(?<task>[A-Za-z0-9_\-]+)$",
            RegexOptions.Compiled | RegexOptions.IgnoreCase);

        private static readonly Regex AssetPattern = new(
            @"^KZTEK:ASSET:(?<asset>[A-Za-z0-9_\-\.]+)$",
            RegexOptions.Compiled | RegexOptions.IgnoreCase);

        private static readonly Regex WebUrlPattern = new(
            @"^https?://[^/\s]+/projects/(?<project>[A-Za-z0-9_\-]+)/(?:board|tasks)(?:\?[^#]*task=(?<task>[A-Za-z0-9_\-]+))?",
            RegexOptions.Compiled | RegexOptions.IgnoreCase);

        public QrScanResult ParsePayload(string? rawPayload)
        {
            var trimmed = (rawPayload ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmed))
            {
                return new QrScanResult(false, string.Empty, null, null, null, "Mã QR rỗng");
            }

            var ptMatch = ProjectTaskPattern.Match(trimmed);
            if (ptMatch.Success)
            {
                return new QrScanResult(
                    true,
                    trimmed,
                    ptMatch.Groups["project"].Value,
                    ptMatch.Groups["task"].Value,
                    null,
                    null);
            }

            var taskMatch = TaskOnlyPattern.Match(trimmed);
            if (taskMatch.Success)
            {
                return new QrScanResult(
                    true,
                    trimmed,
                    null,
                    taskMatch.Groups["task"].Value,
                    null,
                    null);
            }

            var assetMatch = AssetPattern.Match(trimmed);
            if (assetMatch.Success)
            {
                return new QrScanResult(
                    true,
                    trimmed,
                    null,
                    null,
                    assetMatch.Groups["asset"].Value,
                    null);
            }

            var urlMatch = WebUrlPattern.Match(trimmed);
            if (urlMatch.Success)
            {
                var taskVal = urlMatch.Groups["task"].Success ? urlMatch.Groups["task"].Value : null;
                return new QrScanResult(
                    true,
                    trimmed,
                    urlMatch.Groups["project"].Value,
                    taskVal,
                    null,
                    null);
            }

            return new QrScanResult(false, trimmed, null, null, null, "Mã QR không thuộc định dạng tủ thiết bị KZTEK");
        }
    }
}
