"use client";

import { useCallback, useSyncExternalStore } from "react";

export function noopSubscribe(): () => void {
  return () => {};
}

const LOCAL_STORAGE_EVENT = "kztek-local-storage";

function subscribeToLocalStorage(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(LOCAL_STORAGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("LOCAL_STORAGE_EVENT", onChange);
  };
}

export function writeLocalStorage(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // localStorage unavailable -> ignore
  }
  try {
    window.dispatchEvent(new Event(LOCAL_STORAGE_EVENT));
  } catch {
    // SSR -> ignore
  }
}

export function useLocalStorageRaw(key: string): string | null {
  const getSnapshot = useCallback(() => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key]);

  return useSyncExternalStore(subscribeToLocalStorage, getSnapshot, () => null);
}

export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

export function useUrlParam(name: string): string | null {
  const getSnapshot = useCallback(() => {
    try {
      return new URLSearchParams(window.location.search).get(name);
    } catch {
      return null;
    }
  }, [name]);

  return useSyncExternalStore(noopSubscribe, getSnapshot, () => null);
}

export * from "./store/normalized-store";

/** Theo dõi media query. `false` khi render trên server. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      // Safari < 14 chưa có addEventListener ở đây: chỉ mất cập nhật trực tiếp khi đổi kích thước cửa sổ
      mql.addEventListener?.("change", onChange);
      return () => mql.removeEventListener?.("change", onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}
