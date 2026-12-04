import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export interface PutObjectInput {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
  metadata?: Record<string, string>;
}

export interface StoredObjectResult {
  key: string;
  publicUrl: string;
  size: number;
  etag?: string;
}

export interface PresignedUrlOptions {
  key: string;
  method: "GET" | "PUT";
  expiresInSeconds?: number;
  contentType?: string;
  now?: Date;
}

export interface IStorageAdapter {
  readonly driver: "local" | "s3";
  putObject(input: PutObjectInput): Promise<StoredObjectResult>;
  getObject(key: string): Promise<{ body: Buffer; contentType: string } | null>;
  deleteObject(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  getSignedUrl(options: PresignedUrlOptions): Promise<string>;
  createPresignedPutUrl(
    key: string,
    expiresInSeconds?: number,
    contentType?: string
  ): Promise<string>;
  createPresignedGetUrl(key: string, expiresInSeconds?: number): Promise<string>;
}

export class StorageSecurityError extends Error {
  public readonly code = "UNSAFE_STORAGE_KEY";
  constructor(message: string) {
    super(message);
    this.name = "StorageSecurityError";
  }
}

/**
 * Chuẩn hóa khóa lưu trữ tương đối và từ chối tuyệt đối mọi nỗ lực Path Traversal (`..`, `\0`, `:`).
 */
export function normalizeSafeObjectKey(rawKey: string): string {
  if (!rawKey || typeof rawKey !== "string") {
    throw new StorageSecurityError("Storage object key must be a non-empty string");
  }
  if (rawKey.includes("\0") || rawKey.includes(":")) {
    throw new StorageSecurityError("Storage object key contains forbidden control or drive characters");
  }

  const slashNormalized = rawKey.replace(/\\/g, "/").replace(/^\/+/, "").trim();
  if (!slashNormalized) {
    throw new StorageSecurityError("Storage object key resolves to empty path");
  }

  const segments = slashNormalized.split("/");
  for (const seg of segments) {
    if (!seg || seg === "." || seg === "..") {
      throw new StorageSecurityError(`Unsafe path traversal segment detected in storage key: "${rawKey}"`);
    }
  }

  return segments.join("/");
}

function guessContentTypeFromKey(key: string): string {
  const ext = path.extname(key).toLowerCase();
  switch (ext) {
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".gif":
      return "image/gif";
    case ".webp":
      return "image/webp";
    case ".pdf":
      return "application/pdf";
    case ".mp4":
      return "video/mp4";
    case ".webm":
      return "video/webm";
    case ".json":
      return "application/json";
    case ".txt":
    case ".log":
      return "text/plain; charset=utf-8";
    default:
      return "application/octet-stream";
  }
}

// ============================================================================
// 1. LocalFsStorageAdapter — Mặc định On-Premise (/public/uploads)
// ============================================================================
export interface LocalFsStorageAdapterOptions {
  rootDir?: string;
  publicUrlPrefix?: string;
  signingSecret?: string;
}

export class LocalFsStorageAdapter implements IStorageAdapter {
  public readonly driver = "local" as const;
  private readonly rootDir: string;
  private readonly publicUrlPrefix: string;
  private readonly signingSecret: string | null;

  constructor(options: LocalFsStorageAdapterOptions = {}) {
    const defaultUploadsDir = path.join(process.cwd(), "public", "uploads");
    this.rootDir = options.rootDir
      ? path.resolve(/*turbopackIgnore: true*/ options.rootDir)
      : defaultUploadsDir;
    this.publicUrlPrefix = (options.publicUrlPrefix ?? "/uploads").replace(/\/+$/, "");
    this.signingSecret = options.signingSecret ?? null;
  }

  public resolveSafeFilePath(rawKey: string): { safeKey: string; fullPath: string } {
    const safeKey = normalizeSafeObjectKey(rawKey);
    const fullPath = path.resolve(
      /*turbopackIgnore: true*/ this.rootDir,
      ...safeKey.split("/")
    );
    const rootWithSep = this.rootDir.endsWith(path.sep)
      ? this.rootDir
      : `${this.rootDir}${path.sep}`;

    if (!fullPath.startsWith(rootWithSep)) {
      throw new StorageSecurityError("Resolved storage path escapes root directory");
    }

    return { safeKey, fullPath };
  }

  public async putObject(input: PutObjectInput): Promise<StoredObjectResult> {
    const { safeKey, fullPath } = this.resolveSafeFilePath(input.key);
    const buffer = Buffer.isBuffer(input.body) ? input.body : Buffer.from(input.body);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);

    const etag = crypto.createHash("sha256").update(buffer).digest("hex");
    return {
      key: safeKey,
      publicUrl: `${this.publicUrlPrefix}/${safeKey}`,
      size: buffer.byteLength,
      etag,
    };
  }

  public async getObject(
    key: string
  ): Promise<{ body: Buffer; contentType: string } | null> {
    const { safeKey, fullPath } = this.resolveSafeFilePath(key);
    try {
      const body = await fs.readFile(fullPath);
      return {
        body,
        contentType: guessContentTypeFromKey(safeKey),
      };
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
        return null;
      }
      throw err;
    }
  }

  public async deleteObject(key: string): Promise<void> {
    const { fullPath } = this.resolveSafeFilePath(key);
    try {
      await fs.unlink(fullPath);
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") {
        throw err;
      }
    }
  }

  public async exists(key: string): Promise<boolean> {
    const { fullPath } = this.resolveSafeFilePath(key);
    try {
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }

  public async getSignedUrl(options: PresignedUrlOptions): Promise<string> {
    const safeKey = normalizeSafeObjectKey(options.key);
    const baseUrl = `${this.publicUrlPrefix}/${safeKey}`;
    if (!this.signingSecret) {
      return baseUrl;
    }

    const expiresIn = Math.max(1, Math.min(3600, options.expiresInSeconds ?? 900));
    const nowSec = Math.floor((options.now ?? new Date()).getTime() / 1000);
    const exp = nowSec + expiresIn;
    const payload = `${options.method}:${safeKey}:${exp}`;
    const sig = crypto
      .createHmac("sha256", this.signingSecret)
      .update(payload)
      .digest("hex");
    return `${baseUrl}?method=${options.method}&expires=${exp}&sig=${sig}`;
  }

  public async createPresignedPutUrl(
    key: string,
    expiresInSeconds = 900,
    contentType?: string
  ): Promise<string> {
    return this.getSignedUrl({
      key,
      method: "PUT",
      expiresInSeconds,
      contentType,
    });
  }

  public async createPresignedGetUrl(
    key: string,
    expiresInSeconds = 900
  ): Promise<string> {
    return this.getSignedUrl({
      key,
      method: "GET",
      expiresInSeconds,
    });
  }
}

// ============================================================================
// 2. Bộ ký chuẩn AWS Signature Version 4 (AWS4-HMAC-SHA256 thuần node:crypto)
// ============================================================================
export function sha256Hex(data: Buffer | Uint8Array | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

export function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

export function encodeRfc3986(input: string): string {
  return encodeURIComponent(input).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

export function encodeCanonicalUriPath(rawPath: string): string {
  const normalized = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  return normalized
    .split("/")
    .map((segment) => encodeRfc3986(segment))
    .join("/");
}

export function formatAmzTimestamps(date: Date): {
  amzDate: string;
  dateStamp: string;
} {
  const iso = date.toISOString().replace(/[-:]/g, "");
  const amzDate = `${iso.slice(0, 15)}Z`; // YYYYMMDDTHHMMSSZ
  const dateStamp = amzDate.slice(0, 8); // YYYYMMDD
  return { amzDate, dateStamp };
}

export function deriveAwsSigV4SigningKey(
  secretAccessKey: string,
  dateStamp: string,
  region: string,
  service = "s3"
): Buffer {
  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  return hmacSha256(kService, "aws4_request");
}

function buildCanonicalQueryString(entries: Array<[string, string]>): string {
  return entries
    .map(([k, v]) => [encodeRfc3986(k), encodeRfc3986(v)] as const)
    .sort((a, b) => {
      if (a[0] < b[0]) return -1;
      if (a[0] > b[0]) return 1;
      return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0;
    })
    .map(([ek, ev]) => `${ek}=${ev}`)
    .join("&");
}

function formatHostHeader(urlObj: URL): string {
  if (!urlObj.port) return urlObj.hostname;
  const isDefaultHttp = urlObj.protocol === "http:" && urlObj.port === "80";
  const isDefaultHttps = urlObj.protocol === "https:" && urlObj.port === "443";
  return isDefaultHttp || isDefaultHttps
    ? urlObj.hostname
    : `${urlObj.hostname}:${urlObj.port}`;
}

export interface S3MinioStorageAdapterOptions {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  region?: string;
  forcePathStyle?: boolean;
  publicBaseUrl?: string;
  fetchImpl?: typeof fetch;
  nowProvider?: () => Date;
}

export class S3MinioStorageAdapter implements IStorageAdapter {
  public readonly driver = "s3" as const;
  private readonly endpointUrl: URL;
  private readonly bucket: string;
  private readonly accessKeyId: string;
  private readonly secretAccessKey: string;
  private readonly region: string;
  private readonly forcePathStyle: boolean;
  private readonly publicBaseUrl: string | null;
  private readonly fetchImpl: typeof fetch;
  private readonly nowProvider: () => Date;

  constructor(options: S3MinioStorageAdapterOptions) {
    if (!options.endpoint || !options.bucket || !options.accessKeyId || !options.secretAccessKey) {
      throw new Error(
        "S3MinioStorageAdapter requires endpoint, bucket, accessKeyId, and secretAccessKey"
      );
    }
    this.endpointUrl = new URL(options.endpoint);
    this.bucket = options.bucket.trim();
    this.accessKeyId = options.accessKeyId.trim();
    this.secretAccessKey = options.secretAccessKey;
    this.region = (options.region ?? "us-east-1").trim() || "us-east-1";
    this.forcePathStyle = options.forcePathStyle ?? true;
    this.publicBaseUrl = options.publicBaseUrl
      ? options.publicBaseUrl.replace(/\/+$/, "")
      : null;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.nowProvider = options.nowProvider ?? (() => new Date());
  }

  private resolveTargetObjectUrl(safeKey: string): {
    url: URL;
    canonicalUri: string;
    hostHeader: string;
  } {
    const basePath = this.endpointUrl.pathname.replace(/\/+$/, "");
    const url = new URL(this.endpointUrl.toString());

    if (this.forcePathStyle) {
      const rawPath = `${basePath}/${this.bucket}/${safeKey}`.replace(/\/+/g, "/");
      const canonicalUri = encodeCanonicalUriPath(rawPath);
      url.pathname = canonicalUri;
      return {
        url,
        canonicalUri,
        hostHeader: formatHostHeader(url),
      };
    }

    url.hostname = `${this.bucket}.${this.endpointUrl.hostname}`;
    const rawPath = `${basePath}/${safeKey}`.replace(/\/+/g, "/");
    const canonicalUri = encodeCanonicalUriPath(rawPath);
    url.pathname = canonicalUri;
    return {
      url,
      canonicalUri,
      hostHeader: formatHostHeader(url),
    };
  }

  public buildSignedHeadersForRequest(params: {
    method: "PUT" | "GET" | "DELETE" | "HEAD";
    safeKey: string;
    payloadHash: string;
    extraHeaders?: Record<string, string>;
    now?: Date;
  }): {
    targetUrl: string;
    headers: Record<string, string>;
    canonicalRequest: string;
    stringToSign: string;
    signature: string;
  } {
    const { url, canonicalUri, hostHeader } = this.resolveTargetObjectUrl(params.safeKey);
    const { amzDate, dateStamp } = formatAmzTimestamps(params.now ?? this.nowProvider());

    const lowerHeaders: Record<string, string> = {
      host: hostHeader,
      "x-amz-content-sha256": params.payloadHash,
      "x-amz-date": amzDate,
    };

    if (params.extraHeaders) {
      for (const [k, v] of Object.entries(params.extraHeaders)) {
        if (v !== undefined && v !== null) {
          lowerHeaders[k.toLowerCase().trim()] = String(v).trim();
        }
      }
    }

    const sortedHeaderNames = Object.keys(lowerHeaders).sort();
    const canonicalHeaders = sortedHeaderNames
      .map((name) => `${name}:${lowerHeaders[name].replace(/\s+/g, " ")}\n`)
      .join("");
    const signedHeaders = sortedHeaderNames.join(";");

    const canonicalRequest = [
      params.method,
      canonicalUri,
      "",
      canonicalHeaders,
      signedHeaders,
      params.payloadHash,
    ].join("\n");

    const credentialScope = `${dateStamp}/${this.region}/s3/aws4_request`;
    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join("\n");

    const signingKey = deriveAwsSigV4SigningKey(
      this.secretAccessKey,
      dateStamp,
      this.region,
      "s3"
    );
    const signature = hmacSha256(signingKey, stringToSign).toString("hex");

    const authorization = `AWS4-HMAC-SHA256 Credential=${this.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    const outgoingHeaders: Record<string, string> = {
      ...lowerHeaders,
      Authorization: authorization,
    };
    delete outgoingHeaders.host;
    outgoingHeaders.Host = hostHeader;

    return {
      targetUrl: url.toString(),
      headers: outgoingHeaders,
      canonicalRequest,
      stringToSign,
      signature,
    };
  }

  public async putObject(input: PutObjectInput): Promise<StoredObjectResult> {
    const safeKey = normalizeSafeObjectKey(input.key);
    const bodyBuf = Buffer.isBuffer(input.body) ? input.body : Buffer.from(input.body);
    const payloadHash = sha256Hex(bodyBuf);

    const extraHeaders: Record<string, string> = {
      "content-type": input.contentType || guessContentTypeFromKey(safeKey),
    };
    if (input.metadata) {
      for (const [mk, mv] of Object.entries(input.metadata)) {
        const cleanMetaKey = mk.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
        const cleanMetaVal = String(mv ?? "")
          .replace(/[\r\n\0]+/g, " ")
          .trim();
        if (cleanMetaKey) {
          extraHeaders[`x-amz-meta-${cleanMetaKey}`] = cleanMetaVal;
        }
      }
    }

    const signed = this.buildSignedHeadersForRequest({
      method: "PUT",
      safeKey,
      payloadHash,
      extraHeaders,
    });

    const response = await this.fetchImpl(signed.targetUrl, {
      method: "PUT",
      headers: signed.headers,
      body: new Uint8Array(bodyBuf),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      throw new Error(
        `S3 PUT failed with status ${response.status}: ${errBody.slice(0, 300)}`
      );
    }

    const etag = response.headers.get("etag")?.replace(/"/g, "") ?? payloadHash;
    const publicUrl = this.publicBaseUrl
      ? `${this.publicBaseUrl}/${safeKey}`
      : signed.targetUrl;

    return {
      key: safeKey,
      publicUrl,
      size: bodyBuf.byteLength,
      etag,
    };
  }

  public async getObject(
    key: string
  ): Promise<{ body: Buffer; contentType: string } | null> {
    const safeKey = normalizeSafeObjectKey(key);
    const emptyHash = sha256Hex("");
    const signed = this.buildSignedHeadersForRequest({
      method: "GET",
      safeKey,
      payloadHash: emptyHash,
    });

    const response = await this.fetchImpl(signed.targetUrl, {
      method: "GET",
      headers: signed.headers,
      signal: AbortSignal.timeout(30_000),
    });

    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`S3 GET failed with status ${response.status}`);
    }

    const arrayBuf = await response.arrayBuffer();
    return {
      body: Buffer.from(arrayBuf),
      contentType:
        response.headers.get("content-type") || guessContentTypeFromKey(safeKey),
    };
  }

  public async deleteObject(key: string): Promise<void> {
    const safeKey = normalizeSafeObjectKey(key);
    const emptyHash = sha256Hex("");
    const signed = this.buildSignedHeadersForRequest({
      method: "DELETE",
      safeKey,
      payloadHash: emptyHash,
    });

    const response = await this.fetchImpl(signed.targetUrl, {
      method: "DELETE",
      headers: signed.headers,
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok && response.status !== 204 && response.status !== 404) {
      throw new Error(`S3 DELETE failed with status ${response.status}`);
    }
  }

  public async exists(key: string): Promise<boolean> {
    const safeKey = normalizeSafeObjectKey(key);
    const emptyHash = sha256Hex("");
    const signed = this.buildSignedHeadersForRequest({
      method: "HEAD",
      safeKey,
      payloadHash: emptyHash,
    });

    const response = await this.fetchImpl(signed.targetUrl, {
      method: "HEAD",
      headers: signed.headers,
      signal: AbortSignal.timeout(15_000),
    });

    if (response.status === 404) return false;
    if (!response.ok) {
      throw new Error(`S3 HEAD failed with status ${response.status}`);
    }
    return true;
  }

  public async getSignedUrl(options: PresignedUrlOptions): Promise<string> {
    const safeKey = normalizeSafeObjectKey(options.key);
    const { url, canonicalUri, hostHeader } = this.resolveTargetObjectUrl(safeKey);
    const { amzDate, dateStamp } = formatAmzTimestamps(
      options.now ?? this.nowProvider()
    );
    const expiresSeconds = Math.max(
      1,
      Math.min(604800, Math.floor(options.expiresInSeconds ?? 900))
    );

    const credentialScope = `${dateStamp}/${this.region}/s3/aws4_request`;
    const queryPairs: Array<[string, string]> = [
      ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
      ["X-Amz-Credential", `${this.accessKeyId}/${credentialScope}`],
      ["X-Amz-Date", amzDate],
      ["X-Amz-Expires", String(expiresSeconds)],
      ["X-Amz-SignedHeaders", "host"],
    ];

    const canonicalQueryString = buildCanonicalQueryString(queryPairs);
    const canonicalHeaders = `host:${hostHeader}\n`;
    const canonicalRequest = [
      options.method,
      canonicalUri,
      canonicalQueryString,
      canonicalHeaders,
      "host",
      "UNSIGNED-PAYLOAD",
    ].join("\n");

    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join("\n");

    const signingKey = deriveAwsSigV4SigningKey(
      this.secretAccessKey,
      dateStamp,
      this.region,
      "s3"
    );
    const signature = hmacSha256(signingKey, stringToSign).toString("hex");

    return `${url.origin}${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`;
  }

  public async createPresignedPutUrl(
    key: string,
    expiresInSeconds = 900,
    contentType?: string
  ): Promise<string> {
    return this.getSignedUrl({
      key,
      method: "PUT",
      expiresInSeconds,
      contentType,
    });
  }

  public async createPresignedGetUrl(
    key: string,
    expiresInSeconds = 900
  ): Promise<string> {
    return this.getSignedUrl({
      key,
      method: "GET",
      expiresInSeconds,
    });
  }
}

// ============================================================================
// 3. Nhà máy lựa chọn Storage Adapter & Singleton toàn cục
// ============================================================================
export function createStorageAdapterFromEnv(
  env: Record<string, string | undefined> = process.env
): IStorageAdapter {
  const driver = (env.STORAGE_DRIVER ?? "local").trim().toLowerCase();
  if (driver === "s3" || driver === "minio") {
    return new S3MinioStorageAdapter({
      endpoint: env.S3_ENDPOINT ?? "http://127.0.0.1:9000",
      bucket: env.S3_BUCKET ?? "kztek-uploads",
      accessKeyId: env.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "",
      region: env.S3_REGION ?? "us-east-1",
      forcePathStyle: (env.S3_FORCE_PATH_STYLE ?? "true").toLowerCase() !== "false",
      publicBaseUrl: env.S3_PUBLIC_BASE_URL,
    });
  }

  return new LocalFsStorageAdapter({
    rootDir: env.LOCAL_UPLOADS_DIR,
    signingSecret: env.AUTH_SECRET,
  });
}

const globalForStorage = globalThis as unknown as {
  __kztekStorageAdapter?: IStorageAdapter;
};

export function getStorageAdapter(): IStorageAdapter {
  if (!globalForStorage.__kztekStorageAdapter) {
    globalForStorage.__kztekStorageAdapter = createStorageAdapterFromEnv();
  }
  return globalForStorage.__kztekStorageAdapter;
}

export function resetStorageAdapterForTests(nextAdapter?: IStorageAdapter): void {
  globalForStorage.__kztekStorageAdapter = nextAdapter;
}
