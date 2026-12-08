# Spec: Thanh cuộn dọc cột Kanban (/board)

Phạm vi: chỉ vùng danh sách thẻ trong cột Kanban (`src/components/board/board-column.tsx`). Thanh cuộn của phần còn lại trong app giữ nguyên.

---

## 1. Hiện trạng

### 1.1 Cấu trúc
```
Cột (#board-col-x)  border 1px + p-2 (mobile) / p-2.5 (sm+) + overflow-hidden
 ├─ Header
 └─ Vùng cuộn: flex-1 min-h-0 space-y-2 overflow-y-auto overflow-x-hidden pr-1 rounded-xl
```

### 1.2 Thanh cuộn toàn cục (globals.css dòng 241-278)
- `* { scrollbar-width: thin; scrollbar-color: ... }` cùng `*::-webkit-scrollbar { width: 8px }`.
- **Lưu ý quan trọng:** từ Chrome/Edge 121, khi phần tử có `scrollbar-width` hoặc `scrollbar-color` khác `auto` thì trình duyệt **bỏ qua toàn bộ `::-webkit-scrollbar`**. Vì `*` đã đặt `scrollbar-width: thin` nên các rule webkit 8px **không còn tác dụng** trên Chrome/Edge mới. Thanh cuộn thực tế là thanh "thin" của hệ điều hành (Windows khoảng 11px), có track nền tối/xám và mũi tên nhỏ.
- Firefox: `thin` khoảng 8px.

### 1.3 Đo ở cột hẹp nhất (`sm:min-w-[230px]`)
| Thành phần | Chrome/Edge (Win) | Firefox (Win) |
|---|---|---|
| Phần trong cột (230 - 2 viền - 2x10 padding) | 208px | 208px |
| Thanh cuộn | ~11px | ~8px |
| `pr-1` | 4px | 4px |
| **Còn lại cho thẻ** | **~193px** | **~196px** |
| Khoảng trống bên phải thẻ đến viền cột | 10 + 4 + 11 = 25px | 22px |

=> Bên phải thẻ mất khoảng 15px (khoảng 7% chiều ngang) và hai bên lệch nhau rõ (trái 10px, phải 25px). Tester đo lại bằng DevTools: `el.offsetWidth - el.clientWidth` trên vùng cuộn để lấy độ rộng thanh cuộn thực tế.

---

## 2. Các phương án

| # | Phương án | Ưu | Nhược |
|---|---|---|---|
| A | Chỉ làm mảnh (6px) + bỏ `pr-1` | Đơn giản | Vẫn lấy 6-8px từ nội dung; thẻ vẫn lệch hai bên |
| **B (chọn)** | **Thanh cuộn 8px nằm trong padding phải của cột** (vùng cuộn `margin-right: -8px` + `scrollbar-gutter: stable`), thumb mảnh 4px, chỉ hiện khi hover/focus cột, dày lên 6px khi hover thumb | Thẻ được trả lại đủ 208px (+15px); hai bên cân đối 10/10; không giật layout khi xuất hiện/ẩn thanh cuộn; thuần CSS | Cần tách CSS cho Chromium và Firefox (do quy tắc ở 1.2); macOS Firefox dùng thanh cuộn overlay nên lề phải còn 2px (chấp nhận được) |
| C | Ẩn hẳn thanh cuộn native (`no-scrollbar`) + vẽ thanh cuộn tùy biến bằng JS | Kiểm soát hoàn toàn, overlay thật sự | Tốn công, phải tự xử lý kéo thumb/a11y; dễ xung đột dnd-kit và handler wheel |

**Chọn B**: được nhiều chiều ngang nhất mà không cần JS, không đụng logic kéo thả hay wheel.

---

## 3. Thiết kế chi tiết (phương án B)

### 3.1 Wireframe (cột 230px, chuột thật)
```
|<-------------------- 230px -------------------->|
|1|10|<------------ thẻ 208px ------------>|8 |2|1|
| |  | ┌──────────────────────────────────┐| ▐ | |   ▐ = thumb (hiện khi hover cột)
| |  | │ KZ-12  Tiêu đề task ...          │| ▐ | |       rộng 4px, hover thumb 6px
| |  | └──────────────────────────────────┘|   | |   rãnh 8px trong suốt, nằm trong padding
| |  | ┌──────────────────────────────────┐|   | |
viền pad                                 gutter pad viền
```
Lề phải nhìn thấy: 8px rãnh trong suốt + 2px padding = 10px, bằng lề trái.

### 3.2 Trạng thái thumb
| Trạng thái | Dark (mặc định) | Light (`data-theme="light"`) | Độ dày nhìn thấy |
|---|---|---|---|
| Không hover cột | trong suốt (ẩn) | trong suốt | - |
| Hover cột / focus trong cột | `rgba(184,179,214,0.45)` (#B8B3D6) | `rgba(74,63,140,0.40)` (#4A3F8C) | 4px |
| Hover thumb | `rgba(240,89,34,0.80)` (#F05922) | `rgba(240,89,34,0.70)` | 6px |
| Đang kéo thumb (`:active`) | `#F05922` | `#F05922` | 6px |
| Track | luôn trong suốt | luôn trong suốt | - |

Vùng bấm/kéo luôn 8px dù thumb trông mảnh (dùng viền trong suốt + `background-clip: padding-box`). Không dùng màu đỏ.

### 3.3 CSS thêm vào `src/app/globals.css`
Đặt **ngay sau** khối "Light theme scrollbar" (sau dòng 278). Thứ tự này bắt buộc: một số selector có cùng độ ưu tiên với `[data-theme="light"] *` nên khối mới phải đứng sau để thắng.

```css
/* ========================================================================= */
/* Thanh cuộn dọc cột Kanban — mảnh, nằm trong padding phải, chỉ hiện khi hover */
/* Giữ class overflow-y-auto trên phần tử: handler wheel ở board-view.tsx dựa vào nó */
/* ========================================================================= */
.board-column-scroll {
  --col-sb-thumb: transparent;
  --col-sb-idle: rgba(184, 179, 214, 0.45);   /* #B8B3D6 */
  --col-sb-hover: rgba(240, 89, 34, 0.8);     /* #F05922 */
  --col-sb-active: #F05922;
}
[data-theme="light"] .board-column-scroll {
  --col-sb-idle: rgba(74, 63, 140, 0.4);      /* #4A3F8C */
  --col-sb-hover: rgba(240, 89, 34, 0.7);
}
.board-column-scroll:hover,
.board-column-scroll:focus-within {
  --col-sb-thumb: var(--col-sb-idle);
}

/* Chuột thật: đẩy rãnh cuộn vào padding phải của cột (p-2 = 8px, p-2.5 = 10px) */
@media (hover: hover) and (pointer: fine) {
  .board-column-scroll {
    margin-right: -8px;
    scrollbar-gutter: stable;
  }
}

/* Firefox (không hỗ trợ ::-webkit-scrollbar) */
@supports not selector(::-webkit-scrollbar) {
  .board-column-scroll {
    scrollbar-width: thin;                              /* ~8px */
    scrollbar-color: var(--col-sb-thumb) transparent;
  }
}

/* Chrome/Edge/Safari: phải trả 2 thuộc tính chuẩn về auto, nếu không Chrome 121+ bỏ qua ::-webkit-scrollbar */
@supports selector(::-webkit-scrollbar) {
  .board-column-scroll {
    scrollbar-width: auto;
    scrollbar-color: auto;
  }
  .board-column-scroll::-webkit-scrollbar {
    width: 8px;
    height: 0;
  }
  .board-column-scroll::-webkit-scrollbar-track {
    background: transparent;
    border: 0;
  }
  .board-column-scroll::-webkit-scrollbar-thumb {
    background-color: var(--col-sb-thumb);
    border: 2px solid transparent;        /* vùng kéo 8px, nhìn thấy 4px */
    background-clip: padding-box;
    border-radius: 9999px;
    min-height: 32px;
  }
  .board-column-scroll::-webkit-scrollbar-thumb:hover {
    background-color: var(--col-sb-hover);
    border-width: 1px;                    /* dày lên 6px khi hover */
  }
  .board-column-scroll::-webkit-scrollbar-thumb:active {
    background-color: var(--col-sb-active);
    border-width: 1px;
  }
  .board-column-scroll::-webkit-scrollbar-button {
    display: none;
    height: 0;
  }
}
```

Ghi chú cho dev:
- **Không** đặt `scrollbar-color`/`scrollbar-width` trong các rule `:hover` bên ngoài khối `@supports not`: nếu làm vậy Chrome sẽ chuyển sang thanh cuộn chuẩn khi hover, làm thanh cuộn đổi độ rộng và giật layout. Mọi thay đổi màu đi qua biến `--col-sb-*`.
- Trên Firefox, thumb luôn mảnh (Firefox không cho đổi độ dày khi hover); vẫn kéo được trong rãnh 8px.
- Thiết bị cảm ứng (`hover: none`): thanh cuộn overlay của hệ điều hành, không có margin âm, không chiếm chiều ngang. Thumb ẩn khi không hover chỉ áp dụng với thanh cuộn tùy biến; trên mobile người dùng vuốt bình thường.

### 3.4 Thay đổi class trong `src/components/board/board-column.tsx` (dòng 76)
Trước:
```
flex-1 min-h-0 space-y-2 overflow-y-auto overflow-x-hidden pr-1 rounded-xl transition-all duration-200
```
Sau:
```
board-column-scroll flex-1 min-h-0 space-y-2 overflow-y-auto overflow-x-hidden rounded-xl transition-all duration-200
```
- Thêm `board-column-scroll`, **bỏ `pr-1`**.
- **Giữ `overflow-y-auto`**: handler wheel `board-view.tsx:322` dùng `target.closest(".overflow-y-auto")`. Nếu sau này đổi thì sửa selector thành `.overflow-y-auto, .board-column-scroll`.
- Không đổi cột ngoài (`p-2 sm:p-2.5`, `overflow-hidden`).

### 3.5 Sửa kèm, nên làm (cùng dòng 76, trạng thái `isOver`)
Hiện tại: `bg-accent/10 ring-2 ring-accent/60 border-2 border-dashed border-accent/60 scale-[1.01]`.
- `border-2` chỉ được thêm khi kéo vào, làm vùng thẻ co lại 4px và thẻ nhảy chữ ngay lúc thả.
- Sau khi dùng margin âm, `ring-2` (vẽ ra ngoài) và `scale-[1.01]` sẽ bị `overflow-hidden` của cột cắt ở mép phải (chỉ còn 2px).

Đề xuất thay bằng: `bg-accent/10 ring-2 ring-inset ring-accent/60` (bỏ `border-2 border-dashed border-accent/60 scale-[1.01]`). Nếu muốn giữ nét đứt: dùng `outline-2 outline-dashed outline-accent/60 -outline-offset-2` (không ảnh hưởng layout).

---

## 4. Fade mask báo còn nội dung phía dưới: chưa làm ở đợt này
| | Ghi chú |
|---|---|
| Ưu | Báo trực quan còn thẻ bên dưới, có ích trên mobile (không có thanh cuộn) |
| Nhược | `mask-image` che luôn cả thanh cuộn và vòng `isOver`; muốn bỏ mờ khi đã cuộn tới đáy thì cần JS (theo dõi scroll) hoặc scroll-driven animation (`animation-timeline: scroll()`, Firefox chưa hỗ trợ ổn định); kỹ thuật bóng `background-attachment: local` cần nền đặc, không khớp nền trong mờ `bg-surface/35 backdrop-blur` của cột |

Khuyến nghị: để giai đoạn sau, làm như progressive enhancement bằng `animation-timeline` chỉ cho Chromium. Bộ đếm số thẻ trên header cột đã cho biết số lượng.

---

## 5. Checklist cho tester
Kiểm trên Chrome, Edge (Windows), Firefox; theme sáng và tối; cột có nhiều thẻ (có cuộn) và cột ít thẻ (không cuộn).

1. **Độ rộng:** DevTools đo vùng cuộn `offsetWidth - clientWidth` = 8 (Chrome/Edge/Firefox Windows). Thẻ ở cột 230px rộng khoảng 208px. Lề trái và phải của thẻ đến viền cột xấp xỉ bằng nhau (10px).
2. **Không giật layout:** cột có cuộn và cột không cuộn có độ rộng thẻ bằng nhau; hover vào/ra cột không làm thẻ nhảy.
3. **Hover:** rời chuột khỏi cột thì thumb ẩn; hover cột thì thumb hiện (navy nhạt ở dark, navy #4A3F8C ở light); hover thumb chuyển cam và dày lên (Chromium); kéo thumb thì cam đậm.
4. **Kéo thumb:** bấm giữ và kéo được dễ dàng, kể cả khi danh sách rất dài (thumb tối thiểu 32px). Bấm vào rãnh thì nhảy trang.
5. **Wheel:** lăn chuột trên thẻ trong cột thì cuộn dọc; tới đáy/đỉnh thì cuộn ngang cả board (như cũ). Lăn chuột ngay trên thanh cuộn cũng như vậy.
6. **Kéo thả dnd-kit:** kéo thẻ tới gần mép trên/dưới cột thì cột tự cuộn; kéo sang cột khác thì vòng cam hiện đủ 4 cạnh, không bị cắt mép phải; thẻ không nhảy khi vùng thả được tô (nếu đã áp dụng 3.5).
7. **Firefox:** thumb mảnh, rãnh trong suốt, ẩn/hiện theo hover; không có nền xám của thanh cuộn toàn cục.
8. **Theme tối/sáng:** đổi theme khi đang hover cột, màu thumb đổi đúng; không có màu đỏ.
9. **Mobile/touch** (Android Chrome, iOS Safari, cột `w-[84vw]`): vuốt dọc trong cột và vuốt ngang board bình thường; thẻ không tràn sát viền phải (lề còn 8px); không có rãnh trống bên phải.
10. **Bàn phím:** tab vào thẻ trong cột thì thumb hiện (`:focus-within`).
11. **Không ảnh hưởng nơi khác:** thanh cuộn trang Danh sách, dialog task, popover giữ nguyên như trước.
12. macOS (nếu có): Chrome hiện thanh cuộn tùy biến 8px; Firefox dùng thanh overlay, lề phải thẻ còn khoảng 2px (đã biết, chấp nhận được).
