import type { Metadata } from "next";

import { ForgotPasswordForm } from "./forgot-password-form";

// Trang công khai (không cần đăng nhập) — proxy chỉ chặn /admin và một số API.
export const metadata: Metadata = {
  title: "Quên mật khẩu",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
