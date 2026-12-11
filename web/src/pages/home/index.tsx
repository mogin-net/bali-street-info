import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Map as LeafletMap,
  TileLayer,
  CircleMarker,
  Marker,
  DivIcon,
  Polyline,
  LayerGroup,
  LatLngBounds,
  type LocationEvent,
} from "leaflet";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  MapPin,
  Info,
  Search,
  List,
  Construction,
  Ticket,
  SquareExclamationPoint,
  PartyPopper,
  CircleEllipsis,
  CircleX,
  CircleCheck,
  PenLine,
  Crosshair,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import InfoPopup from "../about/infoPopup";
import PageMetadata from "@/components/PageMetadata";
import { useLanguage } from "@/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";
// import { mockReports } from "./data";
import {
  getHomeRoadSegments,
  type HomeRoadSegment,
} from "../../services/homeService";

import "./style.css";

const BALI_CENTER: [number, number] = [-8.409518, 115.188919];
const SANUR_BOUNDS = new LatLngBounds([-8.721, 115.238], [-8.668, 115.283]);

const categories = [
  { name: "Semua", icon: List },
  { name: "Perbaikan", icon: Construction },
  { name: "Upacara", icon: Ticket },
  { name: "Bencana", icon: SquareExclamationPoint },
  { name: "Event", icon: PartyPopper },
  { name: "Lainnya", icon: CircleEllipsis },
] as const;

const legends = [
  { label: "Jalan ditutup", icon: CircleX },
  { label: "Jalan sudah dibuka", icon: CircleCheck },
] as const;

type Category = (typeof categories)[number]["name"];

type SearchResult = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
};

function getSanurPosition(result: SearchResult): [number, number] | null {
  const lat = Number(result.lat);
  const lon = Number(result.lon);

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const position: [number, number] = [lat, lon];

  return SANUR_BOUNDS.contains(position) ? position : null;
}

// Buat aman teks dari karakter aneh supaya gak error pas nampil di tooltip peta
function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function Home() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const currentPathnameRef = useRef(location.pathname);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const locationMarkerRef = useRef<CircleMarker | null>(null);
  const searchMarkerRef = useRef<CircleMarker | null>(null);
  const reportsLayerRef = useRef<LayerGroup | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const lastSearchAtRef = useRef<number | null>(null);

  useEffect(() => {
    currentPathnameRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const isDesktop = window.matchMedia("(min-width: 601px)").matches;
    let resizeFrame = 0;
    let resizeTimeout = 0;
    const resizeObserver = new ResizeObserver(() => {
      if (!isDesktop) {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
          mapRef.current?.invalidateSize({ pan: false });
        });
        return;
      }

      window.clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        mapRef.current?.invalidateSize({ pan: false });
      }, 260);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(resizeFrame);
      window.clearTimeout(resizeTimeout);
      resizeObserver.disconnect();
    };
  }, []);

  const [activeCategory, setActiveCategory] = useState<Category>("Semua");
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [isInfoPopupOpen, setIsInfoPopupOpen] = useState(false);

  const [roadSegments, setRoadSegments] = useState<HomeRoadSegment[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);

  const [isLocating, setIsLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchMessage, setSearchMessage] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  // Ambil data jalan dari database pas halaman pertama kali dibuka
  useEffect(() => {
    let active = true;
    let hasLoadedOnce = false;
    let requestInFlight = false;

    async function loadRoadSegments() {
      if (requestInFlight) return;
      requestInFlight = true;

      try {
        if (!hasLoadedOnce) setIsLoadingReports(true);
        setReportsError(null);

        const segments = await getHomeRoadSegments(activeCategory);

        if (active) {
          setRoadSegments(segments);
        }
      } catch (error) {
        console.error("Gagal mengambil laporan Home:", error);

        if (active) {
          setReportsError("Gagal memuat data penutupan jalan.");
        }
      } finally {
        hasLoadedOnce = true;
        requestInFlight = false;
        if (active) {
          setIsLoadingReports(false);
        }
      }
    }

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void loadRoadSegments();
      }
    };

    void loadRoadSegments();
    const refreshTimer = window.setInterval(refreshWhenVisible, 60_000);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [activeCategory, location.pathname]);

  useEffect(() => {
    if (location.pathname !== "/") return;

    const navigationState = location.state as
      | { restoreFocusReportId?: string }
      | null;
    const reportIdToFocus = navigationState?.restoreFocusReportId;
    if (!reportIdToFocus) return;

    let timeoutId: number | undefined;
    let attempts = 0;
    const restoreMarkerFocus = () => {
      const marker = [...(mapContainerRef.current?.querySelectorAll<HTMLElement>("[data-report-id]") ?? [])]
        .find((element) => element.dataset.reportId === reportIdToFocus);

      if (marker) {
        marker.focus();
        navigate("/", { replace: true, state: null });
        return;
      }

      if (attempts < 10) {
        attempts += 1;
        timeoutId = window.setTimeout(restoreMarkerFocus, 50);
      } else {
        navigate("/", { replace: true, state: null });
      }
    };

    restoreMarkerFocus();
    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [location.pathname, location.state, navigate]);

  // menyiapkan peta Leaflet dan aktifin GPS pas pertama kali membuka webnya 
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const map = new LeafletMap(container, {
      zoomControl: true,
      scrollWheelZoom: true,
      minZoom: 8,
      maxZoom: 19,
    }).setView(BALI_CENTER, 10);

    mapRef.current = map;
    map.zoomControl?.setPosition("bottomright");

    new TileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      noWrap: true,
    }).addTo(map);

    reportsLayerRef.current = new LayerGroup().addTo(map);

    const handleLocationFound = (event: LocationEvent) => {
      setIsLocating(false);

      if (locationMarkerRef.current) {
        locationMarkerRef.current.setLatLng(event.latlng);
      } else {
        locationMarkerRef.current = new CircleMarker(event.latlng, {
          radius: 8,
          color: "#FFFFFF",
          weight: 3,
          fillColor: "#2563EB",
          fillOpacity: 1,
        }).addTo(map);
      }

      setLocationMessage("");
      const isDesktopDetailRoute =
        currentPathnameRef.current !== "/" &&
        window.matchMedia("(min-width: 601px)").matches;
      if (!isDesktopDetailRoute) {
        map.flyTo(event.latlng, Math.max(map.getMinZoom(), 17));
      }
    };

    const handleLocationError = () => {
      setIsLocating(false);
      setLocationMessage(
        "Lokasi tidak ditemukan. Periksa izin lokasi di browser.",
      );

      setTimeout(() => setLocationMessage(""), 5000);
    };

    const handleMapClick = () => {
      setSelectedReportId(null);
    };

    map.on("locationfound", handleLocationFound);
    map.on("locationerror", handleLocationError);
    map.on("click", handleMapClick);

    if (navigator.geolocation) {
      map.locate({
        setView: false,
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      });
    } else {
      map.setView(BALI_CENTER, 10);
    }

    return () => {
      searchAbortRef.current?.abort();

      map.off("locationfound", handleLocationFound);
      map.off("locationerror", handleLocationError);
      map.off("click", handleMapClick);
      map.stopLocate();

      reportsLayerRef.current?.clearLayers();
      reportsLayerRef.current?.remove();

      reportsLayerRef.current = null;
      locationMarkerRef.current = null;
      searchMarkerRef.current = null;
      mapRef.current = null;

      map.remove();
    };
  }, []);

  useEffect(() => {
    searchMarkerRef.current?.setTooltipContent(t("Hasil pencarian"));
    const controls = mapRef.current?.getContainer();
    const zoomIn = controls?.querySelector(".leaflet-control-zoom-in");
    const zoomOut = controls?.querySelector(".leaflet-control-zoom-out");
    for (const [button, label] of [
      [zoomIn, t("Perbesar")],
      [zoomOut, t("Perkecil")],
    ] as const) {
      button?.setAttribute("title", label);
      button?.setAttribute("aria-label", label);
    }
  }, [t]);

  // Gambar garis rute jalan dan ikon status di peta berdasarkan data yang ada
  const renderReports = useCallback(
    (currentSelectedId: string | null) => {
      const layerGroup = reportsLayerRef.current;
      if (!layerGroup) return;

      layerGroup.clearLayers();

      // Sudah difilter per kategori oleh RPC get_home_road_segments.
      const displayedReports = roadSegments;

      // Satu laporan bisa mencakup banyak ruas OSM; ikon status cukup satu
      // per laporan, di segmen tengahnya.
      const segmentsByReport = new Map<string, typeof displayedReports>();
      displayedReports
        .filter((report) => report.roadPath.length >= 2)
        .forEach((report) =>
          segmentsByReport.set(report.reportId, [
            ...(segmentsByReport.get(report.reportId) ?? []),
            report,
          ]),
        );
      const markerSegmentIds = new Set(
        [...segmentsByReport.values()].map((segments) => {
          const ordered = segments.toSorted(
            (a, b) => a.segmentOrder - b.segmentOrder,
          );
          return ordered[Math.floor((ordered.length - 1) / 2)].segmentId;
        }),
      );

      displayedReports.forEach((report) => {
        if (report.roadPath.length < 2) return;

        const isClosed = report.status === "closed";
        const isSelected = currentSelectedId === report.reportId;
        const statusColor = isClosed ? "#DC2626" : "#16A34A";

        // membuat garis rute di peta
        const polyline = new Polyline(report.roadPath, {
          color: statusColor,
          weight: isSelected ? 8 : 6,
          opacity: isSelected ? 1 : 0.85,
          lineCap: "round",
          lineJoin: "round",
        });

        polyline.bindTooltip(
          `<div>
            <strong>${escapeHtml(report.streetName ?? t("Jalan tanpa nama"))}</strong>
            <br/>
            <span style="color:${statusColor};font-weight:600">
              ${t(isClosed ? "Jalan ditutup" : "Jalan sudah dibuka")}
            </span>
          </div>`,
          { sticky: true },
        );

        polyline.addTo(layerGroup);

        const markerPosition = report.markerPosition;

        polyline.on("click", (event) => {
          event.originalEvent?.stopPropagation();

          setSelectedReportId((prev) =>
            prev === report.reportId ? null : report.reportId,
          );

          mapRef.current?.panTo(markerPosition, {
            animate: true,
          });
        });

        if (report.startMarkerPosition) {
          new CircleMarker(report.startMarkerPosition, {
            radius: 5,
            color: "#FFFFFF",
            weight: 2,
            fillColor: "#111827",
            fillOpacity: 1,
          })
            .bindTooltip(t("Titik awal penutupan"))
            .addTo(layerGroup);
        }

        if (report.endMarkerPosition) {
          new CircleMarker(report.endMarkerPosition, {
            radius: 5,
            color: "#FFFFFF",
            weight: 2,
            fillColor: "#DC2626",
            fillOpacity: 1,
          })
            .bindTooltip(t("Titik akhir penutupan"))
            .addTo(layerGroup);
        }

        if (!markerSegmentIds.has(report.segmentId)) return;

        const size = isSelected ? 34 : 26;
        const anchor = size / 2;
        const iconSize = isSelected ? 16 : 12;

        const iconMarkup = renderToStaticMarkup(
          isClosed ? (
            <X size={iconSize} strokeWidth={3.5} color="#FFFFFF" />
          ) : (
            <Check size={iconSize} strokeWidth={3.5} color="#FFFFFF" />
          ),
        );

        // Bikin tampilan ikon marker-nya
        const statusIcon = new DivIcon({
          className: `status-marker-icon ${
            isSelected ? "status-marker-selected" : ""
          }`,
          iconSize: [size, size],
          iconAnchor: [anchor, anchor],
          html: `
            <div style="
              width:${size}px;
              height:${size}px;
              background-color:${statusColor};
              border:${isSelected ? "3px" : "2.5px"} solid #FFFFFF;
              border-radius:50%;
              box-shadow:${
                isSelected
                  ? "0 0 0 3px #191919, 0 4px 12px rgba(0,0,0,0.45)"
                  : "0 2px 5px rgba(0,0,0,0.3)"
              };
              display:flex;
              align-items:center;
              justify-content:center;
              color:#FFFFFF;
              box-sizing:border-box;
              cursor:pointer;
              transition:transform 0.2s ease;
            ">
              ${iconMarkup}
            </div>
          `,
        });

        const marker = new Marker(markerPosition, {
          icon: statusIcon,
        });

        marker.bindTooltip(
          `<div>
            <strong>${escapeHtml(report.streetName ?? t("Jalan tanpa nama"))}</strong>
            <br/>
            <span>${escapeHtml(t(isClosed ? "{street} sedang ditutup" : "{street} sudah dibuka kembali").replace("{street}", report.streetName ?? t("Jalan tanpa nama")))}</span>
          </div>`,
          {
            direction: "top",
            offset: [0, -10],
          },
        );

        marker.on("click", (event) => {
          event.originalEvent?.stopPropagation();

          setSelectedReportId(report.reportId);
          navigate(`/detail/${report.reportId}`, {
            state: { returnFocusReportId: report.reportId },
          });

          mapRef.current?.panTo(markerPosition, {
            animate: true,
          });
        });

        marker.addTo(layerGroup);
        const markerElement = marker.getElement();
        markerElement?.setAttribute("data-report-id", report.reportId);
        markerElement?.setAttribute(
          "aria-label",
          `${report.streetName ?? t("Jalan tanpa nama")}. ${t(isClosed ? "Jalan ditutup" : "Jalan sudah dibuka")}. ${t("Buka detail laporan jalan")}`,
        );
        markerElement?.setAttribute(
          "title",
          `${report.streetName ?? t("Jalan tanpa nama")}. ${t(isClosed ? "Jalan ditutup" : "Jalan sudah dibuka")}`,
        );
        markerElement?.addEventListener("keydown", (event: KeyboardEvent) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          event.stopPropagation();
          markerElement.click();
        });

        if (isSelected) {
          marker.openTooltip();
        }
      });
    },
    [roadSegments, navigate, t],
  );

  // Update tampilan peta kalau kategori atau datanya berubah
  useEffect(() => {
    renderReports(selectedReportId);
  }, [selectedReportId, renderReports]);

  function chooseCategory(category: Category) {
    setActiveCategory(category);
  }

  // Tombol buat ngecek and geser peta ke lokasi HP kamu sekarang
  function goToMyLocation() {
    const map = mapRef.current;

    if (!map || isLocating) return;

    if (!navigator.geolocation) {
      setLocationMessage("Browser tidak mendukung fitur lokasi.");
      return;
    }

    setIsLocating(true);
    setLocationMessage("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latlng = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        if (locationMarkerRef.current) {
          locationMarkerRef.current.setLatLng(latlng);
        } else {
          locationMarkerRef.current = new CircleMarker(latlng, {
            radius: 8,
            color: "#FFFFFF",
            weight: 3,
            fillColor: "#2563EB",
            fillOpacity: 1,
          }).addTo(map);
        }

        const accuracyText =
          position.coords.accuracy > 100
            ? `Akurasi GPS sekitar ${Math.round(position.coords.accuracy)} meter.`
            : "";

        setLocationMessage(accuracyText);
        setIsLocating(false);
        map.flyTo(latlng, Math.max(map.getMinZoom(), 17));
      },
      () => {
        setIsLocating(false);
        setLocationMessage(
          "Lokasi tidak dapat diambil. Pastikan izin lokasi aktif dan coba lagi.",
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  }

  // Geser dan tandai peta ke hasil jalan yang diklik dari daftar pencarian
  function showSearchResult(result: SearchResult, closeList = false) {
    const map = mapRef.current;
    const position = getSanurPosition(result);

    if (!map || !position) return;

    searchMarkerRef.current?.remove();

    searchMarkerRef.current = new CircleMarker(position, {
      radius: 9,
      color: "#FFFFFF",
      weight: 3,
      fillColor: "#F97316",
      fillOpacity: 1,
    }).addTo(map);

    searchMarkerRef.current.bindTooltip(t("Hasil pencarian"), {
      direction: "top",
      offset: [0, -12],
    });

    map.flyTo(position, Math.max(map.getMinZoom(), 17));

    if (closeList) {
      setQuery(result.display_name.split(",")[0]);
      setSearchResults([]);
      setSearchMessage("");
    }
  }

  // Proses cari nama jalan pakai API OpenStreetMap khusus area Sanur
  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const searchTerm = query.trim();

    if (!searchTerm) {
      setSearchMessage("Masukkan nama jalan di Sanur.");
      return;
    }

    if (isSearching) return;

    const searchTime = event.timeStamp;

    if (
      lastSearchAtRef.current !== null &&
      searchTime - lastSearchAtRef.current < 1200
    ) {
      setSearchMessage("Tunggu sebentar sebelum mencari lagi.");
      return;
    }

    lastSearchAtRef.current = searchTime;
    searchAbortRef.current?.abort();

    const controller = new AbortController();
    searchAbortRef.current = controller;

    setIsSearching(true);
    setSearchResults([]);
    setSearchMessage("");

    const params = new URLSearchParams({
      q: searchTerm,
      format: "jsonv2",
      limit: "8",
      countrycodes: "id",
      viewbox: [
        SANUR_BOUNDS.getWest(),
        SANUR_BOUNDS.getNorth(),
        SANUR_BOUNDS.getEast(),
        SANUR_BOUNDS.getSouth(),
      ].join(","),
      bounded: "1",
    });

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        },
      );

      if (!response.ok) {
        throw new Error("Layanan pencarian sedang bermasalah.");
      }

      const data = (await response.json()) as SearchResult[];

      if (controller.signal.aborted) return;

      const sanurResults = data.filter(
        (result) => getSanurPosition(result) !== null,
      );

      if (sanurResults.length === 0) {
        setSearchMessage("Jalan tidak ditemukan di area Sanur pada peta.");
        return;
      }

      setSearchResults(sanurResults);
      showSearchResult(sanurResults[0]);
    } catch (error) {
      if (controller.signal.aborted) return;

      setSearchMessage(
        error instanceof Error ? error.message : "Pencarian gagal. Coba lagi.",
      );
    } finally {
      if (searchAbortRef.current === controller) {
        searchAbortRef.current = null;
        setIsSearching(false);
      }
    }
  }

  function changeSearchText(value: string) {
    searchAbortRef.current?.abort();
    searchAbortRef.current = null;

    setIsSearching(false);
    setQuery(value);
    setSearchResults([]);
    setSearchMessage("");
  }

  return (
    <>
      <PageMetadata
        title={t("Peta Penutupan Jalan Sanur, Bali")}
        description={t(
          "Informasi penutupan, pembukaan, dan kondisi jalan terkini di kawasan Sanur, Bali.",
        )}
        robots="index,follow"
      />
      <main className="flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-[#F3F3F3]">
        <header className="relative z-[1300] shrink-0 bg-white px-3 pt-3 pb-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 rounded-2xl border border-[#E5E5E5] bg-white p-3 shadow-sm sm:p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#191919] sm:size-11">
              <MapPin size={22} strokeWidth={2} className="text-white" />
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="truncate text-xs font-semibold leading-5 text-[#191919] sm:text-sm lg:text-base">
                {t("Peta Penutupan Jalan Sanur")}
              </h1>

              <p className="truncate text-[10px] leading-4 text-[#858585] sm:text-xs">
                {t("Informasi jalan ditutup di kawasan Sanur")}
              </p>
            </div>

            {/* Info Web */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("Informasi aplikasi")}
              className="size-9 shrink-0 rounded-full text-[#191919] hover:bg-[#F3F3F3]"
              onClick={() => setIsInfoPopupOpen(true)}
            >
              <Info size={19} />
            </Button>
            {location.pathname === "/" && <LanguageSwitcher />}
          </div>
        </header>

        <div className="relative z-[1200] shrink-0 bg-white px-3 pb-3 sm:px-6 lg:px-8">
          <form
            onSubmit={handleSearch}
            role="search"
            className="relative w-full"
          >
            <Button
              type="submit"
              variant="ghost"
              size="icon"
              disabled={isSearching}
              aria-label={t("Cari jalan")}
              className="absolute top-1/2 left-1 z-10 size-10 -translate-y-1/2 text-[#999999]"
            >
              <Search size={18} />
            </Button>

            <Input
              type="search"
              value={query}
              onChange={(event) => changeSearchText(event.target.value)}
              placeholder={t("Cari jalan di Sanur...")}
              aria-label={t("Cari jalan di Sanur")}
              className="h-10 w-full rounded-xl border-[#E5E5E5] bg-white pr-3 pl-11 text-xs text-[#191919] shadow-sm placeholder:text-[#A0A0A0]"
            />

            {(isSearching || searchMessage || searchResults.length > 0) && (
              <div className="absolute top-12 right-0 left-0 z-10 max-h-56 overflow-y-auto rounded-xl border border-[#E5E5E5] bg-white p-2 text-xs shadow-lg">
                {isSearching && (
                  <p className="px-2 py-1">
                    {t("Sedang mencari jalan di Sanur...")}
                  </p>
                )}

                {searchMessage && (
                  <p role="status" className="px-2 py-1">
                    {t(searchMessage)}
                  </p>
                )}

                {searchResults.map((result) => (
                  <Button
                    key={result.place_id}
                    type="button"
                    variant="ghost"
                    onClick={() => showSearchResult(result, true)}
                    className="h-auto w-full justify-start gap-2 whitespace-normal rounded-lg px-2 py-2 text-left text-xs text-[#191919]"
                  >
                    <MapPin size={15} className="shrink-0" />

                    <span className="min-w-0 break-words">
                      {result.display_name}
                    </span>
                  </Button>
                ))}
              </div>
            )}
          </form>
        </div>

        <section className="relative min-h-0 min-w-0 flex-1">
          {(isLoadingReports || reportsError || roadSegments.length === 0) && (
            <div
              role="status"
              className="pointer-events-none absolute left-1/2 top-20 z-[1090] w-max max-w-[calc(100%-24px)] -translate-x-1/2 rounded-lg bg-white/95 px-4 py-2 text-center text-xs text-[#191919] shadow-md"
            >
              {isLoadingReports
                ? t("Memuat data penutupan jalan...")
                : reportsError
                  ? t(reportsError)
                  : t("Belum ada laporan penutupan jalan.")}
            </div>
          )}

          <nav
            aria-label={t("Filter kategori laporan")}
            className="pointer-events-auto absolute left-1/2 top-3 z-[1100] w-max max-w-[calc(100%-24px)] -translate-x-1/2 overflow-x-auto rounded-xl border border-[#D5D5D5] bg-white/95 p-2 shadow-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:max-w-[calc(100%-48px)]"
          >
            <div className="flex w-max items-center gap-2">
              {categories.map(({ name, icon: Icon }) => (
                <Button
                  key={name}
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-pressed={activeCategory === name}
                  onClick={() =>
                    chooseCategory(
                      activeCategory === name && name !== "Semua"
                        ? "Semua"
                        : name,
                    )
                  }
                  className={`h-11 shrink-0 gap-2 rounded-lg border px-3 text-xs shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                    activeCategory === name
                      ? "border-[#191919] bg-[#191919] text-white hover:bg-[#333333] hover:text-white"
                      : "border-[#D5D5D5] bg-white text-[#191919] hover:bg-[#F3F3F3] hover:text-[#191919]"
                  }`}
                >
                  <Icon size={16} strokeWidth={2} className="shrink-0" />

                  <span>{t(name)}</span>
                </Button>
              ))}
            </div>
          </nav>

          <div className="pointer-events-none absolute right-3 bottom-[180px] z-[1100] flex flex-col items-end gap-2 sm:right-4 sm:bottom-[200px]">
            {(isLocating || locationMessage) && (
              <div
                role="status"
                className="pointer-events-auto max-w-60 rounded-lg bg-white px-3 py-2 text-xs text-[#191919] shadow-md"
              >
                {isLocating
                  ? t("Sedang mencari lokasi...")
                  : t(
                      locationMessage.replace(
                        /Akurasi GPS sekitar (\d+) meter\./,
                        "Akurasi GPS sekitar {meters} meter.",
                      ),
                    ).replace(
                      "{meters}",
                      locationMessage.match(/\d+/)?.[0] ?? "",
                    )}
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={goToMyLocation}
              disabled={isLocating}
              aria-label={t("Lokasi Saya (khusus Sanur)")}
              title={t("Lokasi Saya")}
              className="pointer-events-auto size-10 rounded-xl border border-[#E5E5E5] bg-white text-[#191919] shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] sm:size-11"
            >
              <Crosshair
                size={21}
                className={isLocating ? "animate-pulse" : ""}
              />
            </Button>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-[1100] px-3 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-2">
              <div className="pointer-events-auto flex shrink-0 flex-col gap-1.5 rounded-xl border border-[#E5E5E5] bg-white px-2 py-2 shadow-md sm:gap-2 sm:px-3">
                {legends.map(({ label, icon: Icon }) => (
                  <div
                    key={t(label)}
                    className="flex items-center gap-1.5 sm:gap-2"
                  >
                    <Icon size={16} className="shrink-0 text-[#191919]" />

                    <span className="whitespace-nowrap text-[9px] text-[#191919] sm:text-xs">
                      {t(label)}
                    </span>
                  </div>
                ))}
              </div>

              <Button
                type="button"
                onClick={() => navigate("/report")}
                aria-label={t("Laporkan Penutupan")}
                className="pointer-events-auto h-10 shrink-0 gap-1.5 rounded-full bg-[#191919] px-2.5 text-[10px] text-white shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:bg-[#191919] disabled:text-white disabled:opacity-100 sm:gap-2 sm:px-4 sm:text-xs"
              >
                <PenLine size={16} className="shrink-0" />

                <span className="hidden min-[360px]:inline">
                  {t("Laporkan Penutupan")}
                </span>

                <span className="min-[360px]:hidden">{t("Laporkan")}</span>
              </Button>
            </div>
          </div>

          <div
            ref={mapContainerRef}
            className="home-map h-full w-full"
            role="region"
            aria-label={t("Peta interaktif wilayah Sanur")}
          />
        </section>

        <InfoPopup
          open={isInfoPopupOpen}
          onClose={() => setIsInfoPopupOpen(false)}
        />

        <Outlet />
      </main>
    </>
  );
}

export default Home;
