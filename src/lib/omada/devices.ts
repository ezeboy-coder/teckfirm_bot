function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readPositiveInt(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

export function extractDeviceRows(payload: unknown): { rows: Record<string, unknown>[]; hasMore: boolean } {
  const nested = Array.isArray(payload)
    ? payload
    : isRecord(payload)
      ? (payload.data ?? payload.list ?? payload.devices)
      : [];
  const raw = Array.isArray(nested) ? nested : [];
  const rows = raw.filter(isRecord);

  if (!isRecord(payload)) {
    return { rows, hasMore: rows.length >= 50 };
  }

  const currentPage = readPositiveInt(payload.currentPage) ?? 1;
  const totalPage = readPositiveInt(payload.totalPage);
  if (totalPage != null) {
    return { rows, hasMore: currentPage < totalPage };
  }

  const pageSize = readPositiveInt(payload.currentPageSize) ?? 50;
  return { rows, hasMore: rows.length >= pageSize };
}

export function isOmadaAccessPoint(row: Record<string, unknown>): boolean {
  const type = typeof row.type === "string" ? row.type.trim().toLowerCase() : "";
  return type === "ap" || type === "eap";
}

/** Omada Web API v2: statusCategory 1 is connected (status 14 when category is absent). */
export function isOmadaDeviceConnected(row: Record<string, unknown>): boolean {
  if (typeof row.statusCategory === "number") {
    return row.statusCategory === 1;
  }
  return row.status === 14;
}

export function countAccessPoints(rows: Record<string, unknown>[]): {
  total: number;
  connected: number;
} {
  const aps = rows.filter(isOmadaAccessPoint);
  return {
    total: aps.length,
    connected: aps.filter(isOmadaDeviceConnected).length,
  };
}
