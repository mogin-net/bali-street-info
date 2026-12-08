import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Check, Info, TriangleAlert, X } from "lucide-react";
import type { InfoContentBlock, InfoInlineContent } from "./infoContent";
import { infoSections } from "./infoContent";
import { useLanguage } from "@/i18n";
import "../../components/report/partials/reportPopup.css";
import "./about.css";

interface InfoPopupProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children?: ReactNode;
  overlayClassName?: string;
  hideTitle?: boolean;
  dialogLabel?: string;
  detailCloseButton?: boolean;
}

type Translate = (text: string) => string;

function renderInlineContent(
  content: InfoInlineContent[],
  t: Translate,
): ReactNode[] {
  return content.map((item, index) => {
    if (item.type === "emphasis") {
      return <strong key={index}>{t(item.text)}</strong>;
    }

    if (item.type === "link") {
      return (
        <a key={index} href={item.href}>
          {t(item.text)}
        </a>
      );
    }

    return <Fragment key={index}>{t(item.text)}</Fragment>;
  });
}

function renderContentBlock(
  block: InfoContentBlock,
  index: number,
  t: Translate,
) {
  if (block.type === "heading") {
    const Heading = block.level === 3 ? "h3" : "h4";
    return (
      <Heading className="about-info-popup__content-heading" key={index}>
        {renderInlineContent(block.content, t)}
      </Heading>
    );
  }

  if (block.type === "steps") {
    return (
      <ol className="about-info-popup__steps" key={index}>
        {block.items.map((item, itemIndex) => (
          <li className="about-info-popup__step" key={itemIndex}>
            <span aria-hidden="true" className="about-info-popup__step-number">
              {itemIndex + 1}
            </span>
            <span className="about-info-popup__step-copy">
              {renderInlineContent(item, t)}
            </span>
          </li>
        ))}
      </ol>
    );
  }

  if (block.type === "legend") {
    return (
      <div className="about-info-popup__legend" key={index}>
        {block.items.map((item) => (
          <article className="about-info-popup__legend-item" key={item.id}>
            <span
              aria-hidden="true"
              className={`about-info-popup__legend-visual about-info-popup__legend-visual--${item.visual}`}
            >
              {item.visual === "closed-marker" ? (
                <X className="about-info-popup__legend-icon" />
              ) : item.visual === "open-marker" ? (
                <Check className="about-info-popup__legend-icon" />
              ) : null}
            </span>
            <span className="about-info-popup__legend-copy">
              <strong className="about-info-popup__legend-title">
                {t(item.title)}
              </strong>
              <span className="about-info-popup__legend-description">
                {renderInlineContent(item.description, t)}
              </span>
            </span>
          </article>
        ))}
      </div>
    );
  }

  return (
    <p className="about-info-popup__paragraph" key={index}>
      {renderInlineContent(block.content, t)}
    </p>
  );
}

const InfoPopup = ({
  open,
  onClose,
  title,
  children,
  overlayClassName = "",
  hideTitle = false,
  dialogLabel,
  detailCloseButton = false,
}: InfoPopupProps) => {
  const { t } = useLanguage();
  const [sheetPosition, setSheetPosition] = useState<
    "collapsed" | "half" | "expanded"
  >("expanded");
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const dragStartY = useRef<number | null>(null);
  const dragStartHeight = useRef<number | null>(null);
  const dragCurrentHeight = useRef<number | null>(null);

  const handleSheetPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragStartY.current = event.clientY;
    const panel = event.currentTarget.closest(".about-info-popup__surface");
    if (panel) {
      dragStartHeight.current = panel.getBoundingClientRect().height;
      dragCurrentHeight.current = dragStartHeight.current;
      setDragHeight(dragStartHeight.current);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleSheetPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null || dragStartHeight.current === null) return;
    const height = Math.max(
      Math.min(window.innerHeight * 0.3, 220),
      Math.min(
        window.innerHeight * 0.92,
        dragStartHeight.current + dragStartY.current - event.clientY,
      ),
    );
    dragCurrentHeight.current = height;
    setDragHeight(height);
  };

  const handleSheetPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null) return;
    handleSheetPointerMove(event);
    dragStartY.current = null;
    dragStartHeight.current = null;
    const height = dragCurrentHeight.current;
    dragCurrentHeight.current = null;
    setDragHeight(null);
    if (height === null) return;

    const positions = [
      { name: "collapsed" as const, height: window.innerHeight * 0.3 },
      { name: "half" as const, height: window.innerHeight * 0.58 },
      { name: "expanded" as const, height: window.innerHeight * 0.86 },
    ];
    const nearest = positions.reduce((closest, position) =>
      Math.abs(position.height - height) < Math.abs(closest.height - height)
        ? position
        : closest,
    );
    setSheetPosition(nearest.name);
  };

  useEffect(() => {
    if (!open) return;

    document.body.classList.add("about-info-popup-open");
    return () => document.body.classList.remove("about-info-popup-open");
  }, [open]);

  if (!open) return null;

  return (
    <div className={`report-popup__overlay about-info-popup ${overlayClassName}`.trim()}>
      <section
        aria-labelledby={hideTitle ? undefined : "about-info-popup-title"}
        aria-label={hideTitle ? dialogLabel : undefined}
        aria-modal="true"
        className={`report-popup__panel report-popup__surface about-info-popup__surface about-info-popup__surface--${sheetPosition}${dragHeight === null ? "" : " about-info-popup__surface--dragging"}`}
        style={dragHeight === null ? undefined : { height: `${dragHeight}px` }}
        role="dialog"
      >
        <header className="report-popup__header about-info-popup__header">
          <div
            aria-expanded={sheetPosition === "expanded"}
            aria-label={t("Panel informasi {position}. Gunakan tombol panah atas atau bawah untuk mengubah ukuran.")
              .replace("{position}", t({ collapsed: "diciutkan", half: "setengah terbuka", expanded: "diperluas" }[sheetPosition]))}
            className="about-info-popup__drag-target"
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerUp}
            onPointerCancel={handleSheetPointerUp}
            onKeyDown={(event) => {
              if (event.key === "ArrowUp") {
                setSheetPosition((position) =>
                  position === "collapsed" ? "half" : "expanded",
                );
              }
              if (event.key === "ArrowDown") {
                setSheetPosition((position) =>
                  position === "expanded" ? "half" : "collapsed",
                );
              }
            }}
            role="button"
            tabIndex={0}
          >
            <div className="report-popup__drag-handle" />
          </div>

          <div
            className={`report-popup__header-content about-info-popup__header-content${hideTitle ? " about-info-popup__header-content--no-title" : ""}`}
          >
            {!hideTitle && (
              <h2
                className="report-popup__title about-info-popup__title"
                id="about-info-popup-title"
              >
                {title ?? t("Informasi Web")}
              </h2>
            )}

            {detailCloseButton ? (
              <button
                aria-label={t("Tutup detail laporan")}
                className="detail-info-close"
                onClick={onClose}
                title={t("Tutup")}
                type="button"
              >
                <X aria-hidden="true" className="about-info-popup__close-icon" />
              </button>
            ) : (
              <button
                aria-label={t("Tutup informasi aplikasi")}
                className="about-info-popup__close-button"
                onClick={onClose}
                type="button"
              >
                <X aria-hidden="true" className="about-info-popup__close-icon" />
              </button>
            )}
          </div>
        </header>

        <div className="about-info-popup__content">
          {children ?? infoSections.map((section) => (
            <section
              aria-labelledby={`about-info-section-${section.id}`}
              className={`about-info-popup__section${section.variant ? ` about-info-popup__section--${section.variant}` : ""}`}
              key={section.id}
            >
              <h3
                className={`about-info-popup__section-title${section.variant ? ` about-info-popup__section-title--${section.variant}` : ""}`}
                id={`about-info-section-${section.id}`}
              >
                {section.variant === "information" && (
                  <Info
                    aria-hidden="true"
                    className="about-info-popup__section-title-icon about-info-popup__section-title-icon--information"
                  />
                )}
                {section.variant === "warning" && (
                  <TriangleAlert
                    aria-hidden="true"
                    className="about-info-popup__section-title-icon about-info-popup__section-title-icon--warning"
                  />
                )}
                {t(section.title)}
              </h3>
              {section.content.map((block, index) =>
                renderContentBlock(block, index, t),
              )}
            </section>
          ))}
        </div>
      </section>
    </div>
  );
};

export default InfoPopup;
