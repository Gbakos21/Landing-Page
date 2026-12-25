import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "../i18n/I18nProvider";
import techKey from "../utils/techColor";
import { trackDownload, trackLinkClick } from "../utils/analytics";
import { screenshotAssets } from "../utils/screenshotAssets";
import { preloadScreenshot } from "../utils/preloadScreenshot";

export type ProjectCardProps = {
  title: string;
  description: string;
  href: string;
  targetBlank?: boolean;
  download?: boolean;
  actionLabel?: string;
  actionAriaLabel?: string;
  image: string;
  tech?: string[];
  screenshot?: string;
  screenshots?: string[];
};

const ProjectCard: React.FC<ProjectCardProps> = ({
  title,
  description,
  href,
  targetBlank = true,
  download = false,
  actionLabel,
  actionAriaLabel,
  image,
  tech = [],
  screenshot,
  screenshots,
}) => {
  const rel = targetBlank ? "noopener noreferrer" : undefined;
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [loadedScreenshot, setLoadedScreenshot] = useState("");
  const [isZoomed, setIsZoomed] = useState(false);
  const { t } = useI18n();
  const label = actionLabel ?? t("openProject");
  const ariaLabel = actionAriaLabel ?? `${title} ${t("openProjectLabel")}`;
  const visibleScreenshots = screenshots ?? (screenshot ? [screenshot] : []);
  const activeScreenshot = visibleScreenshots[previewIndex] ?? visibleScreenshots[0];
  const activeAsset = screenshotAssets[activeScreenshot];
  const hasMultipleScreenshots = visibleScreenshots.length > 1;
  const getThumbnail = (shot: string) =>
    screenshotAssets[shot]?.thumbnail ??
    shot.replace("/screenshots/", "/screenshots/thumbs/").replace(/\.png$/i, ".jpg");
  const warmScreenshot = (shot: string) => {
    void preloadScreenshot(screenshotAssets[shot]?.src ?? shot).catch(() => {});
  };
  const projectUrl = href.startsWith("http")
    ? href.replace(/^https?:\/\//, "").replace(/\/$/, "")
    : href;

  useEffect(() => {
    if (!isPreviewOpen) return;

    document.body.classList.add("no-scroll");
    document.documentElement.classList.add("no-scroll");

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsPreviewOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.classList.remove("no-scroll");
      document.documentElement.classList.remove("no-scroll");
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPreviewOpen]);

  useEffect(() => {
    if (!isPreviewOpen || !activeScreenshot) return;
    let cancelled = false;
    const src = activeAsset?.src ?? activeScreenshot;
    void preloadScreenshot(src)
      .catch(() => preloadScreenshot(activeScreenshot))
      .then((ready) => {
        if (!cancelled) setLoadedScreenshot(ready);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isPreviewOpen, activeScreenshot, activeAsset]);

  const handleClick = () => {
    if (download) {
      trackDownload(title, href);
      return;
    }
    trackLinkClick(title, href);
  };

  const modal =
    isPreviewOpen && activeScreenshot && typeof document !== "undefined"
      ? createPortal(
          <div className="image-modal" role="dialog" aria-modal="true">
            <div
              className="image-modal__backdrop"
              onClick={() => setIsPreviewOpen(false)}
            />
            <div className="image-modal__content">
              <button
                className="image-modal__close"
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                aria-label={t("closeLabel")}
              >
                x
              </button>
              <div className={`image-modal__viewport${isZoomed ? " is-zoomed" : ""}`}>
                <button
                  type="button"
                  className="image-modal__image"
                  onClick={() => setIsZoomed((zoomed) => !zoomed)}
                  aria-label={`${title} – ${t(isZoomed ? "fitImageLabel" : "zoomImageLabel")}`}
                  aria-pressed={isZoomed}
                  style={isZoomed && activeAsset ? { width: activeAsset.width } : undefined}
                >
                  <img
                    src={loadedScreenshot || getThumbnail(activeScreenshot)}
                    width={activeAsset?.width}
                    height={activeAsset?.height}
                    alt={`${title} screenshot nagyban`}
                    decoding="async"
                  />
                </button>
              </div>
              <div className="image-modal__footer">
                <span className="image-modal__project">{title}</span>
                <a
                  className="image-modal__link"
                  href={href}
                  target={targetBlank ? "_blank" : undefined}
                  rel={rel}
                  download={download ? "" : undefined}
                  onClick={handleClick}
                >
                  <span>{projectUrl}</span>
                  <span className="link-icon" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <article className="card">
      <div className="card-grid">
        <div className="card-main">
          <div className="card-header">
            <div className="card-image">
              <img src={image} alt={title} loading="lazy" decoding="async" />
            </div>
            <h3>{title}</h3>
          </div>
          <p>{description}</p>
          {tech.length > 0 ? (
            <ul className="chip-row" aria-label={`${title} technologiak`}>
              {tech.map((label) => (
                <li key={label} className="chip" data-tech={techKey(label)}>
                  {label}
                </li>
              ))}
            </ul>
          ) : null}
          <a
            href={href}
            target={targetBlank ? "_blank" : undefined}
            rel={rel}
            aria-label={ariaLabel}
            download={download ? "" : undefined}
            onClick={handleClick}
          >
            {label}
            <span
              className={download ? "download-icon" : "link-icon"}
              aria-hidden="true"
            />
          </a>
        </div>

        {visibleScreenshots.length > 0 ? (
          <div className="card-shot">
            <div className={hasMultipleScreenshots ? "shot-stack" : undefined}>
              {visibleScreenshots.map((shot, index) => (
                <div
                  key={shot}
                  className={`shot-frame${index > 0 ? " is-secondary" : ""}`}
                >
                  <div className="shot-bar">
                    <span className="shot-dot is-red" aria-hidden="true" />
                    <span className="shot-dot is-yellow" aria-hidden="true" />
                    <span className="shot-dot is-green" aria-hidden="true" />
                    <span className="shot-pill" aria-hidden="true" />
                  </div>
                  <button
                    className="shot-button"
                    type="button"
                    onPointerEnter={() => warmScreenshot(shot)}
                    onFocus={() => warmScreenshot(shot)}
                    onPointerDown={() => warmScreenshot(shot)}
                    onClick={() => {
                      setLoadedScreenshot("");
                      setIsZoomed(false);
                      setPreviewIndex(index);
                      setIsPreviewOpen(true);
                    }}
                    aria-label={`${title} ${t("openImageLabel")}`}
                  >
                    <img
                      src={getThumbnail(shot)}
                      srcSet={screenshotAssets[shot] ? `${getThumbnail(shot)} ${Math.min(640, screenshotAssets[shot].width)}w, ${screenshotAssets[shot].thumbnailLarge} ${Math.min(1280, screenshotAssets[shot].width)}w` : undefined}
                      sizes="(max-width: 480px) 90vw, 420px"
                      width={screenshotAssets[shot]?.width}
                      height={screenshotAssets[shot]?.height}
                      alt={`${title} screenshot ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.removeAttribute("srcset");
                        event.currentTarget.src = shot;
                      }}
                    />
                    <span className="shot-button__hint" aria-hidden="true">
                      <span className="shot-button__zoom" />
                      {t("openImageLabel")}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
      {modal}
    </article>
  );
};

export default ProjectCard;
