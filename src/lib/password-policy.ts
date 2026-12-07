import { z } from "zod";

// Quy tắc mật khẩu mới — dùng chung cho Đổi mật khẩu, Đặt lại mật khẩu (Quên mật khẩu) và Admin đặt lại mật khẩu.
// Form phía client (không import zod) kiểm cùng giới hạn và cùng câu chữ — đổi ở đây thì sửa cả các form đó.
export const NEW_PASSWORD_MIN_LENGTH = 6;
export const NEW_PASSWORD_MAX_LENGTH = 100;

export const newPasswordSchema = z.string().min(NEW_PASSWORD_MIN_LENGTH).max(NEW_PASSWORD_MAX_LENGTH);

export const NEW_PASSWORD_ERROR = `Mật khẩu mới phải có từ ${NEW_PASSWORD_MIN_LENGTH} đến ${NEW_PASSWORD_MAX_LENGTH} ký tự`;
