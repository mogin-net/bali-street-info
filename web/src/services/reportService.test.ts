import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase", async () => (await import("@/test/supabaseMock")).supabaseModule);

import { mockValidSession, supabaseMock } from "@/test/supabaseMock";
import {
  getNearestStreetName,
  getReportErrorMessage,
  resolveStreetRoute,
  submitReport,
} from "./reportService";

const startPoint = { lat: -8.68, lng: 115.26 };
const endPoint = { lat: -8.681, lng: 115.262 };
const fallbackMessage = "Permintaan belum dapat diproses. Periksa koneksi lalu coba lagi.";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("getReportErrorMessage", () => {
  it.each([
    ["P1001", "Koordinat lokasi tidak valid"],
    ["P1003", "maksimal 5 meter"],
    ["P1005", "Tidak ditemukan jalur jalan yang terhubung"],
    ["P1006", "Data jalan berubah setelah preview"],
    ["P2003", "sudah kedaluwarsa"],
    ["P2004", "Anda sudah mengirim konfirmasi"],
  ])("explains database error %s", (code, expectedText) => {
    expect(getReportErrorMessage({ code, message: "raw" })).toContain(expectedText);
  });

  it.each([
    ["an unknown code", { code: "XX000" }],
    ["a non-string code", { code: 1001 }],
    ["a plain Error", new Error("network")],
    ["null", null],
    ["a string", "oops"],
  ])("falls back to a generic message for %s", (_, error) => {
    expect(getReportErrorMessage(error)).toBe(fallbackMessage);
  });
});

describe("resolveStreetRoute", () => {
  it("sends both points to resolve_street_report_route", async () => {
    const preview = { route_signature: "sig", segments: [] };
    supabaseMock.rpc.mockResolvedValue({ data: preview, error: null });

    await expect(resolveStreetRoute(startPoint, endPoint)).resolves.toBe(preview);
    expect(supabaseMock.rpc).toHaveBeenCalledWith("resolve_street_report_route", {
      p_start_lat: -8.68,
      p_start_lng: 115.26,
      p_end_lat: -8.681,
      p_end_lng: 115.262,
    });
  });

  it("throws the Supabase error", async () => {
    const error = { code: "P1002", message: "no street" };
    supabaseMock.rpc.mockResolvedValue({ data: null, error });

    await expect(resolveStreetRoute(startPoint, endPoint)).rejects.toBe(error);
  });
});

describe("submitReport", () => {
  const payload = {
    startPoint,
    endPoint,
    category: "perbaikan",
    isCarForbidden: true,
    isMotorcycleForbidden: false,
    description: "  Jalan sedang diaspal  ",
    networkVersion: "v1",
    routeSignature: "sig",
  };

  beforeEach(() => {
    mockValidSession();
  });

  it("makes sure there is a session, then saves the report", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: "new-report-id", error: null });

    await expect(submitReport(payload)).resolves.toBe("new-report-id");
    expect(supabaseMock.auth.getSession).toHaveBeenCalled();
    expect(supabaseMock.rpc).toHaveBeenCalledWith("submit_street_report", {
      p_start_lat: -8.68,
      p_start_lng: 115.26,
      p_end_lat: -8.681,
      p_end_lng: 115.262,
      p_category: "perbaikan",
      p_is_car_forbidden: true,
      p_is_motorcycle_forbidden: false,
      p_description: "Jalan sedang diaspal",
      p_network_version: "v1",
      p_route_signature: "sig",
    });
  });

  it.each([
    ["an empty", ""],
    ["a whitespace-only", "   "],
    ["a null", null],
  ])("sends %s description as null", async (_, description) => {
    supabaseMock.rpc.mockResolvedValue({ data: "id", error: null });

    await submitReport({ ...payload, description });

    expect(supabaseMock.rpc).toHaveBeenCalledWith(
      "submit_street_report",
      expect.objectContaining({ p_description: null }),
    );
  });

  it("throws the Supabase error", async () => {
    const error = { code: "P1006", message: "route changed" };
    supabaseMock.rpc.mockResolvedValue({ data: null, error });

    await expect(submitReport(payload)).rejects.toBe(error);
  });
});

describe("getNearestStreetName", () => {
  it("returns the street name from get_nearest_street_name", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: "Jalan Danau Poso", error: null });

    await expect(getNearestStreetName(startPoint)).resolves.toBe("Jalan Danau Poso");
    expect(supabaseMock.rpc).toHaveBeenCalledWith("get_nearest_street_name", {
      p_lat: -8.68,
      p_lng: 115.26,
    });
  });

  it("throws the Supabase error", async () => {
    const error = { message: "boom" };
    supabaseMock.rpc.mockResolvedValue({ data: null, error });

    await expect(getNearestStreetName(startPoint)).rejects.toBe(error);
  });
});
