"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input, type InputProps } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type PasswordInputProps = Omit<InputProps, "type"> & {
  /** class cho thẻ div bọc ngoài (vd "flex-1 min-w-0" khi nằm trong hàng flex) */
  containerClassName?: string;
};

// Ô mật khẩu có nút hiện/ẩn — mỗi instance giữ trạng thái riêng, mặc định luôn ẩn.
const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, containerClassName, ...props }, ref) => {
    const [visible, setVisible] = React.useState(false);
    const label = visible ? "Ẩn mật khẩu" : "Hiện mật khẩu";

    return (
      <div className={cn("relative w-full", containerClassName)}>
        <Input
          ref={ref}
          {...props}
          type={visible ? "text" : "password"}
          // pr-9 đặt sau className để không bị ghi đè; ẩn con mắt mặc định của Edge
          className={cn(className, "pr-9 [&::-ms-reveal]:hidden [&::-ms-clear]:hidden")}
        />
        <button
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={visible}
          aria-controls={props.id}
          disabled={props.disabled}
          // Giữ focus và vị trí con trỏ trong ô khi bấm chuột
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setVisible((v) => !v)}
          className={cn(
            "absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-md",
            "text-muted hover:text-foreground hover:bg-surface-3 transition-colors cursor-pointer",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            "disabled:pointer-events-none disabled:opacity-50",
            visible && "text-accent"
          )}
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        </button>
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

export { PasswordInput };
