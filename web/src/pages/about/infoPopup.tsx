import { Fragment, useEffect, type ReactNode } from "react";
import { Check, Info, TriangleAlert, X } from "lucide-react";
import type { InfoContentBlock, InfoInlineContent } from "./infoContent";
import { infoSections } from "./infoContent";
import { useLanguage } from "@/i18n";
import "../../components/report/partials/reportPopup.css";
import "./about.css";

interface InfoPopupProps {
  open: boolean;
  onClose: () => void;
}

type Translate = (text: string) => string;

function renderInlineContent(content: InfoInlineContent[], t: Translate): ReactNode[] {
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

function renderContentBlock(block: InfoContentBlock, index: number, t: Translate) {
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

const InfoPopup = ({ open, onClose }: InfoPopupProps) => {
  const { t } = useLanguage();
  useEffect(() => {
    if (!open) return;

    document.body.classList.add("about-info-popup-open");
    return () => document.body.classList.remove("about-info-popup-open");
  }, [open]);

  if (!open) return null;

  return (
    <div className="report-popup__overlay about-info-popup">
      <section
        aria-labelledby="about-info-popup-title"
        aria-modal="true"
        className="report-popup__panel report-popup__surface about-info-popup__surface"
        role="dialog"
      >
        <header className="report-popup__header about-info-popup__header">
          <div className="report-popup__drag-handle" />

          <div className="report-popup__header-content about-info-popup__header-content">
            <h2
              className="report-popup__title about-info-popup__title"
              id="about-info-popup-title"
            >
              {t("Informasi Web")}
            </h2>

            <button
              aria-label={t("Tutup informasi aplikasi")}
              className="about-info-popup__close-button"
              onClick={onClose}
              type="button"
            >
              <X aria-hidden="true" className="about-info-popup__close-icon" />
            </button>
          </div>
        </header>

        <div className="about-info-popup__content">
          {infoSections.map((section) => (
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
              {section.content.map((block, index) => renderContentBlock(block, index, t))}
            </section>
          ))}
        </div>
      </section>
    </div>
  );
};

export default InfoPopup;
