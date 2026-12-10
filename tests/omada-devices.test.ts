import { describe, expect, it } from "vitest";
import { countAccessPoints, extractDeviceRows, isOmadaDeviceConnected } from "@/lib/omada/devices";

describe("Omada access point inventory", () => {
  it("reads a raw device array from GET /sites/{siteId}/devices", () => {
    const { rows, hasMore } = extractDeviceRows([
      { type: "ap", status: 14, statusCategory: 1 },
      { type: "ap", status: 0, statusCategory: 0 },
    ]);
    expect(rows).toHaveLength(2);
    expect(hasMore).toBe(false);
  });

  it("counts adopted APs and currently connected APs", () => {
    expect(
      countAccessPoints([
        { type: "ap", status: 14, statusCategory: 1 },
        { type: "ap", status: 0, statusCategory: 0 },
        { type: "gateway", status: 14, statusCategory: 1 },
      ]),
    ).toEqual({ total: 2, connected: 1 });
  });

  it("treats statusCategory 1 as connected", () => {
    expect(isOmadaDeviceConnected({ statusCategory: 1, status: 14 })).toBe(true);
    expect(isOmadaDeviceConnected({ statusCategory: 0, status: 0 })).toBe(false);
  });
});
