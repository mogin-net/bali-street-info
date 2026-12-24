import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ComponentProps, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/i18n";
import type { RoutePreview } from "@/services/reportService";

// Leaflet needs a real browser; these tests only look at the text around the maps.
vi.mock("./mapPreview", () => ({ default: () => null }));
vi.mock("react-leaflet", () => ({
  MapContainer: () => null,
  TileLayer: () => null,
  Marker: () => null,
  useMap: () => null,
  useMapEvents: () => null,
}));

import InfoPopup from "@/pages/about/infoPopup";
import Head from "./head";
import ReportPopUp from "./partials/reportPopUp";
import ReportList from "./reportList";

const point = { lat: -8.69, lng: 115.261 };
const routePreview = {
  start_snap_distance_m: 1.25,
  end_snap_distance_m: 2,
  route_length_m: 120.4,
  network_version: "v1",
  route_signature: "sig",
} as RoutePreview;

function renderIn(language: "id" | "en", ui: ReactNode) {
  localStorage.setItem("site-language", language);
  return render(
    <LanguageProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </LanguageProvider>,
  );
}

function reportList(props: Partial<ComponentProps<typeof ReportList>> = {}) {
  return (
    <ReportList
      startPoint={point}
      endPoint={point}
      startStreetName="Jalan Danau Tamblingan"
      endStreetName="Jalan Danau Tamblingan"
      isResolvingStart={false}
      isResolvingEnd={false}
      startStreetLookupFailed={false}
      endStreetLookupFailed={false}
      routePreview={routePreview}
      isResolvingRoute={false}
      routePreviewError={null}
      onOpenLocation={() => {}}
      {...props}
    />
  );
}

function submitWithCategory(submitLabel: string) {
  fireEvent.click(document.querySelector('input[value="upacara"]')!);
  fireEvent.click(screen.getByRole("button", { name: submitLabel }));
}

describe("report page text", () => {
  it("is in English when English is chosen", () => {
    renderIn("en", <><Head />{reportList()}</>);

    expect(screen.getByRole("heading", { name: "Report a Road Closure" })).toBeInTheDocument();
    expect(screen.getByText("Road Location")).toBeInTheDocument();
    expect(screen.getByText("Distance to road: start 1.3 m, end 2.0 m. Route length approximately 120 m.")).toBeInTheDocument();
    expect(screen.getByText("Issue Description (Optional)")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Briefly and clearly describe why the road is closed...")).toBeInTheDocument();
  });

  it("stays the same in Indonesian", () => {
    renderIn("id", reportList());

    expect(screen.getByText("Titik menempel ke jalan: awal 1.3 m, akhir 2.0 m. Panjang jalur sekitar 120 m.")).toBeInTheDocument();
    expect(screen.getByText("Deskripsi Masalah (Opsional)")).toBeInTheDocument();
  });

  it("offers to pick a location in English", () => {
    renderIn("en", reportList({ startPoint: null, endPoint: null, routePreview: null }));

    expect(screen.getByRole("button", { name: /Click to select the closure location/ })).toBeInTheDocument();
  });

  it("names the missing road points in English", () => {
    renderIn("en", reportList({ startStreetName: null, endStreetName: null }));

    submitWithCategory("Submit Report");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Road names for start point and end point were not found. Select those points again on the map before submitting.",
    );
  });

  it("translates service errors, both inline and as the validation message", () => {
    renderIn("en", reportList({ routePreview: null, routePreviewError: "Laporan tidak ditemukan." }));

    submitWithCategory("Submit Report");

    const alerts = screen.getAllByRole("alert").map((alert) => alert.textContent);
    expect(alerts).toEqual(["Report not found.", "Report not found."]);
  });

  it("asks for confirmation in English", () => {
    renderIn("en", reportList());

    submitWithCategory("Submit Report");

    expect(screen.getByText("Ready to submit?")).toBeInTheDocument();
    expect(screen.getByText("Please check that all report details are correct before submitting.")).toBeInTheDocument();
  });

  it("labels the location picker in English", () => {
    renderIn("en", (
      <ReportPopUp
        startPoint={point}
        endPoint={null}
        startStreetName={null}
        endStreetName={null}
        isResolvingStart={false}
        isResolvingEnd={false}
        startStreetLookupFailed={false}
        endStreetLookupFailed={false}
        activePoint="end"
        onChangeActive={() => {}}
        onChangeStart={() => {}}
        onChangeEnd={() => {}}
        onReset={() => {}}
        onSave={() => {}}
        onClose={() => {}}
      />
    ));

    expect(screen.getByRole("heading", { name: "Select Road Closure Location" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Location panel half. Use the up or down arrow keys to resize." })).toBeInTheDocument();
  });

  it("labels the information panel handle in English", () => {
    renderIn("en", <InfoPopup open onClose={() => {}} />);

    expect(screen.getByRole("button", { name: "Information panel expanded. Use the up or down arrow keys to resize." })).toBeInTheDocument();
  });
});
