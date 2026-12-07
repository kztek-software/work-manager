import type { Metadata } from "next";

import { ResetPasswordForm } from "./reset-password-form";

// Trang công khai (không cần đăng nhập). Token nằm sau dấu # nên không gửi lên server;
// thêm no-referrer để URL trang không lọt ra ngoài qua header Referer.
export const metadata: Metadata = {
  title: "Đặt lại mật khẩu",
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
