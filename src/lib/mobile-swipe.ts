/**
 * Pure math helpers cho cử chỉ vuốt thẻ di động (A2-UX-02).
 * Khóa chống xung đột cuộn dọc: chỉ kích hoạt vuốt ngang khi góc lệch < 25 độ.
 */

export const SWIPE_MAX_ANGLE_DEG = 25;
export const SWIPE_MIN_LOCK_DISTANCE_PX = 10;
export const SWIPE_RIGHT_COMPLETE_THRESHOLD_PX = 72;
export const SWIPE_LEFT_ACTIONS_THRESHOLD_PX = -72;
export const SWIPE_LEFT_OPEN_OFFSET_PX = -148;
export const SWIPE_MAX_DRAG_RIGHT_PX = 120;
export const SWIPE_MAX_DRAG_LEFT_PX = -168;

export type SwipeAxisLock = "undecided" | "horizontal" | "vertical";
export type SwipeReleaseAction = "COMPLETE_RIGHT" | "OPEN_LEFT_ACTIONS" | "RESET";

/**
 * Tính góc lệch (độ, 0..90) so với trục ngang từ vector (dx, dy).
 * 0° = vuốt ngang hoàn hảo, 90° = cuộn dọc hoàn hảo.
 */
export function computeSwipeAngleDeg(dx: number, dy: number): number {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (absX === 0 && absY === 0) return 0;
  return (Math.atan2(absY, absX) * 180) / Math.PI;
}

/**
 * Quyết định khóa trục vuốt để chống xung đột cuộn dọc trang:
 * - Chưa đủ khoảng cách tối thiểu -> "undecided"
 * - Góc lệch < maxAngleDeg (mặc định 25°) -> "horizontal"
 * - Ngược lại -> "vertical" (nhường hoàn toàn cho cuộn trang)
 */
export function resolveSwipeAxisLock(
  dx: number,
  dy: number,
  maxAngleDeg: number = SWIPE_MAX_ANGLE_DEG,
  minDistancePx: number = SWIPE_MIN_LOCK_DISTANCE_PX
): SwipeAxisLock {
  const distance = Math.hypot(dx, dy);
  if (distance < minDistancePx) return "undecided";
  const angleDeg = computeSwipeAngleDeg(dx, dy);
  return angleDeg < maxAngleDeg ? "horizontal" : "vertical";
}

/**
 * Giới hạn khoảng dịch chuyển ngang khi người dùng đang kéo ngón tay.
 */
export function clampSwipeOffset(
  dx: number,
  options: { allowRight?: boolean; allowLeft?: boolean } = {}
): number {
  const allowRight = options.allowRight !== false;
  const allowLeft = options.allowLeft !== false;
  const maxRight = allowRight ? SWIPE_MAX_DRAG_RIGHT_PX : 0;
  const maxLeft = allowLeft ? SWIPE_MAX_DRAG_LEFT_PX : 0;
  return Math.max(maxLeft, Math.min(maxRight, dx));
}

/**
 * Xác định hành động khi người dùng nhấc ngón tay dựa trên độ lệch ngang cuối cùng.
 */
export function resolveSwipeRelease(
  offsetPx: number,
  options: { allowRight?: boolean; allowLeft?: boolean } = {}
): SwipeReleaseAction {
  const allowRight = options.allowRight !== false;
  const allowLeft = options.allowLeft !== false;

  if (allowRight && offsetPx >= SWIPE_RIGHT_COMPLETE_THRESHOLD_PX) {
    return "COMPLETE_RIGHT";
  }
  if (allowLeft && offsetPx <= SWIPE_LEFT_ACTIONS_THRESHOLD_PX) {
    return "OPEN_LEFT_ACTIONS";
  }
  return "RESET";
}
