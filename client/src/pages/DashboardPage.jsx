import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bird,
  Info,
  Scale,
  Skull,
  Warehouse,
} from "lucide-react";

import { dashboardApi } from "../api/dashboardApi";
import { shedApi } from "../api/shedApi";
import { batchApi } from "../api/batchApi";
import { useApiQuery } from "../hooks/useApiQuery";
import KpiCard from "../components/ui/KpiCard";
import StatusBadge from "../components/ui/StatusBadge";
import DataTable from "../components/ui/DataTable";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import { SkeletonKpiGrid, SkeletonTable } from "../components/ui/Skeleton";
import MortalityTrendChart from "../components/charts/MortalityTrendChart";
import FeedWaterChart from "../components/charts/FeedWaterChart";
import GrowthCurveChart from "../components/charts/GrowthCurveChart";
import { formatDate, formatNumber, formatPercent } from "../utils/formatters";

export default function DashboardPage() {
  const [shedFilter, setShedFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");

  const shedsQuery = useApiQuery(() => shedApi.getAll(), []);
  const batchesQuery = useApiQuery(() => batchApi.getAll(), []);
  const dashboardQuery = useApiQuery(
    () =>
      dashboardApi.getSummary({
        ...(shedFilter !== "all" ? { shedId: shedFilter } : {}),
        ...(batchFilter !== "all" ? { batchId: batchFilter } : {}),
      }),
    [shedFilter, batchFilter]
  );

  const sheds = shedsQuery.data || [];
  const batches = batchesQuery.data || [];
  const dashboard = dashboardQuery.data;

  const batchOptions = useMemo(() => {
    if (shedFilter === "all") return batches;
    return batches.filter(
      (b) => (b.shedId?._id || b.shedId) === shedFilter
    );
  }, [batches, shedFilter]);

  const batchColumns = [
    {
      key: "batchCode",
      label: "Active Batch",
      render: (row) => (
        <div>
          <span className="font-semibold text-[#18221B]">{row.batchCode}</span>
          <span className="block text-xs text-[#6E7D72]">{row.breed}</span>
        </div>
      ),
    },
    {
      key: "shedCode",
      label: "Shed",
      render: (row) => row.shedCode,
    },
    {
      key: "ageInDays",
      label: "Age",
      align: "right",
      render: (row) => `Day ${row.ageInDays} / ${row.targetHarvestDays}d`,
    },
    {
      key: "currentBirdCount",
      label: "Live Birds",
      align: "right",
      render: (row) => formatNumber(row.currentBirdCount),
    },
    {
      key: "livabilityPercent",
      label: "Livability",
      align: "right",
      render: (row) => formatPercent(row.livabilityPercent),
    },
    {
      key: "latestWeightGrams",
      label: "Latest Weight",
      align: "right",
      render: (row) =>
        row.latestWeightGrams !== null
          ? `${formatNumber(row.latestWeightGrams)} g`
          : "—",
    },
    {
      key: "estimatedFcr",
      label: "Est. FCR",
      align: "right",
      render: (row) =>
        row.estimatedFcr !== null ? row.estimatedFcr.toFixed(2) : "—",
    },
  ];

  const kpis = dashboard?.kpis;
  const error = dashboardQuery.error || shedsQuery.error || batchesQuery.error;

  return (
    <div className="space-y-6">
      {/* Safe Demo Workspace Notice */}
      {dashboard?.isDemoDataPresent && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-4 py-3 text-xs text-[#115E59] sm:flex-row sm:items-center">
          <div className="flex items-start gap-2 sm:items-center">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E] sm:mt-0" />
            <span>
              <strong>Demonstration Data Loaded:</strong> Batches prefixed with{" "}
              <code className="rounded bg-white/80 px-1 py-0.5 font-semibold">
                DEMO-
              </code>{" "}
              are pre-seeded sample broiler records so you can explore charts
              and Flock Pulse alerts safely.
            </span>
          </div>
          <Link
            to="/flock-pulse"
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#0F766E] hover:underline"
          >
            Inspect Alerts <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Filter & Quick Actions Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-[#5C6B60]">
            Real-time operational overview across poultry sheds, active broiler
            flocks, and Flock Pulse alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={shedFilter}
            onChange={(e) => {
              setShedFilter(e.target.value);
              setBatchFilter("all");
            }}
            className="rounded-lg border border-[#E4E7E2] bg-white px-3 py-2 text-xs font-medium text-[#48564C] focus:border-[#14532D] focus:outline-none"
          >
            <option value="all">All Sheds</option>
            {sheds.map((s) => (
              <option key={s._id} value={s._id}>
                {s.shedCode}
              </option>
            ))}
          </select>

          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="rounded-lg border border-[#E4E7E2] bg-white px-3 py-2 text-xs font-medium text-[#48564C] focus:border-[#14532D] focus:outline-none"
          >
            <option value="all">All Batches</option>
            {batchOptions.map((b) => (
              <option key={b._id} value={b._id}>
                {b.batchCode} ({b.status})
              </option>
            ))}
          </select>

          <Link
            to="/daily-records"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F3F22]"
          >
            Log Daily Record
          </Link>
        </div>
      </div>

      {error && (
        <ErrorState
          message={error.message}
          onRetry={dashboardQuery.refetch}
        />
      )}

      {/* KPI Row */}
      {dashboardQuery.loading ? (
        <SkeletonKpiGrid count={4} />
      ) : kpis ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Live Birds"
            value={formatNumber(kpis.totalLiveBirds)}
            subtext={`${kpis.activeBatchesCount} active batch(es) across ${kpis.activeSheds} active shed(s)`}
            icon={Bird}
            tone="brand"
          />
          <KpiCard
            label="Cumulative Mortality"
            value={formatPercent(kpis.cumulativeMortalityPercent)}
            subtext={`${formatNumber(kpis.cumulativeMortalityCount)} birds across active batches`}
            icon={Skull}
            tone={kpis.cumulativeMortalityPercent > 3 ? "warning" : "neutral"}
          />
          <KpiCard
            label="Estimated FCR"
            value={kpis.estimatedFcr !== null ? kpis.estimatedFcr.toFixed(2) : "—"}
            subtext="Total feed kg / est. live biomass kg"
            icon={Scale}
          />
          <KpiCard
            label="Active Flock Pulse"
            value={formatNumber(kpis.activeAlertsCount)}
            subtext={`${kpis.criticalAlertsCount} critical operational alert(s)`}
            icon={Activity}
            tone={
              kpis.criticalAlertsCount > 0
                ? "critical"
                : kpis.activeAlertsCount > 0
                ? "warning"
                : "brand"
            }
          />
        </div>
      ) : null}

      {/* Empty Farm Guard */}
      {!dashboardQuery.loading && kpis && kpis.totalBatchesCount === 0 && (
        <EmptyState
          icon={Warehouse}
          title="No sheds or batches recorded yet"
          description="Set up your poultry sheds and place your first broiler batch to unlock live charts and Flock Pulse monitoring."
        />
      )}

      {/* Flock Pulse Spotlight */}
      {!dashboardQuery.loading && dashboard && (
        <section className="rounded-xl border border-[#E4E7E2] bg-white p-5">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#14532D]" />
              <h2 className="text-sm font-semibold text-[#18221B]">
                Flock Pulse Spotlight
              </h2>
            </div>
            <Link
              to="/flock-pulse"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] hover:underline"
            >
              Open Alert Feed &amp; Thresholds{" "}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {dashboard.recentAlerts.length === 0 ? (
            <p className="mt-3 text-xs text-[#5C6B60]">
              No active Flock Pulse operational alerts for the selected scope.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {dashboard.recentAlerts.map((alert) => (
                <div
                  key={alert._id}
                  className={`rounded-xl border p-4 ${
                    alert.severity === "critical"
                      ? "border-[#FECACA] bg-[#FEF2F2]/60"
                      : "border-[#FDE68A] bg-[#FFFBEB]/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle
                        className={`h-4 w-4 shrink-0 ${
                          alert.severity === "critical"
                            ? "text-[#DC2626]"
                            : "text-[#D97706]"
                        }`}
                      />
                      <span className="text-xs font-semibold text-[#18221B]">
                        {alert.title}
                      </span>
                    </div>
                    <StatusBadge tone={alert.severity}>
                      {alert.severity}
                    </StatusBadge>
                  </div>
                  <p className="mt-1.5 text-xs text-[#48564C]">
                    {alert.explanation}
                  </p>
                  <p className="mt-2 text-[11px] text-[#6E7D72] tabular-nums">
                    {alert.batchId?.shedId?.shedCode || "Shed"} •{" "}
                    {formatDate(alert.recordDate)} (Day {alert.ageInDays}) •{" "}
                    <strong>{alert.evidence?.observedText}</strong>
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Charts Grid */}
      {dashboardQuery.loading ? (
        <SkeletonTable rows={4} />
      ) : dashboard && kpis?.totalBatchesCount > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <MortalityTrendChart data={dashboard.dailyTrends} />
            <FeedWaterChart data={dashboard.dailyTrends} />
          </div>

          <GrowthCurveChart data={dashboard.growthCurve} />

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#18221B]">
                Active Batches Snapshot
              </h2>
              <Link
                to="/batches"
                className="text-xs font-semibold text-[#14532D] hover:underline"
              >
                Manage Sheds &amp; Batches
              </Link>
            </div>
            <DataTable
              columns={batchColumns}
              rows={dashboard.batchSummaries}
              emptyState={{
                icon: Bird,
                title: "No active batches in selected filter",
                description:
                  "Switch filters or place a new batch in Sheds & Batches.",
              }}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
