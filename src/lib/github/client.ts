import { getGithubConfig, isGithubApiReady, type GithubConfig } from "@/lib/github/config";
import { getInstallationToken } from "@/lib/github/auth";

/** Lỗi gọi REST API GitHub, giữ lại mã HTTP để bên gọi xử lý (vd 422 = branch đã tồn tại). */
export class GithubApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown,
  ) {
    super(message);
  }
}

type RequestOptions = { method?: string; body?: unknown; cfg?: GithubConfig };

/**
 * Gọi REST API GitHub bằng installation token.
 * - 401: lấy token mới và gọi lại 1 lần.
 * - 5xx / lỗi mạng: thử lại 1 lần sau 1 giây.
 * - 403/429 do hết quota: ném lỗi kèm thời điểm reset để worker hẹn lại.
 */
export async function githubRequest<T>(path: string, opts: RequestOptions = {}): Promise<{ data: T; headers: Headers }> {
  const cfg = opts.cfg ?? (await getGithubConfig());
  if (!isGithubApiReady(cfg)) throw new GithubApiError(0, "GitHub chưa được cấu hình hoặc đang tắt");
  const method = opts.method ?? "GET";
  const url = path.startsWith("http") ? path : `${cfg.apiBaseUrl}${path}`;
  // Không bao giờ gửi installation token tới host khác host API đã cấu hình (link phân trang là URL tuyệt đối)
  if (!url.startsWith(`${cfg.apiBaseUrl}/`)) throw new GithubApiError(0, `URL ngoài GitHub API đã cấu hình: ${url}`);

  let token = await getInstallationToken(cfg);
  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, {
        method,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "kztek-work-manager",
          ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
        },
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: AbortSignal.timeout(20_000),
      });
    } catch (err) {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }
      throw new GithubApiError(0, `Không kết nối được GitHub: ${(err as Error).message}`);
    }

    if (res.status === 401 && attempt === 0) {
      token = await getInstallationToken(cfg, true);
      continue;
    }
    if (res.status >= 500 && attempt === 0) {
      await new Promise((r) => setTimeout(r, 1000));
      continue;
    }
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const remaining = res.headers.get("x-ratelimit-remaining");
      const reset = res.headers.get("x-ratelimit-reset");
      const rateLimited = res.status === 429 || (res.status === 403 && remaining === "0");
      const msg = rateLimited
        ? `GitHub hết quota API, mở lại lúc ${reset ? new Date(Number(reset) * 1000).toISOString() : "?"}`
        : `GitHub ${method} ${path} → ${res.status}: ${(body as { message?: string } | null)?.message ?? res.statusText}`;
      throw new GithubApiError(res.status, msg, body);
    }
    const data = res.status === 204 ? (undefined as T) : ((await res.json()) as T);
    return { data, headers: res.headers };
  }
}

/** Đọc tuần tự các trang (theo header Link rel="next"), dừng khi đủ `maxPages` hoặc `stop` trả true. */
export async function githubPaginate<T>(
  path: string,
  opts: { maxPages?: number; cfg?: GithubConfig; stop?: (pageItems: T[]) => boolean } = {},
): Promise<T[]> {
  const out: T[] = [];
  let next: string | null = path + (path.includes("?") ? "&" : "?") + "per_page=100";
  for (let page = 0; next && page < (opts.maxPages ?? 10); page++) {
    const { data, headers } = await githubRequest<T[]>(next, { cfg: opts.cfg });
    out.push(...data);
    if (opts.stop?.(data)) break;
    next = parseNextLink(headers.get("link"));
  }
  return out;
}

function parseNextLink(link: string | null): string | null {
  if (!link) return null;
  const m = link.split(",").map((p) => p.match(/<([^>]+)>;\s*rel="next"/)).find(Boolean);
  return m ? m[1] : null;
}
