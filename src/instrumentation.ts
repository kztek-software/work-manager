/**
 * Chạy một lần khi server Next khởi động. Đặt bộ hẹn giờ nhắc việc quá hạn (KZ-Messtie) và job GitHub — chỉ ở runtime Node.
 * Điều kiện phải viết đúng dạng `=== "nodejs"` để bundler loại bỏ nhánh này khỏi bundle edge.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { registerNodeTimers } = await import("./instrumentation-node");
    registerNodeTimers();
  }
}
