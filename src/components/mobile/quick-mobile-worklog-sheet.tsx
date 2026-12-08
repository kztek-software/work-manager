"use client";

import * as React from "react";
import { Camera, Clock, Mic, Play, Square, Upload } from "lucide-react";
import { KzDrawer } from "@/components/ui/kz-drawer";
import { cn } from "@/lib/utils";

export interface QuickMobileWorklogSheetProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  taskId: string;
  taskCode: string;
  taskTitle: string;
  onLogged?: () => void;
}

const PRESET_MINUTES = [15, 30, 60, 120];
const MAX_IMAGE_BYTES = 800 * 1024;

async function compressImageUnder800Kb(file: File): Promise<Blob> {
  if (file.size <= MAX_IMAGE_BYTES) return file;
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = imgUrl;
    });
    const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.78, 0.62, 0.48]) {
      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob(res, "image/jpeg", quality)
      );
      if (blob && blob.size <= MAX_IMAGE_BYTES) return blob;
    }
    const fallback = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, "image/jpeg", 0.38)
    );
    return fallback ?? file;
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

export function QuickMobileWorklogSheet({
  open,
  onClose,
  projectId,
  taskId,
  taskCode,
  taskTitle,
  onLogged,
}: QuickMobileWorklogSheetProps) {
  const [minutes, setMinutes] = React.useState(30);
  const [note, setNote] = React.useState("");
  const [timerRunning, setTimerRunning] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [imageInfo, setImageInfo] = React.useState<string | null>(null);
  const [recording, setRecording] = React.useState(false);
  const [audioUrl, setAudioUrl] = React.useState<string | null>(null);
  const recorderRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);

  React.useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleToggleTimer = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const endpoint = timerRunning ? "/api/time-logs/stop" : "/api/time-logs/start";
      const payload = timerRunning
        ? {}
        : { projectId, taskId, note: note.trim() || null, source: "WEB" };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setStatusMsg(err.error || "Không thể thao tác đồng hồ bấm giờ");
        return;
      }
      setTimerRunning(!timerRunning);
      setStatusMsg(timerRunning ? "Đã dừng & lưu phiên bấm giờ" : "Đang chạy đồng hồ đơn phiên");
      onLogged?.();
    } finally {
      setSaving(false);
    }
  };

  const handleManualLog = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const endedAt = new Date();
      const startedAt = new Date(endedAt.getTime() - minutes * 60_000);
      const res = await fetch("/api/time-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          taskId,
          startedAt: startedAt.toISOString(),
          endedAt: endedAt.toISOString(),
          note: note.trim() || null,
          isBillable: true,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setStatusMsg(err.error || "Không thể lưu nhật ký giờ công");
        return;
      }
      setStatusMsg(`Đã ghi nhận +${minutes} phút`);
      setNote("");
      onLogged?.();
      setTimeout(onClose, 700);
    } finally {
      setSaving(false);
    }
  };

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageUnder800Kb(file);
    const kb = Math.round(compressed.size / 1024);
    setImageInfo(`${file.name} (${kb} KB ≤ 800 KB)`);
  };

  const handleToggleAudio = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setStatusMsg("Thiết bị không hỗ trợ ghi âm MediaRecorder");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setStatusMsg("Không được cấp quyền micro để ghi chú âm thanh");
    }
  };

  return (
    <KzDrawer
      open={open}
      onClose={onClose}
      variant="sheet"
      title={
        <span className="inline-flex items-center gap-2">
          <Clock className="h-4 w-4 text-accent shrink-0" />
          <span>Ghi giờ nhanh • {taskCode}</span>
        </span>
      }
      subtitle={taskTitle}
    >
      <div className="space-y-4 pb-3">
        <button
          type="button"
          onClick={handleToggleTimer}
          disabled={saving}
          className={cn(
            "inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white transition-all cursor-pointer",
            timerRunning ? "bg-[#DC2626] hover:bg-red-700" : "bg-[#D94814] hover:bg-[#B83B0E]"
          )}
        >
          {timerRunning ? <Square className="h-4 w-4 shrink-0" /> : <Play className="h-4 w-4 shrink-0" />}
          <span>{timerRunning ? "Dừng đồng hồ & Lưu ngay" : "Bắt đầu bấm giờ đơn phiên"}</span>
        </button>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-muted">Hoặc chọn nhanh thời lượng (&lt; 10s)</p>
          <div className="grid grid-cols-4 gap-2">
            {PRESET_MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMinutes(m)}
                className={cn(
                  "inline-flex min-h-[44px] items-center justify-center rounded-xl border text-xs font-bold tabular-nums transition-colors cursor-pointer",
                  minutes === m
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-line bg-surface-2/60 text-foreground hover:bg-surface-3"
                )}
              >
                +{m >= 60 ? `${m / 60}h` : `${m}p`}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="Ghi chú nhanh công việc hiện trường..."
          className="w-full rounded-xl border border-line bg-surface-2/50 px-3 py-2 text-xs text-foreground focus:border-accent focus:outline-none"
        />

        <div className="grid grid-cols-2 gap-2">
          <label className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-2 px-3 text-xs font-semibold text-foreground hover:bg-surface-3 cursor-pointer">
            <Camera className="h-4 w-4 text-accent shrink-0" />
            <span>Ảnh nén &lt;800KB</span>
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePickPhoto} />
          </label>

          <button
            type="button"
            onClick={handleToggleAudio}
            className={cn(
              "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer",
              recording
                ? "border-red-500 bg-red-500/15 text-red-600 dark:text-red-300"
                : "border-line bg-surface-2 text-foreground hover:bg-surface-3"
            )}
          >
            <Mic className="h-4 w-4 shrink-0" />
            <span>{recording ? "Dừng ghi âm" : "Ghi âm nhanh"}</span>
          </button>
        </div>

        {imageInfo && <p className="text-[11px] text-emerald-600 dark:text-emerald-400">Ảnh sẵn sàng: {imageInfo}</p>}
        {audioUrl && <audio controls src={audioUrl} className="w-full h-9" />}
        {statusMsg && <p className="text-xs font-medium text-accent">{statusMsg}</p>}

        <button
          type="button"
          onClick={handleManualLog}
          disabled={saving}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-3 text-sm font-bold text-background hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          <Upload className="h-4 w-4 shrink-0" />
          <span>Lưu nhật ký (+{minutes} phút)</span>
        </button>
      </div>
    </KzDrawer>
  );
}
