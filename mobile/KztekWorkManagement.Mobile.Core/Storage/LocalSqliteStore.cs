using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Data.Sqlite;

namespace KztekWorkManagement.Mobile.Storage
{
    public sealed record CachedProjectRecord(
        string Id,
        string Key,
        string Name,
        string UpdatedAtUtc,
        string PayloadJson);

    public sealed record CachedTaskRecord(
        string Id,
        string ProjectId,
        string Code,
        string Status,
        int Version,
        string UpdatedAtUtc,
        string PayloadJson);

    public sealed record CachedSopDocRecord(
        string Id,
        string ProjectId,
        string Title,
        string ContentMarkdown,
        int Version,
        string UpdatedAtUtc);

    public sealed record OfflineMutationRecord(
        long QueueId,
        string IdempotencyKey,
        string EntityType,
        string EntityId,
        string Method,
        string Endpoint,
        string PayloadJson,
        int BaseVersion,
        string CreatedAtUtc,
        int RetryCount,
        string Status);

    public sealed record PendingChunkUploadRecord(
        string UploadId,
        string IdempotencyKey,
        string TaskId,
        string LocalFilePath,
        string FileName,
        string MimeType,
        long TotalBytes,
        int ChunkSizeBytes,
        List<int> UploadedChunks,
        string? ServerSessionId,
        string MetadataJson,
        string Status);

    /// <summary>
    /// Kho dữ liệu cục bộ SQLite WAL 5 bảng (A4-FEAT-03):
    /// CachedProjects, CachedTasks, CachedSopDocs, OfflineMutationQueue, PendingChunkUploads.
    /// Đảm bảo đọc/ghi không khóa UI trong kịch bản mất mạng hầm B3 4 giờ.
    /// </summary>
    public sealed class LocalSqliteStore : IDisposable
    {
        private readonly string _connectionString;
        private readonly SemaphoreSlim _gate = new(1, 1);
        private bool _initialized;
        private bool _disposed;

        public string DatabasePath { get; }

        public LocalSqliteStore(string databasePath)
        {
            if (string.IsNullOrWhiteSpace(databasePath))
                throw new ArgumentException("Database path is required.", nameof(databasePath));

            DatabasePath = databasePath;
            var dir = Path.GetDirectoryName(databasePath);
            if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir))
            {
                Directory.CreateDirectory(dir);
            }

            var builder = new SqliteConnectionStringBuilder
            {
                DataSource = databasePath,
                Mode = SqliteOpenMode.ReadWriteCreate,
                Cache = SqliteCacheMode.Shared,
                DefaultTimeout = 5
            };
            _connectionString = builder.ToString();
        }

        public async Task InitializeAsync(CancellationToken ct = default)
        {
            if (_initialized) return;

            await _gate.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                if (_initialized) return;

                await using var conn = new SqliteConnection(_connectionString);
                await conn.OpenAsync(ct).ConfigureAwait(false);

                const string schemaSql = """
                    PRAGMA journal_mode=WAL;
                    PRAGMA synchronous=NORMAL;
                    PRAGMA foreign_keys=ON;

                    CREATE TABLE IF NOT EXISTS CachedProjects (
                        Id TEXT PRIMARY KEY,
                        Key TEXT NOT NULL,
                        Name TEXT NOT NULL,
                        UpdatedAtUtc TEXT NOT NULL,
                        PayloadJson TEXT NOT NULL
                    );

                    CREATE TABLE IF NOT EXISTS CachedTasks (
                        Id TEXT PRIMARY KEY,
                        ProjectId TEXT NOT NULL,
                        Code TEXT NOT NULL,
                        Status TEXT NOT NULL,
                        Version INTEGER NOT NULL DEFAULT 1,
                        UpdatedAtUtc TEXT NOT NULL,
                        PayloadJson TEXT NOT NULL
                    );
                    CREATE INDEX IF NOT EXISTS idx_cached_tasks_project ON CachedTasks(ProjectId);

                    CREATE TABLE IF NOT EXISTS CachedSopDocs (
                        Id TEXT PRIMARY KEY,
                        ProjectId TEXT NOT NULL,
                        Title TEXT NOT NULL,
                        ContentMarkdown TEXT NOT NULL,
                        Version INTEGER NOT NULL DEFAULT 1,
                        UpdatedAtUtc TEXT NOT NULL
                    );
                    CREATE INDEX IF NOT EXISTS idx_cached_sop_project ON CachedSopDocs(ProjectId);

                    CREATE TABLE IF NOT EXISTS OfflineMutationQueue (
                        QueueId INTEGER PRIMARY KEY AUTOINCREMENT,
                        IdempotencyKey TEXT NOT NULL UNIQUE,
                        EntityType TEXT NOT NULL,
                        EntityId TEXT NOT NULL,
                        Method TEXT NOT NULL,
                        Endpoint TEXT NOT NULL,
                        PayloadJson TEXT NOT NULL,
                        BaseVersion INTEGER NOT NULL DEFAULT 1,
                        CreatedAtUtc TEXT NOT NULL,
                        RetryCount INTEGER NOT NULL DEFAULT 0,
                        Status TEXT NOT NULL DEFAULT 'PENDING'
                    );
                    CREATE INDEX IF NOT EXISTS idx_mutation_status ON OfflineMutationQueue(Status, QueueId);

                    CREATE TABLE IF NOT EXISTS PendingChunkUploads (
                        UploadId TEXT PRIMARY KEY,
                        IdempotencyKey TEXT NOT NULL UNIQUE,
                        TaskId TEXT NOT NULL,
                        LocalFilePath TEXT NOT NULL,
                        FileName TEXT NOT NULL,
                        MimeType TEXT NOT NULL,
                        TotalBytes INTEGER NOT NULL,
                        ChunkSizeBytes INTEGER NOT NULL DEFAULT 1048576,
                        UploadedChunksJson TEXT NOT NULL DEFAULT '[]',
                        ServerSessionId TEXT NULL,
                        MetadataJson TEXT NOT NULL DEFAULT '{}',
                        Status TEXT NOT NULL DEFAULT 'PENDING'
                    );
                    CREATE INDEX IF NOT EXISTS idx_chunk_uploads_status ON PendingChunkUploads(Status);
                    """;

                await using var cmd = conn.CreateCommand();
                cmd.CommandText = schemaSql;
                await cmd.ExecuteNonQueryAsync(ct).ConfigureAwait(false);

                _initialized = true;
            }
            finally
            {
                _gate.Release();
            }
        }

        public async Task<string> GetJournalModeAsync(CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = "PRAGMA journal_mode;";
            var result = await cmd.ExecuteScalarAsync(ct).ConfigureAwait(false);
            return Convert.ToString(result, CultureInfo.InvariantCulture) ?? string.Empty;
        }

        public async Task<IReadOnlyList<string>> GetTableNamesAsync(CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            var tables = new List<string>();
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;";
            await using var reader = await cmd.ExecuteReaderAsync(ct).ConfigureAwait(false);
            while (await reader.ReadAsync(ct).ConfigureAwait(false))
            {
                tables.Add(reader.GetString(0));
            }
            return tables;
        }

        public async Task UpsertProjectAsync(CachedProjectRecord project, CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                INSERT INTO CachedProjects (Id, Key, Name, UpdatedAtUtc, PayloadJson)
                VALUES ($id, $key, $name, $updated, $payload)
                ON CONFLICT(Id) DO UPDATE SET
                    Key = excluded.Key,
                    Name = excluded.Name,
                    UpdatedAtUtc = excluded.UpdatedAtUtc,
                    PayloadJson = excluded.PayloadJson;
                """;
            cmd.Parameters.AddWithValue("$id", project.Id);
            cmd.Parameters.AddWithValue("$key", project.Key);
            cmd.Parameters.AddWithValue("$name", project.Name);
            cmd.Parameters.AddWithValue("$updated", project.UpdatedAtUtc);
            cmd.Parameters.AddWithValue("$payload", project.PayloadJson);
            await cmd.ExecuteNonQueryAsync(ct).ConfigureAwait(false);
        }

        public async Task<IReadOnlyList<CachedProjectRecord>> GetProjectsAsync(CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            var list = new List<CachedProjectRecord>();
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = "SELECT Id, Key, Name, UpdatedAtUtc, PayloadJson FROM CachedProjects ORDER BY Name;";
            await using var reader = await cmd.ExecuteReaderAsync(ct).ConfigureAwait(false);
            while (await reader.ReadAsync(ct).ConfigureAwait(false))
            {
                list.Add(new CachedProjectRecord(
                    reader.GetString(0),
                    reader.GetString(1),
                    reader.GetString(2),
                    reader.GetString(3),
                    reader.GetString(4)));
            }
            return list;
        }

        public async Task UpsertTaskAsync(CachedTaskRecord task, CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                INSERT INTO CachedTasks (Id, ProjectId, Code, Status, Version, UpdatedAtUtc, PayloadJson)
                VALUES ($id, $projectId, $code, $status, $version, $updated, $payload)
                ON CONFLICT(Id) DO UPDATE SET
                    ProjectId = excluded.ProjectId,
                    Code = excluded.Code,
                    Status = excluded.Status,
                    Version = excluded.Version,
                    UpdatedAtUtc = excluded.UpdatedAtUtc,
                    PayloadJson = excluded.PayloadJson;
                """;
            cmd.Parameters.AddWithValue("$id", task.Id);
            cmd.Parameters.AddWithValue("$projectId", task.ProjectId);
            cmd.Parameters.AddWithValue("$code", task.Code);
            cmd.Parameters.AddWithValue("$status", task.Status);
            cmd.Parameters.AddWithValue("$version", task.Version);
            cmd.Parameters.AddWithValue("$updated", task.UpdatedAtUtc);
            cmd.Parameters.AddWithValue("$payload", task.PayloadJson);
            await cmd.ExecuteNonQueryAsync(ct).ConfigureAwait(false);
        }

        public async Task<IReadOnlyList<CachedTaskRecord>> GetTasksAsync(string? projectId = null, CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            var list = new List<CachedTaskRecord>();
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            if (string.IsNullOrWhiteSpace(projectId))
            {
                cmd.CommandText = "SELECT Id, ProjectId, Code, Status, Version, UpdatedAtUtc, PayloadJson FROM CachedTasks ORDER BY UpdatedAtUtc DESC;";
            }
            else
            {
                cmd.CommandText = "SELECT Id, ProjectId, Code, Status, Version, UpdatedAtUtc, PayloadJson FROM CachedTasks WHERE ProjectId = $pid ORDER BY UpdatedAtUtc DESC;";
                cmd.Parameters.AddWithValue("$pid", projectId);
            }
            await using var reader = await cmd.ExecuteReaderAsync(ct).ConfigureAwait(false);
            while (await reader.ReadAsync(ct).ConfigureAwait(false))
            {
                list.Add(new CachedTaskRecord(
                    reader.GetString(0),
                    reader.GetString(1),
                    reader.GetString(2),
                    reader.GetString(3),
                    reader.GetInt32(4),
                    reader.GetString(5),
                    reader.GetString(6)));
            }
            return list;
        }

        public async Task UpsertSopDocAsync(CachedSopDocRecord doc, CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                INSERT INTO CachedSopDocs (Id, ProjectId, Title, ContentMarkdown, Version, UpdatedAtUtc)
                VALUES ($id, $projectId, $title, $content, $version, $updated)
                ON CONFLICT(Id) DO UPDATE SET
                    ProjectId = excluded.ProjectId,
                    Title = excluded.Title,
                    ContentMarkdown = excluded.ContentMarkdown,
                    Version = excluded.Version,
                    UpdatedAtUtc = excluded.UpdatedAtUtc;
                """;
            cmd.Parameters.AddWithValue("$id", doc.Id);
            cmd.Parameters.AddWithValue("$projectId", doc.ProjectId);
            cmd.Parameters.AddWithValue("$title", doc.Title);
            cmd.Parameters.AddWithValue("$content", doc.ContentMarkdown);
            cmd.Parameters.AddWithValue("$version", doc.Version);
            cmd.Parameters.AddWithValue("$updated", doc.UpdatedAtUtc);
            await cmd.ExecuteNonQueryAsync(ct).ConfigureAwait(false);
        }

        public async Task<IReadOnlyList<CachedSopDocRecord>> GetSopDocsAsync(string? projectId = null, CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            var list = new List<CachedSopDocRecord>();
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            if (string.IsNullOrWhiteSpace(projectId))
            {
                cmd.CommandText = "SELECT Id, ProjectId, Title, ContentMarkdown, Version, UpdatedAtUtc FROM CachedSopDocs ORDER BY Title;";
            }
            else
            {
                cmd.CommandText = "SELECT Id, ProjectId, Title, ContentMarkdown, Version, UpdatedAtUtc FROM CachedSopDocs WHERE ProjectId = $pid ORDER BY Title;";
                cmd.Parameters.AddWithValue("$pid", projectId);
            }
            await using var reader = await cmd.ExecuteReaderAsync(ct).ConfigureAwait(false);
            while (await reader.ReadAsync(ct).ConfigureAwait(false))
            {
                list.Add(new CachedSopDocRecord(
                    reader.GetString(0),
                    reader.GetString(1),
                    reader.GetString(2),
                    reader.GetString(3),
                    reader.GetInt32(4),
                    reader.GetString(5)));
            }
            return list;
        }

        public async Task<long> EnqueueMutationAsync(
            string idempotencyKey,
            string entityType,
            string entityId,
            string method,
            string endpoint,
            string payloadJson,
            int baseVersion = 1,
            CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                INSERT OR IGNORE INTO OfflineMutationQueue
                    (IdempotencyKey, EntityType, EntityId, Method, Endpoint, PayloadJson, BaseVersion, CreatedAtUtc, RetryCount, Status)
                VALUES
                    ($key, $entityType, $entityId, $method, $endpoint, $payload, $baseVersion, $created, 0, 'PENDING');
                SELECT QueueId FROM OfflineMutationQueue WHERE IdempotencyKey = $key;
                """;
            cmd.Parameters.AddWithValue("$key", idempotencyKey);
            cmd.Parameters.AddWithValue("$entityType", entityType);
            cmd.Parameters.AddWithValue("$entityId", entityId);
            cmd.Parameters.AddWithValue("$method", method);
            cmd.Parameters.AddWithValue("$endpoint", endpoint);
            cmd.Parameters.AddWithValue("$payload", payloadJson);
            cmd.Parameters.AddWithValue("$baseVersion", baseVersion);
            cmd.Parameters.AddWithValue("$created", DateTimeOffset.UtcNow.ToString("O"));
            var result = await cmd.ExecuteScalarAsync(ct).ConfigureAwait(false);
            return Convert.ToInt64(result, CultureInfo.InvariantCulture);
        }

        public async Task<IReadOnlyList<OfflineMutationRecord>> GetPendingMutationsAsync(CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            var list = new List<OfflineMutationRecord>();
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                SELECT QueueId, IdempotencyKey, EntityType, EntityId, Method, Endpoint, PayloadJson, BaseVersion, CreatedAtUtc, RetryCount, Status
                FROM OfflineMutationQueue
                WHERE Status IN ('PENDING', 'SYNCING')
                ORDER BY QueueId ASC;
                """;
            await using var reader = await cmd.ExecuteReaderAsync(ct).ConfigureAwait(false);
            while (await reader.ReadAsync(ct).ConfigureAwait(false))
            {
                list.Add(new OfflineMutationRecord(
                    reader.GetInt64(0),
                    reader.GetString(1),
                    reader.GetString(2),
                    reader.GetString(3),
                    reader.GetString(4),
                    reader.GetString(5),
                    reader.GetString(6),
                    reader.GetInt32(7),
                    reader.GetString(8),
                    reader.GetInt32(9),
                    reader.GetString(10)));
            }
            return list;
        }

        public async Task MarkMutationStatusAsync(long queueId, string status, bool incrementRetry = false, CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = incrementRetry
                ? "UPDATE OfflineMutationQueue SET Status = $status, RetryCount = RetryCount + 1 WHERE QueueId = $id;"
                : "UPDATE OfflineMutationQueue SET Status = $status WHERE QueueId = $id;";
            cmd.Parameters.AddWithValue("$status", status);
            cmd.Parameters.AddWithValue("$id", queueId);
            await cmd.ExecuteNonQueryAsync(ct).ConfigureAwait(false);
        }

        public async Task UpsertPendingChunkUploadAsync(PendingChunkUploadRecord record, CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                INSERT INTO PendingChunkUploads
                    (UploadId, IdempotencyKey, TaskId, LocalFilePath, FileName, MimeType, TotalBytes, ChunkSizeBytes, UploadedChunksJson, ServerSessionId, MetadataJson, Status)
                VALUES
                    ($uploadId, $key, $taskId, $path, $fileName, $mime, $totalBytes, $chunkSize, $uploadedJson, $sessionId, $meta, $status)
                ON CONFLICT(IdempotencyKey) DO UPDATE SET
                    UploadedChunksJson = excluded.UploadedChunksJson,
                    ServerSessionId = COALESCE(excluded.ServerSessionId, PendingChunkUploads.ServerSessionId),
                    MetadataJson = excluded.MetadataJson,
                    Status = excluded.Status;
                """;
            cmd.Parameters.AddWithValue("$uploadId", record.UploadId);
            cmd.Parameters.AddWithValue("$key", record.IdempotencyKey);
            cmd.Parameters.AddWithValue("$taskId", record.TaskId);
            cmd.Parameters.AddWithValue("$path", record.LocalFilePath);
            cmd.Parameters.AddWithValue("$fileName", record.FileName);
            cmd.Parameters.AddWithValue("$mime", record.MimeType);
            cmd.Parameters.AddWithValue("$totalBytes", record.TotalBytes);
            cmd.Parameters.AddWithValue("$chunkSize", record.ChunkSizeBytes);
            cmd.Parameters.AddWithValue("$uploadedJson", JsonSerializer.Serialize(record.UploadedChunks));
            cmd.Parameters.AddWithValue("$sessionId", (object?)record.ServerSessionId ?? DBNull.Value);
            cmd.Parameters.AddWithValue("$meta", string.IsNullOrWhiteSpace(record.MetadataJson) ? "{}" : record.MetadataJson);
            cmd.Parameters.AddWithValue("$status", record.Status);
            await cmd.ExecuteNonQueryAsync(ct).ConfigureAwait(false);
        }

        public async Task<IReadOnlyList<PendingChunkUploadRecord>> GetPendingChunkUploadsAsync(CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            var list = new List<PendingChunkUploadRecord>();
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                SELECT UploadId, IdempotencyKey, TaskId, LocalFilePath, FileName, MimeType, TotalBytes, ChunkSizeBytes, UploadedChunksJson, ServerSessionId, MetadataJson, Status
                FROM PendingChunkUploads
                WHERE Status IN ('PENDING', 'UPLOADING')
                ORDER BY UploadId ASC;
                """;
            await using var reader = await cmd.ExecuteReaderAsync(ct).ConfigureAwait(false);
            while (await reader.ReadAsync(ct).ConfigureAwait(false))
            {
                var uploadedJson = reader.GetString(8);
                var chunks = JsonSerializer.Deserialize<List<int>>(uploadedJson) ?? new List<int>();
                list.Add(new PendingChunkUploadRecord(
                    reader.GetString(0),
                    reader.GetString(1),
                    reader.GetString(2),
                    reader.GetString(3),
                    reader.GetString(4),
                    reader.GetString(5),
                    reader.GetInt64(6),
                    reader.GetInt32(7),
                    chunks,
                    reader.IsDBNull(9) ? null : reader.GetString(9),
                    reader.GetString(10),
                    reader.GetString(11)));
            }
            return list;
        }

        public async Task UpdateChunkUploadProgressAsync(
            string uploadId,
            string? serverSessionId,
            IReadOnlyList<int> uploadedChunks,
            string status,
            CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                UPDATE PendingChunkUploads
                SET ServerSessionId = COALESCE($sessionId, ServerSessionId),
                    UploadedChunksJson = $uploadedJson,
                    Status = $status
                WHERE UploadId = $uploadId;
                """;
            cmd.Parameters.AddWithValue("$sessionId", (object?)serverSessionId ?? DBNull.Value);
            cmd.Parameters.AddWithValue("$uploadedJson", JsonSerializer.Serialize(uploadedChunks));
            cmd.Parameters.AddWithValue("$status", status);
            cmd.Parameters.AddWithValue("$uploadId", uploadId);
            await cmd.ExecuteNonQueryAsync(ct).ConfigureAwait(false);
        }

        public async Task<(int PendingMutations, int PendingUploads)> GetPendingCountsAsync(CancellationToken ct = default)
        {
            await InitializeAsync(ct).ConfigureAwait(false);
            await using var conn = new SqliteConnection(_connectionString);
            await conn.OpenAsync(ct).ConfigureAwait(false);

            await using var cmd1 = conn.CreateCommand();
            cmd1.CommandText = "SELECT COUNT(*) FROM OfflineMutationQueue WHERE Status IN ('PENDING', 'SYNCING');";
            var m = Convert.ToInt32(await cmd1.ExecuteScalarAsync(ct).ConfigureAwait(false), CultureInfo.InvariantCulture);

            await using var cmd2 = conn.CreateCommand();
            cmd2.CommandText = "SELECT COUNT(*) FROM PendingChunkUploads WHERE Status IN ('PENDING', 'UPLOADING');";
            var u = Convert.ToInt32(await cmd2.ExecuteScalarAsync(ct).ConfigureAwait(false), CultureInfo.InvariantCulture);

            return (m, u);
        }

        public void Dispose()
        {
            if (_disposed) return;
            _disposed = true;
            _gate.Dispose();
            SqliteConnection.ClearAllPools();
        }
    }
}
