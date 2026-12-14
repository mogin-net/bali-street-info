import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase", async () => (await import("@/test/supabaseMock")).supabaseModule);

import { mockValidSession, supabaseMock } from "@/test/supabaseMock";
import { getReportDetail, submitReportConfirmation } from "./detailInfoService";

describe("getReportDetail", () => {
  it("calls get_report_detail and maps the first row", async () => {
    supabaseMock.rpc.mockResolvedValue({
      data: [
        {
          report_id: "report-1",
          street_name: "Jalan Hang Tuah",
          category: "upacara",
          report_status: "closed",
          description: "Upacara adat",
          dt_created: "2026-12-01T08:00:00Z",
          is_car_forbidden: true,
          is_motorcycle_forbidden: false,
          // PostgreSQL BIGINT counts can arrive as strings.
          closed_count: "3",
          open_count: 1,
        },
      ],
      error: null,
    });

    const detail = await getReportDetail("report-1");

    expect(supabaseMock.rpc).toHaveBeenCalledWith("get_report_detail", {
      p_report_uuid: "report-1",
    });
    expect(detail).toEqual({
      reportId: "report-1",
      streetName: "Jalan Hang Tuah",
      category: "upacara",
      status: "closed",
      description: "Upacara adat",
      dtCreated: "2026-12-01T08:00:00Z",
      isCarForbidden: true,
      isMotorcycleForbidden: false,
      closedCount: 3,
      openCount: 1,
    });
  });

  it("returns null when the report does not exist", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: [], error: null });

    await expect(getReportDetail("missing")).resolves.toBeNull();
  });

  it("throws the Supabase error", async () => {
    const error = { code: "22P02", message: "invalid input syntax for type uuid" };
    supabaseMock.rpc.mockResolvedValue({ data: null, error });

    await expect(getReportDetail("not-a-uuid")).rejects.toBe(error);
  });
});

describe("submitReportConfirmation", () => {
  beforeEach(() => {
    mockValidSession();
  });

  it("makes sure there is a session, then sends the vote", async () => {
    supabaseMock.rpc.mockResolvedValue({
      data: [
        {
          report_status: "open",
          closed_count: "1",
          open_count: "2",
          confirmation_recorded: true,
        },
      ],
      error: null,
    });

    const result = await submitReportConfirmation("report-1", false);

    expect(supabaseMock.auth.getSession).toHaveBeenCalled();
    expect(supabaseMock.rpc).toHaveBeenCalledWith("submit_report_confirmation", {
      p_report_uuid: "report-1",
      p_is_still_closed: false,
    });
    expect(result).toEqual({
      reportStatus: "open",
      closedCount: 1,
      openCount: 2,
      confirmationRecorded: true,
    });
  });

  it("does not call the RPC when no session can be created", async () => {
    const error = new Error("anonymous sign-ins are disabled");
    supabaseMock.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    supabaseMock.auth.signInAnonymously.mockResolvedValue({ error });

    await expect(submitReportConfirmation("report-1", true)).rejects.toBe(error);
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
  });

  it("throws when the RPC returns no row", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: [], error: null });

    await expect(submitReportConfirmation("report-1", true)).rejects.toThrow(
      "Konfirmasi tidak menghasilkan status terbaru.",
    );
  });

  it("throws the Supabase error, e.g. a duplicate vote", async () => {
    const error = { code: "P2004", message: "already confirmed" };
    supabaseMock.rpc.mockResolvedValue({ data: null, error });

    await expect(submitReportConfirmation("report-1", true)).rejects.toBe(error);
  });
});
