import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { loadQuickStart } from "@/lib/github/quick-start";
import { QuickStartView } from "./quick-start-view";

export const dynamic = "force-dynamic";

/**
 * Trang xác nhận "Bắt đầu làm & tạo branch" (link trong thông báo giao việc).
 * GET chỉ hiển thị — không đổi trạng thái, không tạo branch (Zalo/Discord tạo preview, máy quét mail tự mở link).
 * Bắt buộc đăng nhập; chưa đăng nhập → /login?from=... rồi quay lại đây.
 */
export default async function QuickStartPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?from=${encodeURIComponent(`/quick-start/${token}`)}`);
  if (user.mustChangePassword) redirect("/change-password");

  const info = await loadQuickStart(token, user.id);
  return <QuickStartView token={token} info={info} userName={user.name} />;
}
