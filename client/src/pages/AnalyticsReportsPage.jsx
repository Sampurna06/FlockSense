import { useState } from "react";
import {
  BarChart3,
  Download,
  IndianRupee,
  Layers,
  Scale,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { reportApi } from "../api/reportApi";
import { shedApi } from "../api/shedApi";
import { useApiQuery } from "../hooks/useApiQuery";
import KpiCard from "../components/ui/KpiCard";
import StatusBadge from "../components/ui/StatusBadge";
import DataTable from "../components/ui/DataTable";
import ErrorState from "../components/ui/ErrorState";
import ChartCard from "../components/charts/ChartCard";
import { SkeletonKpiGrid } from "../components/ui/Skeleton";
import { formatINR } from "../utils/formatINR";
import { formatNumber, formatPercent } from "../utils/formatters";

export default function AnalyticsReportsPage() {
  const [shedFilter, setShedFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const shedsQuery = useApiQuery(() => shedApi.getAll(), []);
  const reportQuery = useApiQuery(
    () =>
      reportApi.getBatchReport({
        ...(shedFilter !== "all" ? { shedId: shedFilter } : {}),
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      }),
    [shedFilter, statusFilter]
  );

  const sheds = shedsQuery.data || [];
  const rows = reportQuery.data?.rows || [];
  const totals = reportQuery.data?.totals || {
    batchCount: 0,
    totalDirectExpensesInr: 0,
    overheadExpensesInr: 0,
    totalFarmSpendInr: 0,
  };

  const exportUrl = reportApi.getExportUrl({
    ...(shedFilter !== "all" ? { shedId: shedFilter } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
  });

  const columns = [
    {
      key: "batchCode",
      label: "Batch",
      render: (row) => (
        <div>
          <span className="font-semibold text-[#18221B]">{row.batchCode}</span>
          <span className="block text-xs text-[#6E7D72]">
            {row.shedCode} • {row.breed}
          </span>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge tone={row.status}>{row.status}</StatusBadge>,
    },
    {
      key: "ageInDays",
      label: "Age",
      align: "right",
      render: (row) => `Day ${row.ageInDays}`,
    },
    {
      key: "livabilityPercent",
      label: "Livability",
      align: "right",
      render: (row) => formatPercent(row.livabilityPercent),
    },
    {
      key: "totalFeedKg",
      label: "Total Feed",
      align: "right",
      render: (row) => `${formatNumber(row.totalFeedKg, 1)} kg`,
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
    {
      key: "directExpensesInr",
      label: "Direct Cost (INR)",
      align: "right",
      render: (row) => formatINR(row.directExpensesInr),
    },
    {
      key: "costPerLiveBirdInr",
      label: "Cost / Bird",
      align: "right",
      render: (row) =>
        row.costPerLiveBirdInr !== null
          ? formatINR(row.costPerLiveBirdInr)
          : "—",
    },
  ];

  const chartData = rows.map((r) => ({
    batchCode: r.batchCode,
    livabilityPercent: r.livabilityPercent,
    directExpensesInr: r.directExpensesInr,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <p className="text-sm text-[#5C6B60]">
          Compare broiler batch livability, feed conversion efficiency (FCR),
          and direct INR costs, or export a clean CSV report.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={shedFilter}
            onChange={(e) => setShedFilter(e.target.value)}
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
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#E4E7E2] bg-white px-3 py-2 text-xs font-medium text-[#48564C] focus:border-[#14532D] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="harvested">Harvested</option>
          </select>

          <a
            href={exportUrl}
            download="flocksense-batch-report.csv"
            className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F3F22]"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </a>
        </div>
      </div>

      {reportQuery.error && (
        <ErrorState
          message={reportQuery.error.message}
          onRetry={reportQuery.refetch}
        />
      )}

      {reportQuery.loading ? (
        <SkeletonKpiGrid count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Batches Analyzed"
            value={formatNumber(totals.batchCount)}
            subtext="Matching current filters"
            icon={Layers}
            tone="brand"
          />
          <KpiCard
            label="Batch-Direct Spend"
            value={formatINR(totals.totalDirectExpensesInr)}
            subtext="Chicks, feed & supplements"
            icon={IndianRupee}
          />
          <KpiCard
            label="Farm Overhead"
            value={formatINR(totals.overheadExpensesInr)}
            subtext="Unassigned utilities & labor"
            icon={Scale}
          />
          <KpiCard
            label="Total Farm Spend"
            value={formatINR(totals.totalFarmSpendInr)}
            subtext="Direct + farm overhead"
            icon={BarChart3}
            tone="brand"
          />
        </div>
      )}

      {chartData.length > 0 && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ChartCard
            title="Batch Livability Comparison (%)"
            subtitle="Percentage of initial placed birds surviving"
          >
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF0EC" />
                  <XAxis
                    dataKey="batchCode"
                    tick={{ fontSize: 11, fill: "#6E7D72" }}
                  />
                  <YAxis domain={[80, 100]} tick={{ fontSize: 11, fill: "#6E7D72" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18221B",
                      border: "none",
                      borderRadius: "10px",
                      color: "#FFFFFF",
                      fontSize: "12px",
                    }}
                    formatter={(val) => [`${val}%`, "Livability"]}
                  />
                  <Bar
                    dataKey="livabilityPercent"
                    fill="#15803D"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard
            title="Direct Cost per Batch (INR)"
            subtitle="Allocated expenses across active and harvested batches"
          >
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: 8, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF0EC" />
                  <XAxis
                    dataKey="batchCode"
                    tick={{ fontSize: 11, fill: "#6E7D72" }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#6E7D72" }}
                    tickFormatter={(val) =>
                      val >= 100000
                        ? `₹${(val / 100000).toFixed(1)}L`
                        : `₹${(val / 1000).toFixed(0)}k`
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18221B",
                      border: "none",
                      borderRadius: "10px",
                      color: "#FFFFFF",
                      fontSize: "12px",
                    }}
                    formatter={(val) => [formatINR(val), "Direct Cost"]}
                  />
                  <Bar
                    dataKey="directExpensesInr"
                    fill="#0F766E"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      )}

      <DataTable
        columns={columns}
        rows={rows}
        loading={reportQuery.loading}
        emptyState={{
          icon: BarChart3,
          title: "No batches available for reporting",
          description:
            "Place a broiler batch and log daily records to generate batch comparisons and CSV exports.",
        }}
      />
    </div>
  );
}
