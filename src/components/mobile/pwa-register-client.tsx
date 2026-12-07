"use client";

import { useEffect } from "react";
import { registerPwaServiceWorker } from "@/lib/pwa-register";

export function PwaRegisterClient() {
  useEffect(() => {
    void registerPwaServiceWorker();
  }, []);

  return null;
}
