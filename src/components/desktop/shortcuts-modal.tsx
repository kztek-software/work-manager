"use client";

import { HotkeyCheatsheetModal } from "@/components/shell/hotkey-cheatsheet-modal";

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  return <HotkeyCheatsheetModal isOpen={isOpen} onClose={onClose} />;
}
