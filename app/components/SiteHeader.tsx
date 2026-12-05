"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UiLanguage } from "./useUiLanguage";

const headerText = {
  en: {
    appName: "Lecture Translator",
    translator: "Translator",
    about: "About",
    toggle: "العربية",
    toggleLabel: "Switch the interface to Arabic",
  },
  ar: {
    appName: "مترجم المحاضرات",
    translator: "المترجم",
    about: "عن الموقع",
    toggle: "English",
    toggleLabel: "Switch the interface to English",
  },
} as const;

/** The brand "T" mark from the favicon, drawn flat in the accent color. */
function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className="h-7 w-7 shrink-0">
      <rect width="32" height="32" rx="8" fill="var(--color-accent)" />
      <path d="M9 10h14M16 10v13" stroke="#fdfbf7" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function SiteHeader({
  language,
  onToggleLanguage,
}: {
  language: UiLanguage;
  onToggleLanguage: () => void;
}) {
  const pathname = usePathname();
  const t = headerText[language];

  const navItems = [
    { href: "/", label: t.translator },
    { href: "/about", label: t.about },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-lg">
          <LogoMark />
          <span className="truncate text-base font-semibold text-ink sm:text-[17px]">{t.appName}</span>
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`hidden h-9 items-center rounded-lg px-3 transition-colors duration-150 sm:inline-flex ${
                  active ? "bg-raised text-ink" : "text-ink-2 hover:bg-raised/70 hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {pathname !== "/about" && (
            <Link
              href="/about"
              className="inline-flex h-9 items-center rounded-lg px-3 text-ink-2 transition-colors duration-150 hover:bg-raised/70 hover:text-ink sm:hidden"
            >
              {t.about}
            </Link>
          )}
          {pathname === "/about" && (
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-lg px-3 text-ink-2 transition-colors duration-150 hover:bg-raised/70 hover:text-ink sm:hidden"
            >
              {t.translator}
            </Link>
          )}
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t.toggleLabel}
            lang={language === "ar" ? "en" : "ar"}
            className="ms-1 inline-flex h-9 items-center rounded-lg border border-line-strong bg-card px-3 text-ink transition-colors duration-150 hover:bg-raised"
          >
            {t.toggle}
          </button>
        </nav>
      </div>
    </header>
  );
}
