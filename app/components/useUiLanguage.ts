"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

export type UiLanguage = "en" | "ar";

const STORAGE_KEY = "ui-language";
const DEFAULT_LANGUAGE: UiLanguage = "ar";
const listeners = new Set<() => void>();
let memoryLanguage: UiLanguage | null = null;

function readLanguage(): UiLanguage {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "ar") return stored;
  } catch {
    // Storage may be unavailable (e.g. some private modes).
  }
  return memoryLanguage ?? DEFAULT_LANGUAGE;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** UI language shared across pages and remembered between visits. */
export function useUiLanguage() {
  const language = useSyncExternalStore(subscribe, readLanguage, () => DEFAULT_LANGUAGE);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const toggleLanguage = useCallback(() => {
    const next: UiLanguage = readLanguage() === "ar" ? "en" : "ar";
    memoryLanguage = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage unavailable: the in-memory value still applies to this tab.
    }
    listeners.forEach((listener) => listener());
  }, []);

  return { language, toggleLanguage };
}
