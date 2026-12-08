"use client";

import { AlertCircle, Check, Clock } from "lucide-react";
import { format } from "date-fns";
import { resolveVisualSlaSteps, type VisualSlaStepperInput } from "./portal-sla-logic";

interface VisualSlaStepperProps {
  ticket: VisualSlaStepperInput;
}

function formatStepTime(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return format(d, "HH:mm dd/MM");
}

export function VisualSlaStepper({ ticket }: VisualSlaStepperProps) {
  const { isRejected, steps } = resolveVisualSlaSteps(ticket);

  if (isRejected) {
    return (
      <div className="p-4 rounded-xl border border-accent/35 bg-accent-subtle text-foreground flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-accent shrink-0" />
        <div className="text-xs leading-relaxed">
          <div className="font-bold">Yêu cầu đã bị từ chối / Không thuộc phạm vi hỗ trợ</div>
          <div className="text-muted mt-0.5">
            Vui lòng kiểm tra ghi chú phản hồi từ đội ngũ hỗ trợ KZTEK bên dưới.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-2" aria-label="Tiến trình xử lý phiếu hỗ trợ 5 bước">
      {/* Desktop / Tablet: 5 nút tròn nối liền mạch ngang */}
      <div className="hidden sm:block">
        <ol className="grid grid-cols-5 gap-0 relative">
          {steps.map((step, idx) => {
            const isCompleted = step.state === "completed";
            const isCurrent = step.state === "current";
            const formattedTime = formatStepTime(step.timestamp);
            const nextStep = steps[idx + 1];
            const isConnectorDone =
              isCompleted && (nextStep?.state === "completed" || nextStep?.state === "current");

            return (
              <li key={step.key} className="relative flex flex-col items-center text-center px-1.5">
                {idx < steps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={`absolute top-5 left-1/2 w-full h-0.5 transition-colors ${
                      isConnectorDone
                        ? "bg-emerald-500"
                        : isCurrent
                        ? "bg-[#D94814]/40"
                        : "bg-line"
                    }`}
                  />
                )}

                <div
                  className={`relative z-10 w-10 h-10 rounded-full inline-flex items-center justify-center text-xs font-black border-2 transition-all ${
                    isCurrent
                      ? "bg-[#D94814] border-[#D94814] text-white ring-4 ring-[#D94814]/20 shadow-md"
                      : isCompleted
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : "bg-surface border-line text-muted"
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4 stroke-[2.75]" /> : step.stepNumber}
                </div>

                <span
                  className={`mt-2 text-xs font-bold leading-snug ${
                    isCurrent
                      ? "text-[#D94814] dark:text-orange-400"
                      : isCompleted
                      ? "text-foreground"
                      : "text-muted"
                  }`}
                >
                  {step.stepNumber}. {step.label}
                </span>

                <span className="mt-0.5 text-[11px] text-muted tabular-nums inline-flex items-center gap-1 min-h-[16px]">
                  {formattedTime ? (
                    <>
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{formattedTime}</span>
                    </>
                  ) : (
                    <span>—</span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Mobile / Zalo WebView (360px–430px): Nút tròn nối liền mạch dọc, 0px tràn ngang */}
      <ol className="sm:hidden space-y-0">
        {steps.map((step, idx) => {
          const isCompleted = step.state === "completed";
          const isCurrent = step.state === "current";
          const formattedTime = formatStepTime(step.timestamp);
          const nextStep = steps[idx + 1];
          const isConnectorDone =
            isCompleted && (nextStep?.state === "completed" || nextStep?.state === "current");

          return (
            <li key={step.key} className="relative flex items-start gap-3 pb-4 last:pb-0">
              {idx < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`absolute left-4 top-8 bottom-0 w-0.5 ${
                    isConnectorDone ? "bg-emerald-500" : "bg-line"
                  }`}
                />
              )}

              <div
                className={`relative z-10 w-8 h-8 rounded-full shrink-0 inline-flex items-center justify-center text-xs font-black border-2 ${
                  isCurrent
                    ? "bg-[#D94814] border-[#D94814] text-white ring-4 ring-[#D94814]/20"
                    : isCompleted
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : "bg-surface border-line text-muted"
                }`}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[2.75]" /> : step.stepNumber}
              </div>

              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-bold ${
                      isCurrent
                        ? "text-[#D94814] dark:text-orange-400"
                        : isCompleted
                        ? "text-foreground"
                        : "text-muted"
                    }`}
                  >
                    {step.stepNumber}. {step.label}
                  </span>
                  {formattedTime && (
                    <span className="text-[11px] text-muted tabular-nums shrink-0">
                      {formattedTime}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-muted leading-snug">{step.desc}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
