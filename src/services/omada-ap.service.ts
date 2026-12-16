import { logger } from "@/lib/logger";
import { isOmadaCloudConfigured } from "@/lib/omada/config";
import { locationOmadaController, withOmadaController } from "@/lib/omada/context";
import { countAccessPoints, extractDeviceRows } from "@/lib/omada/devices";
import { OmadaError } from "@/lib/omada/errors";
import { listSiteDevices } from "@/lib/omada/operations";
import { getSites } from "@/lib/omada/sites";
import { listLocationOmadaControllers } from "@/repositories/location.repository";

const DEVICE_PAGE_SIZE = 50;
const MAX_DEVICE_PAGES = 10;
const CACHE_TTL_MS = 45_000;

export type AdminAccessPointCounts = {
  total: number;
  connected: number;
  available: boolean;
};

const empty: AdminAccessPointCounts = { total: 0, connected: 0, available: false };

let cached: { at: number; value: AdminAccessPointCounts } | null = null;

async function listAllSiteDevices(siteId: string): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  for (let page = 1; page <= MAX_DEVICE_PAGES; page += 1) {
    const payload = await listSiteDevices(siteId, page, DEVICE_PAGE_SIZE);
    const extracted = extractDeviceRows(payload);
    rows.push(...extracted.rows);
    if (!extracted.hasMore) break;
  }
  return rows;
}

async function resolveSiteIds(storedSiteId: string | null): Promise<string[]> {
  const stored = storedSiteId?.trim();
  if (stored) {
    return [stored];
  }
  const sites = await getSites();
  return [...new Set(sites.map((site) => site.id).filter(Boolean))];
}

async function loadAccessPointCounts(): Promise<AdminAccessPointCounts> {
  if (!isOmadaCloudConfigured()) {
    return empty;
  }

  const locations = await listLocationOmadaControllers();
  const controllers = new Map<string, { omadaDeviceId: string; omadaId: string; omadaSiteId: string | null }>();
  for (const location of locations) {
    const omadaDeviceId = location.omadaDeviceId?.trim() ?? "";
    const omadaId = location.omadaId?.trim() ?? "";
    if (!omadaDeviceId || !omadaId) continue;
    const existing = controllers.get(`${omadaDeviceId}:${omadaId}`);
    controllers.set(`${omadaDeviceId}:${omadaId}`, {
      omadaDeviceId,
      omadaId,
      omadaSiteId: existing?.omadaSiteId ?? location.omadaSiteId,
    });
  }

  if (controllers.size === 0) {
    return empty;
  }

  let total = 0;
  let connected = 0;
  let available = false;

  for (const controller of controllers.values()) {
    try {
      const counts = await withOmadaController(locationOmadaController(controller), async () => {
        const siteIds = await resolveSiteIds(controller.omadaSiteId);
        if (siteIds.length === 0) {
          return { total: 0, connected: 0 };
        }

        const rows: Record<string, unknown>[] = [];
        for (const siteId of siteIds) {
          rows.push(...(await listAllSiteDevices(siteId)));
        }
        return countAccessPoints(rows);
      });
      total += counts.total;
      connected += counts.connected;
      available = true;
    } catch (error) {
      logger.warn("Could not load access points from a controller", {
        code: error instanceof OmadaError ? error.code : "unknown",
        omadaErrorCode: error instanceof OmadaError ? error.omadaErrorCode : undefined,
      });
    }
  }

  return { total, connected, available };
}

export async function getAdminAccessPointCounts(): Promise<AdminAccessPointCounts> {
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.value;
  }

  const value = await loadAccessPointCounts();
  if (value.available) {
    cached = { at: Date.now(), value };
  }
  return value;
}
