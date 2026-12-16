import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/i18n";
import type { ReportDetail } from "@/services/detailInfoService";

vi.mock("@/services/detailInfoService", () => ({
  getReportDetail: vi.fn(),
  submitReportConfirmation: vi.fn(),
}));

import { getReportDetail, submitReportConfirmation } from "@/services/detailInfoService";
import DetailInfo from "./index";

const getReportDetailMock = vi.mocked(getReportDetail);
const submitReportConfirmationMock = vi.mocked(submitReportConfirmation);

function makeReport(overrides: Partial<ReportDetail> = {}): ReportDetail {
  return {
    reportId: "report-1",
    streetName: "Jalan Danau Tamblingan",
    category: "upacara",
    status: "closed",
    description: "Upacara adat",
    dtCreated: "2026-12-01T08:00:00Z",
    isCarForbidden: true,
    isMotorcycleForbidden: true,
    closedCount: 2,
    openCount: 1,
    ...overrides,
  };
}

/** A promise the test resolves or rejects by hand. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function GoToReport2() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate("/detail/report-2")}>
      go to report 2
    </button>
  );
}

function renderDetail(path = "/detail/report-1") {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<p>home map</p>} />
          <Route
            path="/detail/:reportId"
            element={
              <>
                <DetailInfo />
                <GoToReport2 />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>,
  );
}

describe("DetailInfo page", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("shows a loading message, then the report", async () => {
    const request = deferred<ReportDetail | null>();
    getReportDetailMock.mockReturnValue(request.promise);

    renderDetail();

    expect(screen.getByText("Memuat detail laporan...")).toBeInTheDocument();
    expect(getReportDetailMock).toHaveBeenCalledWith("report-1");

    await act(async () => request.resolve(makeReport()));

    expect(
      screen.getByRole("heading", { name: "Jalan Danau Tamblingan" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Memuat detail laporan...")).not.toBeInTheDocument();
  });

  it("shows an error with a way back to the map when loading fails", async () => {
    getReportDetailMock.mockRejectedValue(new Error("network"));

    renderDetail();

    // The desktop and mobile layouts wrap the message differently.
    expect(
      await screen.findByText("Detail laporan gagal dimuat.", { selector: "p" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Kembali ke peta" }));

    expect(screen.getByText("home map")).toBeInTheDocument();
  });

  it("goes back to the map when the report does not exist", async () => {
    getReportDetailMock.mockResolvedValue(null);

    renderDetail();

    expect(await screen.findByText("home map")).toBeInTheDocument();
  });

  it("shows the loading message again when switching to another report", async () => {
    const secondRequest = deferred<ReportDetail | null>();
    getReportDetailMock
      .mockResolvedValueOnce(makeReport())
      .mockReturnValueOnce(secondRequest.promise);

    renderDetail();
    await screen.findByRole("heading", { name: "Jalan Danau Tamblingan" });

    fireEvent.click(screen.getByRole("button", { name: "go to report 2" }));

    expect(screen.getByText("Memuat detail laporan...")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Jalan Danau Tamblingan" }),
    ).not.toBeInTheDocument();
    expect(getReportDetailMock).toHaveBeenLastCalledWith("report-2");

    await act(async () =>
      secondRequest.resolve(
        makeReport({ reportId: "report-2", streetName: "Jalan Hang Tuah" }),
      ),
    );

    expect(screen.getByRole("heading", { name: "Jalan Hang Tuah" })).toBeInTheDocument();
  });

  it("ignores a slow response for a report the user already left", async () => {
    const firstRequest = deferred<ReportDetail | null>();
    getReportDetailMock
      .mockReturnValueOnce(firstRequest.promise)
      .mockResolvedValueOnce(
        makeReport({ reportId: "report-2", streetName: "Jalan Hang Tuah" }),
      );

    renderDetail();
    fireEvent.click(screen.getByRole("button", { name: "go to report 2" }));
    await screen.findByRole("heading", { name: "Jalan Hang Tuah" });

    await act(async () => firstRequest.resolve(makeReport()));

    expect(screen.getByRole("heading", { name: "Jalan Hang Tuah" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Jalan Danau Tamblingan" }),
    ).not.toBeInTheDocument();
  });

  it("updates the vote counts after a confirmation", async () => {
    getReportDetailMock.mockResolvedValue(makeReport());
    submitReportConfirmationMock.mockResolvedValue({
      reportStatus: "closed",
      closedCount: 3,
      openCount: 1,
      confirmationRecorded: true,
    });

    renderDetail();
    await screen.findByRole("heading", { name: "Jalan Danau Tamblingan" });
    expect(screen.getByText("2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Masih Ditutup" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Konfirmasi Anda berhasil disimpan.",
    );
    expect(submitReportConfirmationMock).toHaveBeenCalledWith("report-1", true);
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.queryByText("2")).not.toBeInTheDocument();
  });
});

describe("DetailInfo page in English", () => {
  beforeEach(() => {
    localStorage.setItem("site-language", "en");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("translates the access values and the description", async () => {
    getReportDetailMock.mockResolvedValue(makeReport({ description: null }));

    renderDetail();
    await screen.findByRole("heading", { name: "Jalan Danau Tamblingan" });

    expect(screen.getAllByText("Not passable")).toHaveLength(2);
    expect(screen.getByText("Description")).toBeInTheDocument();
    expect(screen.getByText("This road is closed. Reason: ceremony.")).toBeInTheDocument();
  });

  it("labels the panel toggles", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    getReportDetailMock.mockResolvedValue(makeReport());

    renderDetail();
    await screen.findByRole("heading", { name: "Jalan Danau Tamblingan" });
    fireEvent.click(screen.getByRole("button", { name: "Hide panel" }));

    expect(screen.getByRole("button", { name: "Show panel" })).toBeInTheDocument();
  });
});

describe("DetailInfo close and dialog labels", () => {
  // The mobile layout uses the info popup; the desktop layout (the default here) has its own panel.
  const mobile = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ["id", "Detail laporan", "Tutup detail laporan", "Tutup"],
    ["en", "Detail Info", "Close Detail Info", "Close"],
  ])("are in the chosen language on mobile (%s)", async (language, dialog, close, tooltip) => {
    vi.stubGlobal("matchMedia", mobile);
    localStorage.setItem("site-language", language);
    getReportDetailMock.mockResolvedValue(makeReport());

    renderDetail();
    await screen.findByRole("heading", { name: "Jalan Danau Tamblingan" });

    expect(screen.getByRole("dialog", { name: dialog })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: close })).toHaveAttribute("title", tooltip);
  });

  it("are in Indonesian on desktop", async () => {
    getReportDetailMock.mockResolvedValue(makeReport());

    renderDetail();
    await screen.findByRole("heading", { name: "Jalan Danau Tamblingan" });

    expect(screen.getByRole("button", { name: "Tutup detail laporan" })).toHaveAttribute("title", "Tutup");
  });
});
