using System;
using System.Collections.Concurrent;
using System.Threading;
using System.Threading.Tasks;

namespace KztekWorkManagement.Mobile.Services
{
    /// <summary>
    /// Tầng lưu trữ token an toàn đa nền tảng (Android Keystore / iOS Keychain / Windows DPAPI).
    /// </summary>
    public interface ISecureTokenStore
    {
        Task SaveTokenAsync(string key, string value, CancellationToken ct = default);
        Task<string?> GetTokenAsync(string key, CancellationToken ct = default);
        Task RemoveTokenAsync(string key, CancellationToken ct = default);
    }

    public sealed class InMemorySecureTokenStore : ISecureTokenStore
    {
        private readonly ConcurrentDictionary<string, string> _store = new(StringComparer.Ordinal);

        public Task SaveTokenAsync(string key, string value, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(key)) throw new ArgumentException("Key không được rỗng", nameof(key));
            _store[key] = value;
            return Task.CompletedTask;
        }

        public Task<string?> GetTokenAsync(string key, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(key)) return Task.FromResult<string?>(null);
            return Task.FromResult(_store.TryGetValue(key, out var val) ? val : null);
        }

        public Task RemoveTokenAsync(string key, CancellationToken ct = default)
        {
            if (!string.IsNullOrWhiteSpace(key)) _store.TryRemove(key, out _);
            return Task.CompletedTask;
        }
    }

    public interface IBiometricAuthService
    {
        Task<bool> IsAvailableAsync(CancellationToken ct = default);
        Task<bool> AuthenticateAsync(string reason, CancellationToken ct = default);
    }

    public sealed class BiometricAuthService : IBiometricAuthService
    {
        private readonly bool _simulatedAvailable;

        public BiometricAuthService(bool simulatedAvailable = false)
        {
            _simulatedAvailable = simulatedAvailable;
        }

        public Task<bool> IsAvailableAsync(CancellationToken ct = default)
            => Task.FromResult(_simulatedAvailable);

        public Task<bool> AuthenticateAsync(string reason, CancellationToken ct = default)
            => Task.FromResult(_simulatedAvailable && !string.IsNullOrWhiteSpace(reason));
    }
}
