import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  MapPin,
  Construction,
  Clock,
  CircleCheck,
  CircleX,
  CarFront,
  Motorbike,
  Users,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import "./style.css";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  getReportDetail,
  submitReportConfirmation,
  type ReportDetail as ReportDetailData,
} from "@/services/detailInfoService";
import { getReportErrorMessage } from "@/services/reportService";
import PageMetadata from "@/components/PageMetadata";
import { useLanguage } from "@/i18n";
import InfoPopup from "../about/infoPopup";

interface LoadedReport {
  reportId: string;
  report: ReportDetailData | null;
  error: string | null;
}

function DetailInfo() {
  const { language, t } = useLanguage();
  const { reportId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const collapseButtonRef = useRef<HTMLButtonElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const [loaded, setLoaded] = useState<LoadedReport | null>(null);
  // The loaded result only counts once it belongs to the report in the URL,
  // so switching reports shows the loading state without resetting state.
  const isLoading = !loaded || loaded.reportId !== reportId;
  const report = isLoading ? null : loaded.report;
  const loadError = isLoading ? null : loaded.error;
  const [voteError, setVoteError] = useState<string | null>(null);
  const [voteMessage, setVoteMessage] = useState<string | null>(null);
  const [isSubmittingVote, setIsSubmittingVote] = useState(false);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
  const [isDesktopLayout, setIsDesktopLayout] = useState(() =>
    window.matchMedia("(min-width: 1024px)").matches,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const updateLayout = () => setIsDesktopLayout(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  const onClose = () => {
    const navigationState = location.state as
      | { returnFocusReportId?: string }
      | null;
    const returnFocusReportId = navigationState?.returnFocusReportId;

    navigate(
      "/",
      returnFocusReportId
        ? { state: { restoreFocusReportId: returnFocusReportId } }
        : undefined,
    );
  };

  useEffect(() => {
    if (isLoading) return;
    closeButtonRef.current?.focus();
  }, [isLoading, reportId]);

  useEffect(() => {
    if (isPanelCollapsed) expandButtonRef.current?.focus();
    else collapseButtonRef.current?.focus();
  }, [isPanelCollapsed]);

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key !== "Tab" || isDesktopLayout) return;

    const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusableElements?.length) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  };
  const streetNameForTitle = report?.streetName.replace(/^jalan\s+/i, "");
  const metadataTitle = report
    ? language === "id"
      ? `${report.status === "closed" ? "Penutupan" : "Kondisi"} Jalan ${streetNameForTitle} | Peta Penutupan Jalan Sanur`
      : `${report.status === "closed" ? "Road Closure" : "Road Condition"}: ${streetNameForTitle} | Sanur Road Closure Map`
    : t("Detail laporan kondisi jalan di kawasan Sanur, Bali.");
  const metadataDescription = report
    ? `${report.streetName} ${language === "id" ? "di" : "in"} Sanur, Bali: ${t("Kategori")} ${t(report.category.charAt(0).toUpperCase() + report.category.slice(1))}, ${t("Status")} ${t(report.status === "closed" ? "Ditutup" : report.status === "open" ? "Sudah Dibuka" : "Kedaluwarsa")}.${report.description ? ` ${report.description}` : ""}`
    : t("Detail laporan kondisi jalan di kawasan Sanur, Bali.");

  useEffect(() => {
    if (!reportId) return;

    let isCurrent = true;

    getReportDetail(reportId)
      .then((data) => {
        if (isCurrent) setLoaded({ reportId, report: data, error: null });
      })
      .catch((error) => {
        console.error("Gagal memuat detail laporan:", error);
        if (isCurrent) {
          setLoaded({
            reportId,
            report: null,
            error: "Detail laporan gagal dimuat.",
          });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [reportId]);

  if (!reportId) return <Navigate to="/" replace />;

  const pageMetadata = (
    <PageMetadata
      title={metadataTitle}
      description={metadataDescription}
      robots="index,follow"
      priority={10}
    />
  );

  if (isLoading) {
    return (
      <>
        {pageMetadata}
        {isDesktopLayout ? (
          <div className="popup-overlay" role="status" aria-live="polite">
            {t("Memuat detail laporan...")}
          </div>
        ) : (
          <InfoPopup
            open
            onClose={onClose}
            overlayClassName="about-info-popup--detail"
            hideTitle
            dialogLabel={t("Detail laporan")}
            detailCloseButton
          >
            <p role="status" aria-live="polite">
              {t("Memuat detail laporan...")}
            </p>
          </InfoPopup>
        )}
      </>
    );
  }

  if (loadError) {
    return (
      <>
        {pageMetadata}
        {isDesktopLayout ? (
          <div className="popup-overlay" onClick={onClose}>
            <div
              className="popup"
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={t("Detail laporan gagal dimuat.")}
              onKeyDown={handleDialogKeyDown}
              onClick={(event) => event.stopPropagation()}
            >
              <p>{t(loadError)}</p>
              <button ref={closeButtonRef} type="button" className="popup-close" onClick={onClose}>
                {t("Kembali ke peta")}
              </button>
            </div>
          </div>
        ) : (
          <InfoPopup
            open
            onClose={onClose}
            overlayClassName="about-info-popup--detail"
            hideTitle
            dialogLabel={t("Detail laporan")}
            detailCloseButton
          >
            <p role="alert">{t(loadError)}</p>
            <button type="button" className="popup-close" onClick={onClose}>
              {t("Kembali ke peta")}
            </button>
          </InfoPopup>
        )}
      </>
    );
  }

  if (!report)
    return (
      <>
        {pageMetadata}
        <Navigate to="/" replace />
      </>
    );

  const roadStatus = {
    closed: "Ditutup",
    open: "Sudah Dibuka",
    expired: "Kedaluwarsa",
  }[report.status];

  const isRoadOpen = report.status === "open";

  const roadData = {
    name: report.streetName,
    location: "Sanur, Denpasar Selatan, Bali",
    category:
      report.category.charAt(0).toUpperCase() + report.category.slice(1),
    reportTime: new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Asia/Makassar",
    }).format(new Date(report.dtCreated)),
    motorcycleAccess: isRoadOpen
      ? "Dapat dilewati"
      : report.isMotorcycleForbidden
        ? "Tidak dapat dilewati"
        : "Dapat dilewati",
    carAccess: isRoadOpen
      ? "Dapat dilewati"
      : report.isCarForbidden
        ? "Tidak dapat dilewati"
        : "Dapat dilewati",
    description:
      report.description ||
      t("Jalan ini ditutup karena ada {{category}}.", {
        category: t(
          report.category.charAt(0).toUpperCase() + report.category.slice(1),
        ).toLowerCase(),
      }),
  };

  const submitConfirmation = async (isStillClosed: boolean) => {
    if (isSubmittingVote || report.status === "expired") return;

    try {
      setIsSubmittingVote(true);
      setVoteError(null);
      setVoteMessage(null);

      const result = await submitReportConfirmation(
        report.reportId,
        isStillClosed,
      );
      setLoaded((current) =>
        current?.report
          ? {
              ...current,
              report: {
                ...current.report,
                status: result.reportStatus,
                closedCount: result.closedCount,
                openCount: result.openCount,
              },
            }
          : current,
      );

      setVoteMessage(
        result.confirmationRecorded
          ? "Konfirmasi Anda berhasil disimpan."
          : "Laporan telah kedaluwarsa; konfirmasi tidak disimpan.",
      );
    } catch (error) {
      console.error("Gagal menyimpan konfirmasi:", error);
      setVoteError(getReportErrorMessage(error));
    } finally {
      setIsSubmittingVote(false);
    }
  };

  const infoItems = [
    {
      label: "Kategori",
      icon: Construction,
      value: t(roadData.category),
    },
    {
      label: "Waktu Awal Laporan",
      icon: Clock,
      value: roadData.reportTime,
    },
    {
      label: "Status",
      icon:
        report.status === "closed"
          ? CircleX
          : report.status === "open"
            ? CircleCheck
            : Clock,
      value: t(roadStatus),
    },
    {
      label: "Akses Motor",
      icon: Motorbike,
      value: t(roadData.motorcycleAccess),
    },
    {
      label: "Akses Mobil",
      icon: CarFront,
      value: t(roadData.carAccess),
    },
  ];
  const descriptionItem = {
    label: "Deskripsi",
    icon: MessageSquare,
    value: roadData.description,
  };

  const detailContent = (
    <>
      <div className="road-header">
        <h2 id="road-detail-title">{roadData.name}</h2>

        <p className="road-location">
          <MapPin size={16} />
          {roadData.location}
        </p>

        <span className="road-status">
          {report.status === "closed" ? (
            <CircleX size={14} />
          ) : report.status === "open" ? (
            <CircleCheck size={14} />
          ) : (
            <Clock size={14} />
          )}
          {t(roadStatus)}
        </span>
      </div>

      <div className="road-information">
        {infoItems.map((item) => {
          const Icon = item.icon;

          return (
            <div className="info-item" key={t(item.label)}>
              <span className="info-label">
                <Icon size={16} />
                {t(item.label)}
              </span>

              <p>{item.value}</p>
            </div>
          );
        })}

        <div className="info-item">
          <span className="info-label">
            <Users size={16} />
            {t("Jumlah Konfirmasi")}
          </span>

          <div className="confirmation-counts">
            <div className="confirmation-count-row">
              <span>
                <CircleX size={14} />
                {t("Ditutup")}
              </span>
              <strong>{report.closedCount}</strong>
            </div>

            <div className="confirmation-count-row">
              <span>
                <CircleCheck size={14} />
                {t("Dibuka")}
              </span>
              <strong>{report.openCount}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="info-item">
        <span className="info-label">
          <MessageSquare size={16} />
          {t(descriptionItem.label)}
        </span>
        <p>{descriptionItem.value}</p>
      </div>

      <div className="road-confirmation">
        <h3>{t("Konfirmasi Kondisi Jalan")}</h3>

        {report.status === "expired" && (
          <p role="status">
            {t("Laporan ini sudah kedaluwarsa dan tidak menerima konfirmasi.")}
          </p>
        )}
        {voteError && <p role="alert">{t(voteError)}</p>}
        {voteMessage && <p role="status">{t(voteMessage)}</p>}

        <div className="confirmation-buttons">
          <button
            onClick={() => void submitConfirmation(true)}
            disabled={isSubmittingVote || report.status === "expired"}
          >
            <CircleX size={16} />
            {t("Masih Ditutup")}
          </button>

          <button
            onClick={() => void submitConfirmation(false)}
            disabled={isSubmittingVote || report.status === "expired"}
          >
            <CircleCheck size={16} />
            {t("Sudah Dibuka")}
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      {pageMetadata}
      {isDesktopLayout ? (
        <div
          className={`popup-overlay detail-info-layout${isPanelCollapsed ? " detail-info-layout--collapsed" : ""}`}
          onClick={onClose}
        >
          <div
            ref={dialogRef}
            className="popup detail-info-panel"
            role="dialog"
            aria-modal={!isPanelCollapsed}
            aria-labelledby="road-detail-title"
            inert={isPanelCollapsed}
            onKeyDown={handleDialogKeyDown}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              ref={collapseButtonRef}
              type="button"
              className="detail-panel-toggle detail-panel-toggle--collapse"
              aria-label={t("Sembunyikan panel")}
              title={t("Sembunyikan panel")}
              aria-expanded={!isPanelCollapsed}
              onClick={() => setIsPanelCollapsed(true)}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <div className="popup-top">
              <button
                ref={closeButtonRef}
                type="button"
                className="detail-info-close"
                aria-label={t("Tutup detail laporan")}
                title={t("Tutup")}
                onClick={onClose}
              >
                <X aria-hidden="true" />
              </button>
            </div>
            {detailContent}
          </div>
          {isPanelCollapsed && (
            <button
              ref={expandButtonRef}
              type="button"
              className="detail-panel-toggle detail-panel-toggle--expand"
              aria-label={t("Tampilkan panel")}
              title={t("Tampilkan panel")}
              aria-expanded={false}
              onClick={(event) => {
                event.stopPropagation();
                setIsPanelCollapsed(false);
              }}
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <InfoPopup
          open
          onClose={onClose}
          overlayClassName="about-info-popup--detail"
          hideTitle
          dialogLabel={t("Detail laporan")}
          detailCloseButton
        >
          {detailContent}
        </InfoPopup>
      )}
    </>
  );
}

export default DetailInfo;
