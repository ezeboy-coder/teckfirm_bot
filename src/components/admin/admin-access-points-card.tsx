import type { ReactNode } from "react";
import { getAdminAccessPointCounts } from "@/services/omada-ap.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function AccessPointsLayout({
  total,
  connected,
}: {
  total: ReactNode;
  connected: ReactNode;
}) {
  return (
    <Card className="min-w-0 sm:col-span-2 lg:col-span-2">
      <CardHeader>
        <CardTitle>Access points</CardTitle>
      </CardHeader>
      <CardContent className="grid min-w-0 grid-cols-2 gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Total APs</p>
          <p className="text-3xl font-semibold tabular-nums tracking-tight">{total}</p>
        </div>
        <div className="min-w-0 border-l pl-4">
          <p className="text-sm text-muted-foreground">Currently connected</p>
          <p className="text-3xl font-semibold tabular-nums tracking-tight">{connected}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminAccessPointsFallback() {
  return (
    <AccessPointsLayout
      total={<Skeleton className="mt-1 h-9 w-16" />}
      connected={<Skeleton className="mt-1 h-9 w-16" />}
    />
  );
}

export async function AdminAccessPointsCard() {
  const accessPoints = await getAdminAccessPointCounts();
  return (
    <AccessPointsLayout
      total={accessPoints.available ? accessPoints.total : "—"}
      connected={accessPoints.available ? accessPoints.connected : "—"}
    />
  );
}
