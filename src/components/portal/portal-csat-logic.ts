export interface PortalCsatUiState {
  requiresFeedback: boolean;
  willTriggerReopen: boolean;
  isPositiveFastTrack: boolean;
  promptText: string;
  submitLabel: string;
}

export function evaluatePortalCsatUiState(rating: number | null): PortalCsatUiState {
  if (rating === null || rating < 1 || rating > 5) {
    return {
      requiresFeedback: false,
      willTriggerReopen: false,
      isPositiveFastTrack: false,
      promptText: "Chạm chọn số sao để đánh giá chất lượng xử lý",
      submitLabel: "Gửi đánh giá",
    };
  }
  if (rating <= 2) {
    return {
      requiresFeedback: true,
      willTriggerReopen: true,
      isPositiveFastTrack: false,
      promptText: "Điểm nào chưa được khắc phục triệt để?",
      submitLabel: "Gửi góp ý & Mở lại phiếu Khẩn cấp",
    };
  }
  if (rating >= 4) {
    return {
      requiresFeedback: false,
      willTriggerReopen: false,
      isPositiveFastTrack: true,
      promptText: "Cảm ơn bạn! Xác nhận nghiệm thu hoàn tất chỉ với 1 chạm.",
      submitLabel: "Xác nhận hài lòng & Nghiệm thu",
    };
  }
  return {
    requiresFeedback: false,
    willTriggerReopen: false,
    isPositiveFastTrack: false,
    promptText: "Bạn có góp ý thêm để đội ngũ KZTEK phục vụ tốt hơn không?",
    submitLabel: "Gửi đánh giá",
  };
}

export function validateCsatSubmission(
  rating: number | null,
  comment: string
): { valid: boolean; error?: string } {
  if (rating === null || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { valid: false, error: "Vui lòng chọn số sao đánh giá từ 1 đến 5." };
  }
  if (rating <= 2 && comment.trim().length < 3) {
    return {
      valid: false,
      error: "Vui lòng cho biết điểm chưa được khắc phục triệt để (tối thiểu 3 ký tự) để kỹ sư xử lý ngay.",
    };
  }
  return { valid: true };
}

export function isSafePortalAssetUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("/uploads/") ||
    trimmed.startsWith("/api/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  );
}
