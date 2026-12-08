import * as React from "react";
import { InputText, type InputTextProps } from "primereact/inputtext";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> &
  Partial<Omit<InputTextProps, keyof React.InputHTMLAttributes<HTMLInputElement>>>;

const PICKER_INPUT_TYPES = new Set(["date", "datetime-local", "time", "month", "week"]);

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, onClick, ...props }, ref) => {
    const isPickerType = Boolean(type && PICKER_INPUT_TYPES.has(type));

    const handleClick: React.MouseEventHandler<HTMLInputElement> = (e) => {
      onClick?.(e);
      if (isPickerType && !e.defaultPrevented && !e.currentTarget.disabled && !e.currentTarget.readOnly) {
        try {
          (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
        } catch {
          // Một số trình duyệt chặn showPicker nếu không phải user gesture hợp lệ
        }
      }
    };

    return (
      <InputText
        type={type}
        onClick={handleClick}
        className={cn(
          "w-full text-sm placeholder:text-muted transition-colors focus-visible:outline-none focus:border-accent disabled:cursor-not-allowed disabled:opacity-50",
          isPickerType && "cursor-pointer",
          className
        )}
        ref={ref as any}
        {...(props as any)}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
