import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase", async () => (await import("@/test/supabaseMock")).supabaseModule);

import { supabaseMock } from "@/test/supabaseMock";
import { getHomeRoadSegments } from "./homeService";

const closedRow = {
  street_id: "street-1",
  street_name: "Jalan Danau Tamblingan",
  report_id: "report-1",
  segment_id: "segment-1",
  segment_order: 0,
  status: "closed" as const,
  category: "perbaikan",
  road_geojson: {
    type: "LineString" as const,
    coordinates: [
      [115.26, -8.68],
      [115.261, -8.681],
    ] as [number, number][],
  },
  marker_geojson: { type: "Point" as const, coordinates: [115.2605, -8.6805] as [number, number] },
  start_marker_geojson: { type: "Point" as const, coordinates: [115.26, -8.68] as [number, number] },
  end_marker_geojson: null,
};

describe("getHomeRoadSegments", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("asks for every category when the filter is 'Semua'", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: [], error: null });

    await getHomeRoadSegments();

    expect(supabaseMock.rpc).toHaveBeenCalledWith("get_home_road_segments", {
      p_category: null,
    });
  });

  it("sends the category in lower case, the way reports store it", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: [], error: null });

    await getHomeRoadSegments("Perbaikan");

    expect(supabaseMock.rpc).toHaveBeenCalledWith("get_home_road_segments", {
      p_category: "perbaikan",
    });
  });

  it("maps rows and flips GeoJSON [lng, lat] into Leaflet [lat, lng]", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: [closedRow], error: null });

    const [segment] = await getHomeRoadSegments();

    expect(segment).toEqual({
      streetId: "street-1",
      streetName: "Jalan Danau Tamblingan",
      reportId: "report-1",
      segmentId: "segment-1",
      segmentOrder: 0,
      status: "closed",
      category: "perbaikan",
      roadPath: [
        [-8.68, 115.26],
        [-8.681, 115.261],
      ],
      markerPosition: [-8.6805, 115.2605],
      startMarkerPosition: [-8.68, 115.26],
      endMarkerPosition: null,
      tooltipText: "Jalan Danau Tamblingan sedang ditutup",
    });
  });

  it("uses a fallback name and the reopened text for an open, unnamed road", async () => {
    supabaseMock.rpc.mockResolvedValue({
      data: [{ ...closedRow, street_name: null, status: "open" }],
      error: null,
    });

    const [segment] = await getHomeRoadSegments();

    expect(segment.streetName).toBeNull();
    expect(segment.tooltipText).toBe("Jalan tanpa nama sudah dibuka kembali");
  });

  it("returns an empty list when the RPC returns no data", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: null, error: null });

    await expect(getHomeRoadSegments()).resolves.toEqual([]);
  });

  it("throws the Supabase error", async () => {
    const error = { message: "boom", code: "XX000" };
    supabaseMock.rpc.mockResolvedValue({ data: null, error });

    await expect(getHomeRoadSegments()).rejects.toBe(error);
  });
});
