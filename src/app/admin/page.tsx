import { prisma } from "@/lib/db/prisma";
import { locationService } from "@/services/location.service";
import { getAdminAccessPointCounts } from "@/services/omada-ap.service";
import { planService } from "@/services/plan.service";
import { getSupportPhone } from "@/services/site-setting.service";
import { nigeriaDayRange, nigeriaMonthRange, nigeriaYesterdayRange } from "@/lib/time/nigeria";
import { formatNgnFromKobo } from "@/lib/utils/money";
import { AddLocationForm } from "@/components/admin/add-location-form";
import { AddPriceForm } from "@/components/admin/add-price-form";
import { AdminLocationList } from "@/components/admin/admin-location-list";
import { AdminPriceList } from "@/components/admin/admin-price-list";
import { SupportPhoneForm } from "@/components/admin/support-phone-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function successfulPaymentDayWhere(start: Date, next: Date) {
  return {
    status: "SUCCESS" as const,
    OR: [
      { paidAt: { gte: start, lt: next } },
      { paidAt: null, createdAt: { gte: start, lt: next } },
    ],
  };
}

export default async function AdminHomePage() {
  const { start: todayStart, next: todayNext } = nigeriaDayRange();
  const { start: yesterdayStart, next: yesterdayNext } = nigeriaYesterdayRange();
  const { start: monthStart, next: monthNext } = nigeriaMonthRange();
  const [
    vouchersBought,
    revenue,
    revenueToday,
    revenueYesterday,
    revenueMonth,
    locations,
    plans,
    supportPhone,
    accessPoints,
  ] = await Promise.all([
      prisma.voucher.count(),
      prisma.payment.aggregate({
        _sum: { amountKobo: true },
        where: { status: "SUCCESS" },
      }),
      prisma.payment.aggregate({
        _sum: { amountKobo: true },
        where: successfulPaymentDayWhere(todayStart, todayNext),
      }),
      prisma.payment.aggregate({
        _sum: { amountKobo: true },
        where: successfulPaymentDayWhere(yesterdayStart, yesterdayNext),
      }),
      prisma.payment.aggregate({
        _sum: { amountKobo: true },
        where: successfulPaymentDayWhere(monthStart, monthNext),
      }),
      locationService.listAdminDashboard(),
      planService.listAdmin(),
      getSupportPhone(),
      getAdminAccessPointCounts(),
    ]);

  const totalPriceKobo = revenue._sum.amountKobo ?? 0;
  const todayPriceKobo = revenueToday._sum.amountKobo ?? 0;
  const yesterdayPriceKobo = revenueYesterday._sum.amountKobo ?? 0;
  const monthPriceKobo = revenueMonth._sum.amountKobo ?? 0;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Admin</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add communities and lodges here. Each location is one Omada controller.
          Plans you set apply to every location. Vouchers stay on the controller
          you attach to that location.
        </p>
      </div>

      <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader>
            <CardTitle>Vouchers bought</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold tabular-nums">{vouchersBought}</CardContent>
        </Card>
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader>
            <CardTitle>Daily made</CardTitle>
          </CardHeader>
          <CardContent className="grid min-w-0 grid-cols-2 gap-4">
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Made today</p>
              <p className="text-3xl font-semibold tabular-nums tracking-tight">
                {formatNgnFromKobo(todayPriceKobo)}
              </p>
            </div>
            <div className="min-w-0 border-l pl-4">
              <p className="text-sm text-muted-foreground">Made yesterday</p>
              <p className="text-3xl font-semibold tabular-nums tracking-tight">
                {formatNgnFromKobo(yesterdayPriceKobo)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Made this month</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold tabular-nums">
            {formatNgnFromKobo(monthPriceKobo)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Total made</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold tabular-nums">
            {formatNgnFromKobo(totalPriceKobo)}
          </CardContent>
        </Card>
        <Card className="min-w-0 sm:col-span-2 lg:col-span-2">
          <CardHeader>
            <CardTitle>Access points</CardTitle>
          </CardHeader>
          <CardContent className="grid min-w-0 grid-cols-2 gap-4">
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Total APs</p>
              <p className="text-3xl font-semibold tabular-nums tracking-tight">
                {accessPoints.available ? accessPoints.total : "—"}
              </p>
            </div>
            <div className="min-w-0 border-l pl-4">
              <p className="text-sm text-muted-foreground">Currently connected</p>
              <p className="text-3xl font-semibold tabular-nums tracking-tight">
                {accessPoints.available ? accessPoints.connected : "—"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="catalog" className="gap-4">
        <TabsList>
          <TabsTrigger value="catalog">Locations & plans</TabsTrigger>
          <TabsTrigger value="support">Support</TabsTrigger>
        </TabsList>
        <TabsContent value="catalog">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Add location</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <AddLocationForm />
                <div>
                  <p className="mb-2 text-sm font-medium">Live locations</p>
                  <AdminLocationList locations={locations} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Add plan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <AddPriceForm />
                <div>
                  <p className="mb-2 text-sm font-medium">Live plans</p>
                  <AdminPriceList plans={plans} />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="support">
          <Card className="max-w-lg">
            <CardHeader>
              <CardTitle>Support phone</CardTitle>
            </CardHeader>
            <CardContent>
              <SupportPhoneForm currentPhone={supportPhone ?? ""} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
