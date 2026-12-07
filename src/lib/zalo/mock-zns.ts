import crypto from "node:crypto";

export interface ZaloZnsPayload {
  phone: string;
  template_id: string;
  template_data: Record<string, string | number>;
  tracking_id?: string;
}

export interface ZaloZnsResponse {
  error: number;
  message: string;
  data?: {
    msg_id: string;
    sent_time: string;
    sending_mode: "MOCK_SANDBOX";
    quota: {
      dailyQuota: string;
      remainingQuota: string;
    };
  };
}

export interface MockZnsSentRecord {
  id: string;
  sentAt: string;
  payload: ZaloZnsPayload;
  response: ZaloZnsResponse;
}

/**
 * Chuẩn hóa số điện thoại Việt Nam sang định dạng 84xxxxxxxxx của Zalo ZNS.
 */
export function normalizeZnsPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("0") && digits.length >= 10) {
    return `84${digits.slice(1)}`;
  }
  return digits;
}

/**
 * MockZnsProvider tương thích 100% payload & response của Zalo Business ZNS API
 * (`https://business.openapi.zalo.me/message/template`) phục vụ kiểm thử & chạy sandbox không cần OA thật.
 */
export class MockZnsProvider {
  private readonly sentHistory: MockZnsSentRecord[] = [];
  private remainingQuota: number;

  constructor(initialDailyQuota = 500) {
    this.remainingQuota = initialDailyQuota;
  }

  async sendTemplateMessage(payload: ZaloZnsPayload): Promise<ZaloZnsResponse> {
    const normalizedPhone = normalizeZnsPhone(payload.phone);
    if (!normalizedPhone || normalizedPhone.length < 10) {
      return {
        error: -108,
        message: "Phone number is invalid",
      };
    }

    if (!payload.template_id?.trim()) {
      return {
        error: -101,
        message: "Template ID is required",
      };
    }

    if (this.remainingQuota <= 0) {
      return {
        error: -124,
        message: "Daily ZNS quota exceeded",
      };
    }

    this.remainingQuota -= 1;
    const msgId = `mock_zns_${crypto.randomBytes(8).toString("hex")}`;
    const sentTime = String(Date.now());

    const response: ZaloZnsResponse = {
      error: 0,
      message: "Success",
      data: {
        msg_id: msgId,
        sent_time: sentTime,
        sending_mode: "MOCK_SANDBOX",
        quota: {
          dailyQuota: "500",
          remainingQuota: String(this.remainingQuota),
        },
      },
    };

    this.sentHistory.push({
      id: msgId,
      sentAt: new Date().toISOString(),
      payload: { ...payload, phone: normalizedPhone },
      response,
    });

    return response;
  }

  getHistory(): ReadonlyArray<MockZnsSentRecord> {
    return this.sentHistory;
  }

  clearHistory(): void {
    this.sentHistory.length = 0;
  }
}

export const defaultMockZnsProvider = new MockZnsProvider();
