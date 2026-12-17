import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  ClipboardList,
  Droplets,
  Edit3,
  Plus,
  Scale,
  Skull,
  Trash2,
  Wheat,
} from "lucide-react";

import { dailyRecordApi } from "../api/dailyRecordApi";
import { batchApi } from "../api/batchApi";
import { shedApi } from "../api/shedApi";
import { useApiQuery } from "../hooks/useApiQuery";
import KpiCard from "../components/ui/KpiCard";
import DataTable from "../components/ui/DataTable";
import ErrorState from "../components/ui/ErrorState";
import Modal from "../components/ui/Modal";
import { SkeletonKpiGrid } from "../components/ui/Skeleton";
import DailyRecordFormModal from "../components/records/DailyRecordFormModal";
import { formatDate, formatNumber } from "../utils/formatters";

export default function DailyRecordsPage() {
  const [shedFilter, setShedFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const shedsQuery = useApiQuery(() => shedApi.getAll(), []);
  const batchesQuery = useApiQuery(() => batchApi.getAll(), []);
  const recordsQuery = useApiQuery(
    () =>
      dailyRecordApi.getAll({
        ...(batchFilter !== "all" ? { batchId: batchFilter } : {}),
        ...(batchFilter === "all" && shedFilter !== "all"
          ? { shedId: shedFilter }
          : {}),
      }),
    [shedFilter, batchFilter]
  );

  const sheds = shedsQuery.data || [];
  const batches = batchesQuery.data || [];
  const records = recordsQuery.data || [];
  const activeBatches = batches.filter((b) => b.status === "active");

  const filteredBatchOptions = useMemo(() => {
    if (shedFilter === "all") return batches;
    return batches.filter(
      (b) => (b.shedId?._id || b.shedId) === shedFilter
    );
  }, [batches, shedFilter]);

  const summary = useMemo(() => {
    const totalMortality = records.reduce(
      (sum, r) => sum + (r.mortalityCount || 0),
      0
    );
    const totalFeed = records.reduce(
      (sum, r) => sum + (r.feedConsumedKg || 0),
      0
    );
    const totalWater = records.reduce(
      (sum, r) => sum + (r.waterConsumedLiters || 0),
      0
    );
    const avgRatio =
      totalFeed > 0 ? (totalWater / totalFeed).toFixed(2) : "—";
    const latestWeight = records[0]?.avgWeightGrams ?? null;

    return {
      totalMortality,
      totalFeed,
      avgRatio,
      latestWeight,
    };
  }, [records]);

  async function handleRefreshAll() {
    await Promise.all([
      shedsQuery.refetch(),
      batchesQuery.refetch(),
      recordsQuery.refetch(),
    ]);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dailyRecordApi.remove(deleteTarget._id);
      toast.success("Daily record deleted and live bird count reconciled");
      window.dispatchEvent(new Event("flocksense:alerts-updated"));
      setDeleteTarget(null);
      handleRefreshAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: "date",
      label: "Date",
      render: (row) => (
        <div>
          <span className="font-medium text-[#18221B]">
            {formatDate(row.date)}
          </span>
          <span className="block text-xs text-[#6E7D72]">
            Day {row.ageInDays}
          </span>
        </div>
      ),
    },
    {
      key: "batch",
      label: "Batch & Shed",
      render: (row) => (
        <div>
          <span className="font-semibold text-[#18221B]">
            {row.batchId?.batchCode || "—"}
          </span>
          <span className="block text-xs text-[#6E7D72]">
            {row.batchId?.shedId?.shedCode || "—"}
          </span>
        </div>
      ),
    },
    {
      key: "mortalityCount",
      label: "Mortality",
      align: "right",
      render: (row) => (
        <span
          className={
            row.mortalityCount > 0
              ? "font-semibold text-[#DC2626]"
              : "text-[#48564C]"
          }
        >
          {formatNumber(row.mortalityCount)}
        </span>
      ),
    },
    {
      key: "feedConsumedKg",
      label: "Feed (kg)",
      align: "right",
      render: (row) => `${formatNumber(row.feedConsumedKg, 1)} kg`,
    },
    {
      key: "waterConsumedLiters",
      label: "Water (L)",
      align: "right",
      render: (row) => `${formatNumber(row.waterConsumedLiters, 1)} L`,
    },
    {
      key: "waterToFeedRatio",
      label: "Water / Feed",
      align: "right",
      render: (row) =>
        row.waterToFeedRatio !== null ? `${row.waterToFeedRatio} L/kg` : "—",
    },
    {
      key: "avgWeightGrams",
      label: "Avg Weight",
      align: "right",
      render: (row) => (
        <span className="font-medium">{formatNumber(row.avgWeightGrams)} g</span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (row) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setEditingRecord(row);
              setFormModalOpen(true);
            }}
            className="rounded-lg p-1.5 text-[#5C6B60] hover:bg-[#F1F3EE] hover:text-[#18221B]"
            title="Edit record"
            aria-label="Edit record"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            className="rounded-lg p-1.5 text-[#5C6B60] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
            title="Delete record"
            aria-label="Delete record"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const error = recordsQuery.error || batchesQuery.error || shedsQuery.error;
  const isLoading = recordsQuery.loading || batchesQuery.loading;

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <p className="text-sm text-[#5C6B60]">
          Record daily mortality, feed, water intake, and sampled average bird
          weight. Logging automatically syncs live batch bird counts.
        </p>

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
                {s.shedCode} — {s.name}
              </option>
            ))}
          </select>

          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="rounded-lg border border-[#E4E7E2] bg-white px-3 py-2 text-xs font-medium text-[#48564C] focus:border-[#14532D] focus:outline-none"
          >
            <option value="all">All Batches</option>
            {filteredBatchOptions.map((b) => (
              <option key={b._id} value={b._id}>
                {b.batchCode} ({b.status})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setEditingRecord(null);
              setFormModalOpen(true);
            }}
            disabled={activeBatches.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0F3F22] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Log Daily Record
          </button>
        </div>
      </div>

      {error && <ErrorState message={error.message} onRetry={handleRefreshAll} />}

      {/* KPI Strip */}
      {isLoading ? (
        <SkeletonKpiGrid count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Logged Mortality"
            value={formatNumber(summary.totalMortality)}
            subtext={`Across ${records.length} recorded days`}
            icon={Skull}
            tone={summary.totalMortality > 0 ? "warning" : "neutral"}
          />
          <KpiCard
            label="Total Feed Logged"
            value={`${formatNumber(summary.totalFeed, 1)} kg`}
            subtext="Filtered log period"
            icon={Wheat}
            tone="brand"
          />
          <KpiCard
            label="Avg Water / Feed"
            value={
              summary.avgRatio !== "—" ? `${summary.avgRatio} L/kg` : "—"
            }
            subtext="Operational hydration balance"
            icon={Droplets}
          />
          <KpiCard
            label="Latest Avg Weight"
            value={
              summary.latestWeight !== null
                ? `${formatNumber(summary.latestWeight)} g`
                : "—"
            }
            subtext="Most recent weigh-in"
            icon={Scale}
          />
        </div>
      )}

      {/* Records Table */}
      <DataTable
        columns={columns}
        rows={records}
        loading={recordsQuery.loading}
        emptyState={{
          icon: ClipboardList,
          title: "No daily farm records logged yet",
          description:
            activeBatches.length === 0
              ? "Place an active broiler batch in Sheds & Batches before logging daily farm metrics."
              : "Log today's mortality, feed, water, and bird weight to track flock performance.",
          actionLabel:
            activeBatches.length > 0 ? "Log First Daily Record" : undefined,
          onAction:
            activeBatches.length > 0
              ? () => {
                  setEditingRecord(null);
                  setFormModalOpen(true);
                }
              : undefined,
        }}
      />

      {/* Create / Edit Modal */}
      <DailyRecordFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        onSaved={handleRefreshAll}
        batches={batches}
        initialRecord={editingRecord}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Daily Record?"
        subtitle="This will restore the entry's mortality count back to the batch's live bird count."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#48564C]">
            Are you sure you want to delete the log for{" "}
            <span className="font-semibold text-[#18221B]">
              {deleteTarget?.batchId?.batchCode}
            </span>{" "}
            on{" "}
            <span className="font-semibold text-[#18221B]">
              {formatDate(deleteTarget?.date)}
            </span>
            ?
          </p>
          <div className="flex items-center justify-end gap-3 border-t border-[#E4E7E2] pt-4">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-lg border border-[#CFD5CB] bg-white px-4 py-2 text-sm font-medium text-[#48564C] hover:bg-[#F6F7F4]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {deleting ? "Deleting..." : "Delete Record"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
