"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UiLanguage } from "./useUiLanguage";
import { useTheme } from "./useTheme";

const headerText = {
  en: {
    appName: "Lecture Translator",
    appShort: "Translator",
    translator: "Translator",
    about: "About",
    toggle: "العربية",
    toggleShort: "ع",
    toggleLabel: "Switch the interface to Arabic",
    darkMode: "Switch to dark mode",
    lightMode: "Switch to light mode",
  },
  ar: {
    appName: "مترجم المحاضرات",
    appShort: "المترجم",
    translator: "المترجم",
    about: "عن الموقع",
    toggle: "English",
    toggleShort: "EN",
    toggleLabel: "Switch the interface to English",
    darkMode: "التبديل إلى الوضع الداكن",
    lightMode: "التبديل إلى الوضع الفاتح",
  },
} as const;

/** The brand "T" mark from the favicon, drawn flat in the accent color. */
function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className="h-7 w-7 shrink-0">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <path d="M9 10h14M16 10v13" stroke="#fdfbf7" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

function ThemeIcon({ theme }: { theme: "light" | "dark" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="h-[18px] w-[18px]"
    >
      {theme === "dark" ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </>
      ) : (
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      )}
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
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { href: "/", label: t.translator },
    { href: "/about", label: t.about },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-2 rounded-lg">
          <LogoMark />
          <span className="truncate text-[15px] font-semibold text-ink sm:text-[17px]">
            <span className="min-[380px]:hidden">{t.appShort}</span>
            <span className="hidden min-[380px]:inline">{t.appName}</span>
          </span>
        </Link>

        <nav className="flex shrink-0 items-center gap-0.5 text-sm sm:gap-1">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`hidden h-9 items-center whitespace-nowrap rounded-lg px-3 transition-colors duration-150 sm:inline-flex ${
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
              className="inline-flex h-9 items-center whitespace-nowrap rounded-lg px-2 text-ink-2 transition-colors duration-150 hover:bg-raised/70 hover:text-ink sm:hidden"
            >
              {t.about}
            </Link>
          )}
          {pathname === "/about" && (
            <Link
              href="/"
              className="inline-flex h-9 items-center whitespace-nowrap rounded-lg px-2 text-ink-2 transition-colors duration-150 hover:bg-raised/70 hover:text-ink sm:hidden"
            >
              {t.translator}
            </Link>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? t.lightMode : t.darkMode}
            title={theme === "dark" ? t.lightMode : t.darkMode}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-2 transition-colors duration-150 hover:bg-raised hover:text-ink"
          >
            <ThemeIcon theme={theme} />
          </button>
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t.toggleLabel}
            lang={language === "ar" ? "en" : "ar"}
            className="ms-1 inline-flex h-9 min-w-9 items-center justify-center whitespace-nowrap rounded-lg border border-line-strong bg-card px-2.5 text-ink transition-colors duration-150 hover:bg-raised sm:px-3"
          >
            <span className="sm:hidden">{t.toggleShort}</span>
            <span className="hidden sm:inline">{t.toggle}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
