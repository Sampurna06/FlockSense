import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Bird,
  CheckCircle2,
  Edit3,
  Layers,
  Plus,
  Warehouse,
} from "lucide-react";

import { shedApi } from "../api/shedApi";
import { batchApi } from "../api/batchApi";
import { useApiQuery } from "../hooks/useApiQuery";
import KpiCard from "../components/ui/KpiCard";
import StatusBadge from "../components/ui/StatusBadge";
import DataTable from "../components/ui/DataTable";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import { SkeletonKpiGrid } from "../components/ui/Skeleton";
import ShedFormModal from "../components/batches/ShedFormModal";
import BatchFormModal from "../components/batches/BatchFormModal";
import { formatDate, formatNumber, formatPercent } from "../utils/formatters";

export default function ShedsAndBatchesPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [shedFilter, setShedFilter] = useState("all");

  const [shedModalOpen, setShedModalOpen] = useState(false);
  const [editingShed, setEditingShed] = useState(null);
  const [batchModalOpen, setBatchModalOpen] = useState(false);

  const shedsQuery = useApiQuery(() => shedApi.getAll(), []);
  const batchesQuery = useApiQuery(() => batchApi.getAll(), []);

  const sheds = shedsQuery.data || [];
  const batches = batchesQuery.data || [];

  const filteredBatches = useMemo(() => {
    return batches.filter((batch) => {
      const matchesStatus =
        statusFilter === "all" || batch.status === statusFilter;
      const batchShedId = batch.shedId?._id || batch.shedId;
      const matchesShed = shedFilter === "all" || batchShedId === shedFilter;
      return matchesStatus && matchesShed;
    });
  }, [batches, statusFilter, shedFilter]);

  const summary = useMemo(() => {
    const activeBatches = batches.filter((b) => b.status === "active");
    const totalLiveBirds = activeBatches.reduce(
      (sum, b) => sum + (b.currentBirdCount || 0),
      0
    );
    const totalCapacity = sheds.reduce((sum, s) => sum + (s.capacity || 0), 0);
    const occupancy =
      totalCapacity > 0 ? (totalLiveBirds / totalCapacity) * 100 : 0;

    return {
      totalSheds: sheds.length,
      activeBatchesCount: activeBatches.length,
      totalLiveBirds,
      occupancy,
    };
  }, [sheds, batches]);

  async function handleRefreshAll() {
    await Promise.all([shedsQuery.refetch(), batchesQuery.refetch()]);
  }

  async function handleMarkHarvested(batch) {
    try {
      await batchApi.update(batch._id, {
        status: "harvested",
        harvestDate: new Date().toISOString(),
      });
      toast.success(`${batch.batchCode} marked as harvested`);
      handleRefreshAll();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const batchColumns = [
    {
      key: "batchCode",
      label: "Batch",
      render: (row) => (
        <div>
          <span className="font-semibold text-[#18221B]">{row.batchCode}</span>
          <span className="block text-xs text-[#6E7D72]">{row.breed}</span>
        </div>
      ),
    },
    {
      key: "shed",
      label: "Shed",
      render: (row) => (
        <span className="text-sm font-medium text-[#48564C]">
          {row.shedId?.shedCode || "—"}
        </span>
      ),
    },
    {
      key: "placementDate",
      label: "Placed",
      render: (row) => formatDate(row.placementDate),
    },
    {
      key: "ageInDays",
      label: "Flock Age",
      align: "right",
      render: (row) => (
        <span>
          Day {row.ageInDays}{" "}
          <span className="text-xs text-[#6E7D72]">
            / {row.targetHarvestDays}d
          </span>
        </span>
      ),
    },
    {
      key: "currentBirdCount",
      label: "Live Birds",
      align: "right",
      render: (row) => (
        <div>
          <span className="font-semibold">
            {formatNumber(row.currentBirdCount)}
          </span>
          <span className="block text-xs text-[#6E7D72]">
            of {formatNumber(row.initialBirdCount)}
          </span>
        </div>
      ),
    },
    {
      key: "livabilityPercent",
      label: "Livability",
      align: "right",
      render: (row) => formatPercent(row.livabilityPercent),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge tone={row.status}>{row.status}</StatusBadge>,
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (row) =>
        row.status === "active" ? (
          <button
            type="button"
            onClick={() => handleMarkHarvested(row)}
            className="rounded-lg border border-[#CFD5CB] bg-white px-2.5 py-1 text-xs font-medium text-[#18221B] transition-colors hover:bg-[#F6F7F4]"
          >
            Mark Harvested
          </button>
        ) : (
          <span className="text-xs text-[#6E7D72]">
            Harvested {formatDate(row.harvestDate)}
          </span>
        ),
    },
  ];

  const hasError = shedsQuery.error || batchesQuery.error;
  const isLoading = shedsQuery.loading || batchesQuery.loading;

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-[#5C6B60]">
            Manage poultry houses, monitor shed capacity, and track active or
            harvested broiler flocks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setEditingShed(null);
              setShedModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CFD5CB] bg-white px-3.5 py-2 text-sm font-medium text-[#18221B] transition-colors hover:bg-[#F6F7F4]"
          >
            <Plus className="h-4 w-4" />
            Add Shed
          </button>
          <button
            type="button"
            onClick={() => setBatchModalOpen(true)}
            disabled={sheds.filter((s) => s.status === "active").length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0F3F22] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Place New Batch
          </button>
        </div>
      </div>

      {hasError && (
        <ErrorState
          message={(shedsQuery.error || batchesQuery.error).message}
          onRetry={handleRefreshAll}
        />
      )}

      {/* KPI Strip */}
      {isLoading ? (
        <SkeletonKpiGrid count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Total Sheds"
            value={formatNumber(summary.totalSheds)}
            subtext={`${sheds.filter((s) => s.status === "active").length} active sheds`}
            icon={Warehouse}
            tone="brand"
          />
          <KpiCard
            label="Active Batches"
            value={formatNumber(summary.activeBatchesCount)}
            subtext={`${batches.length} total recorded batches`}
            icon={Layers}
          />
          <KpiCard
            label="Live Birds"
            value={formatNumber(summary.totalLiveBirds)}
            subtext="Across all active sheds"
            icon={Bird}
            tone="brand"
          />
          <KpiCard
            label="Farm Occupancy"
            value={formatPercent(summary.occupancy, 1)}
            subtext="Active birds vs. total capacity"
            icon={CheckCircle2}
          />
        </div>
      )}

      {/* Sheds Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#18221B]">
            Poultry Sheds
          </h2>
          {shedFilter !== "all" && (
            <button
              type="button"
              onClick={() => setShedFilter("all")}
              className="text-xs font-medium text-[#14532D] hover:underline"
            >
              Clear shed filter
            </button>
          )}
        </div>

        {!shedsQuery.loading && sheds.length === 0 ? (
          <EmptyState
            icon={Warehouse}
            title="No poultry sheds configured yet"
            description="Create your first shed (for example, Shed A with 5,000 bird capacity) before placing a broiler batch."
            actionLabel="Add First Shed"
            onAction={() => {
              setEditingShed(null);
              setShedModalOpen(true);
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sheds.map((shed) => {
              const isSelected = shedFilter === shed._id;
              const pct = Math.min(100, shed.utilizationPercent || 0);
              return (
                <div
                  key={shed._id}
                  className={`rounded-xl border bg-white p-5 transition-colors ${
                    isSelected
                      ? "border-[#14532D] ring-1 ring-[#14532D]"
                      : "border-[#E4E7E2] hover:border-[#CFD5CB]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
                        {shed.shedCode}
                      </span>
                      <h3 className="mt-0.5 text-sm font-semibold text-[#18221B]">
                        {shed.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge tone={shed.status}>{shed.status}</StatusBadge>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingShed(shed);
                          setShedModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-[#6E7D72] hover:bg-[#F1F3EE] hover:text-[#18221B]"
                        title="Edit shed"
                        aria-label={`Edit ${shed.shedCode}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-[#5C6B60] tabular-nums">
                      <span>
                        {formatNumber(shed.currentActiveBirds)} /{" "}
                        {formatNumber(shed.capacity)} birds
                      </span>
                      <span className="font-semibold text-[#18221B]">
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#EEF0EC]">
                      <div
                        className="h-full rounded-full bg-[#14532D] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#EEF0EC] pt-3 text-xs">
                    <span className="text-[#5C6B60] tabular-nums">
                      {shed.activeBatchCount} active batch
                      {shed.activeBatchCount === 1 ? "" : "es"}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setShedFilter(isSelected ? "all" : shed._id)
                      }
                      className="font-medium text-[#14532D] hover:underline"
                    >
                      {isSelected ? "Showing All" : "Filter Batches"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Batches Table */}
      <section className="space-y-3">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-base font-semibold text-[#18221B]">
            Broiler Batches
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {["all", "active", "harvested"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === tab
                    ? "bg-[#14532D] text-white"
                    : "border border-[#E4E7E2] bg-white text-[#48564C] hover:bg-[#F6F7F4]"
                }`}
              >
                {tab}
              </button>
            ))}

            <select
              value={shedFilter}
              onChange={(e) => setShedFilter(e.target.value)}
              className="rounded-lg border border-[#E4E7E2] bg-white px-3 py-1.5 text-xs font-medium text-[#48564C] focus:border-[#14532D] focus:outline-none"
            >
              <option value="all">All Sheds</option>
              {sheds.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.shedCode} — {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DataTable
          columns={batchColumns}
          rows={filteredBatches}
          loading={batchesQuery.loading}
          emptyState={{
            icon: Layers,
            title: "No broiler batches match this filter",
            description:
              sheds.length === 0
                ? "Add a shed first, then place your first broiler batch."
                : "Place a new broiler batch in an active shed to begin tracking daily farm records.",
            actionLabel:
              sheds.filter((s) => s.status === "active").length > 0
                ? "Place New Batch"
                : undefined,
            onAction:
              sheds.filter((s) => s.status === "active").length > 0
                ? () => setBatchModalOpen(true)
                : undefined,
          }}
        />
      </section>

      <ShedFormModal
        isOpen={shedModalOpen}
        onClose={() => setShedModalOpen(false)}
        onSaved={handleRefreshAll}
        initialShed={editingShed}
      />

      <BatchFormModal
        isOpen={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        onSaved={handleRefreshAll}
        sheds={sheds}
      />
    </div>
  );
}
