import React, { useEffect, useRef, useState } from "react";
import smoothScrollToId from "../utils/smoothScrollTo";
import { useI18n } from "../i18n/I18nProvider";
import type { Language } from "../i18n/translations";

const Navbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("portfolio");
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isLightMode, setIsLightMode] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement | null>(null);
  const isScrolledRef = useRef(false);
  const activeSectionRef = useRef("portfolio");
  const { language, setLanguage, t } = useI18n();

  useEffect(() => {
    let frameId: number | null = null;
    let scrollIdleTimer: number | undefined;
    const root = document.documentElement;
    const header = document.querySelector<HTMLElement>(".site-header");
    const projects = document.getElementById("projektek");
    let navHeight = 0;
    let projectsTop = Infinity;

    const updateNavigationState = () => {
      const readingLine = window.scrollY + navHeight + window.innerHeight * 0.18;
      const nextIsScrolled = window.scrollY > 20;
      const nextActiveSection =
        readingLine >= projectsTop ? "projektek" : "portfolio";

      if (isScrolledRef.current !== nextIsScrolled) {
        isScrolledRef.current = nextIsScrolled;
        setIsScrolled(nextIsScrolled);
      }

      if (activeSectionRef.current !== nextActiveSection) {
        activeSectionRef.current = nextActiveSection;
        setActiveSection(nextActiveSection);
      }
    };

    // Measure on layout changes, rather than forcing layout on every scroll frame.
    const measureNavigation = () => {
      navHeight = header?.offsetHeight ?? 0;
      projectsTop = projects
        ? projects.getBoundingClientRect().top + window.scrollY
        : Infinity;
      updateNavigationState();
    };

    const scheduleUpdate = () => {
      // Avoid repeatedly filtering a moving, full-window backdrop on desktop.
      // This only changes rendering while scrolling; the settled view is identical.
      if (scrollIdleTimer !== undefined) {
        window.clearTimeout(scrollIdleTimer);
      } else {
        root.classList.add("is-scrolling");
      }
      scrollIdleTimer = window.setTimeout(() => {
        root.classList.remove("is-scrolling");
        scrollIdleTimer = undefined;
      }, 160);

      if (frameId !== null) {
        return;
      }

      frameId = window.requestAnimationFrame(() => {
        updateNavigationState();
        frameId = null;
      });
    };

    const resizeObserver = new ResizeObserver(measureNavigation);
    resizeObserver.observe(document.body);
    if (header) resizeObserver.observe(header);
    measureNavigation();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", measureNavigation);

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", measureNavigation);
      resizeObserver.disconnect();
      window.clearTimeout(scrollIdleTimer);
      root.classList.remove("is-scrolling");
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    const useLight = saved === "light";
    setIsLightMode(useLight);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isLightMode) {
      root.classList.add("theme-light");
      localStorage.setItem("theme", "light");
    } else {
      root.classList.remove("theme-light");
      localStorage.setItem("theme", "dark");
    }
  }, [isLightMode]);

  useEffect(() => {
    if (!isLangOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!langRef.current?.contains(event.target as Node)) {
        setIsLangOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsLangOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLangOpen]);

  useEffect(() => {
    if (!isMobileOpen) {
      setIsLangOpen(false);
    }
  }, [isMobileOpen]);

  const handleNavClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    event.preventDefault();
    smoothScrollToId(id);
  };

  const currentFlag =
    language === "hu" ? "flag-hu" : language === "de" ? "flag-de" : "flag-en";

  return (
    <header className="site-header">
      <nav className={`nav${isScrolled ? " is-solid" : ""}${isMobileOpen ? " is-open" : ""}`}>
        <a className="brand" href="#portfolio">
          Bakos Gergő
        </a>
        <div className="nav-row">
          <div className="nav-links">
            <a
              href="#portfolio"
              className={activeSection === "portfolio" ? "is-active" : undefined}
              onClick={(event) => handleNavClick(event, "portfolio")}
            >
              {t("navPortfolio")}
            </a>
            <a
              href="#projektek"
              className={activeSection === "projektek" ? "is-active" : undefined}
              onClick={(event) => handleNavClick(event, "projektek")}
            >
              {t("navProjects")}
            </a>
            <button
              className="nav-toggle"
              type="button"
              aria-label="Menu"
              aria-expanded={isMobileOpen}
              onClick={() => setIsMobileOpen((prev) => !prev)}
            >
              <span className="chev" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="nav-actions">
          <button
            className="theme-toggle"
            type="button"
            aria-label="Theme toggle"
            aria-pressed={isLightMode}
            onClick={() => setIsLightMode((prev) => !prev)}
          >
            <span className="theme-icon sun" aria-hidden="true" />
            <span className="theme-icon moon" aria-hidden="true" />
          </button>
          <div
            className={`lang-select${isLangOpen ? " is-open" : ""}`}
            ref={langRef}
          >
            <button
              className="lang-button"
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isLangOpen}
              onClick={() => setIsLangOpen((prev) => !prev)}
            >
              <span className={`flag ${currentFlag}`} aria-hidden="true" />
              {language === "hu"
                ? t("navLanguageHu")
                : language === "en"
                ? t("navLanguageEn")
                : t("navLanguageDe")}
              <span className="chev" aria-hidden="true" />
            </button>
            <div className="lang-menu" role="listbox">
              <button
                className="lang-item"
                type="button"
                role="option"
                aria-selected={language === "hu"}
                onClick={() => {
                  setLanguage("hu" as Language);
                  setIsLangOpen(false);
                }}
              >
                <span className="flag flag-hu" aria-hidden="true" />
                {t("navLanguageHu")}
              </button>
              <button
                className="lang-item"
                type="button"
                role="option"
                aria-selected={language === "de"}
                onClick={() => {
                  setLanguage("de" as Language);
                  setIsLangOpen(false);
                }}
              >
                <span className="flag flag-de" aria-hidden="true" />
                {t("navLanguageDe")}
              </button>
              <button
                className="lang-item"
                type="button"
                role="option"
                aria-selected={language === "en"}
                onClick={() => {
                  setLanguage("en" as Language);
                  setIsLangOpen(false);
                }}
              >
                <span className="flag flag-en" aria-hidden="true" />
                {t("navLanguageEn")}
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
