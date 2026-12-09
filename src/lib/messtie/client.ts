import { getMesstieConfig, isMesstieReady, type MesstieConfig } from "@/lib/messtie/config";
import { openEnvelope, sealEnvelope, type Envelope } from "@/lib/messtie/envelope";

export class MesstieError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "MesstieError";
  }
}

type TokenCache = { key: string; token: string; expiresAt: number };
const g = globalThis as unknown as { __messtieToken?: TokenCache };

async function getToken(c: MesstieConfig, force = false): Promise<string> {
  const key = `${c.baseUrl}|${c.clientId}|${c.clientSecret.length}`;
  const cached = g.__messtieToken;
  if (!force && cached && cached.key === key && cached.expiresAt - Date.now() > 60_000) return cached.token;

  const res = await fetch(`${c.baseUrl}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: c.clientId, client_secret: c.clientSecret }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !body.access_token) {
    throw new MesstieError(`Lấy token KZ-Messtie thất bại: ${body.error || res.statusText}`, res.status);
  }
  g.__messtieToken = { key, token: body.access_token, expiresAt: Date.now() + (body.expires_in ?? 3600) * 1000 };
  return body.access_token;
}

/** Gọi REST đã mã hóa phong bì; gặp 401 thì lấy token mới và thử lại đúng một lần. */
async function call<T>(method: "GET" | "POST", path: string, payload?: unknown, retried = false, query = ""): Promise<{ status: number; body: T }> {
  const c = await getMesstieConfig();
  if (!isMesstieReady(c)) throw new MesstieError("Chưa cấu hình đầy đủ KZ-Messtie");
  const token = await getToken(c, retried);
  const key = c.keyring[c.currentKid];

  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  let reqIv = "-";
  let body: string | undefined;
  if (method === "POST") {
    const env = sealEnvelope(c.currentKid, key, c.clientId, `POST ${path}`, payload);
    reqIv = env.iv;
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(env);
  } else {
    headers["X-KZM-Kid"] = c.currentKid;
  }

  const res = await fetch(`${c.baseUrl}${path}${query}`, { method, headers, body, signal: AbortSignal.timeout(15_000) });
  if (res.status === 401 && !retried) return call<T>(method, path, payload, true, query);

  const raw = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const encrypted = res.headers.get("x-kzm-encrypted") === "1";
  try {
    const parsed = encrypted ? openEnvelope<T>(c.keyring, c.clientId, `${method} ${path}|res|${reqIv}`, raw as unknown as Envelope) : (raw as T);
    return { status: res.status, body: parsed };
  } catch {
    throw new MesstieError(`Không giải mã được phản hồi KZ-Messtie (HTTP ${res.status})`, res.status);
  }
}

/** Diễn giải lỗi theo mã HTTP (INTEGRATION.md §7.2/§7.3) để admin biết cần làm gì. */
function explain(status: number, serverMsg: string | undefined, fallback: string, kind: "phone" | "group" = "phone"): string {
  const hint = kind === "group"
    ? status === 403 ? "Nhóm nằm ngoài phạm vi gửi của client: cần quy tắc điều phối nhóm \"Được gửi\" khớp tên nhóm trên KZ-Messtie"
      : status === 404 ? "Bot không tham gia nhóm nào có tên chính xác như vậy (phân biệt hoa thường và dấu)"
      : status === 409 ? "Có nhiều nhóm trùng tên: đổi tên nhóm trên Zalo cho khác nhau"
      : status === 400 ? "Dữ liệu không hợp lệ (tên nhóm rỗng/quá dài hoặc thiếu nội dung)"
      : status === 502 ? "Zalo lỗi khi lấy danh sách nhóm, thử lại sau"
      : status === 503 ? "Bot chưa kết nối Zalo"
      : ""
    : status === 403 ? "Client chưa được bật quyền \"Cho phép gửi tin 1-1 qua số điện thoại\" trên KZ-Messtie (Clients → Sửa), hoặc client đang bị khóa"
    : status === 404 ? "Số điện thoại chưa đăng ký Zalo hoặc người nhận đã tắt \"cho phép tìm kiếm bằng số điện thoại\" (kết quả được cache tới 10 phút)"
    : status === 400 ? "Dữ liệu không hợp lệ (số điện thoại sai định dạng hoặc thiếu nội dung)"
    : status === 502 ? "Zalo lỗi khi tra số (có thể bị giới hạn tần suất), thử lại sau vài phút"
    : status === 503 ? "Bot chưa kết nối Zalo"
    : "";
  return [`HTTP ${status}`, hint, serverMsg && serverMsg !== hint ? `(${serverMsg})` : ""].filter(Boolean).join(": ").replace(": (", " (") || fallback;
}

export type SendTarget = { threadId: string } | { phone: string } | { groupThreadId: string } | { groupName: string };
export type SendResult = { id: number | null; threadId: string | null; recipientName: string | null; groupName: string | null };

/**
 * Gửi tin vào hàng đợi KZ-Messtie: 1-1 theo threadId / SĐT (§7.1/§7.2), hoặc vào nhóm theo threadId nhóm / tên nhóm (§7.3).
 * Kết quả gửi thật đến sau qua sự kiện delivery. Lỗi mang `status` HTTP (400/403/404/409 không được thử lại).
 */
export async function messtieSend(target: SendTarget, text: string): Promise<SendResult> {
  const payload =
    "threadId" in target ? { threadId: target.threadId, type: "user", text }
    : "phone" in target ? { phone: target.phone, text }
    : "groupThreadId" in target ? { threadId: target.groupThreadId, type: "group", text }
    : { groupName: target.groupName, text };
  const kind = "groupThreadId" in target || "groupName" in target ? "group" : "phone";
  const { status, body } = await call<{ ok?: boolean; id?: number; threadId?: string; recipientName?: string | null; groupName?: string | null; error?: string }>("POST", "/api/send", payload);
  if (status !== 202 || !body.ok) throw new MesstieError(explain(status, body.error, "KZ-Messtie từ chối", kind), status);
  return { id: body.id ?? null, threadId: body.threadId ?? null, recipientName: body.recipientName ?? null, groupName: body.groupName ?? null };
}

/** Tra SĐT → threadId + tên Zalo (không gửi). Context mã hóa không gồm query string. */
export async function messtieLookupPhone(phone: string): Promise<{ threadId: string; name: string | null }> {
  const { status, body } = await call<{ ok?: boolean; threadId?: string; name?: string | null; error?: string }>(
    "GET", "/api/lookup-phone", undefined, false, `?phone=${encodeURIComponent(phone)}`
  );
  if (status !== 200 || !body.ok || !body.threadId) throw new MesstieError(explain(status, body.error, "Tra số thất bại"), status);
  return { threadId: body.threadId, name: body.name ?? null };
}

export async function messtieStatus(): Promise<{ status: string; detail: string }> {
  const { status, body } = await call<{ status: string; detail: string; error?: string }>("GET", "/api/status");
  if (status !== 200) throw new MesstieError(body.error || `HTTP ${status}`, status);
  return body;
}
