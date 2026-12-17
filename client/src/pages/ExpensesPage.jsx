import { useState } from "react";
import toast from "react-hot-toast";
import {
  Building2,
  Edit3,
  IndianRupee,
  Layers,
  Plus,
  Receipt,
  Trash2,
} from "lucide-react";

import { expenseApi } from "../api/expenseApi";
import { batchApi } from "../api/batchApi";
import { useApiQuery } from "../hooks/useApiQuery";
import KpiCard from "../components/ui/KpiCard";
import DataTable from "../components/ui/DataTable";
import Modal from "../components/ui/Modal";
import ErrorState from "../components/ui/ErrorState";
import { SkeletonKpiGrid } from "../components/ui/Skeleton";
import ExpenseCategoryChart from "../components/charts/ExpenseCategoryChart";
import ExpenseFormModal, {
  EXPENSE_CATEGORY_OPTIONS,
} from "../components/expenses/ExpenseFormModal";
import { formatINR } from "../utils/formatINR";
import { formatDate, formatNumber } from "../utils/formatters";

const CATEGORY_LABEL_MAP = Object.fromEntries(
  EXPENSE_CATEGORY_OPTIONS.map((o) => [o.value, o.label])
);

export default function ExpensesPage() {
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const batchesQuery = useApiQuery(() => batchApi.getAll(), []);
  const expensesQuery = useApiQuery(
    () =>
      expenseApi.getAll({
        ...(categoryFilter !== "all" ? { category: categoryFilter } : {}),
        ...(batchFilter !== "all" ? { batchId: batchFilter } : {}),
      }),
    [categoryFilter, batchFilter]
  );

  const batches = batchesQuery.data || [];
  const expenses = expensesQuery.data?.expenses || [];
  const summary = expensesQuery.data?.summary || {
    totalSpendInr: 0,
    batchAllocatedInr: 0,
    overheadInr: 0,
    count: 0,
    categoryBreakdown: [],
  };

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await expenseApi.remove(deleteTarget._id);
      toast.success("Expense deleted");
      setDeleteTarget(null);
      expensesQuery.refetch();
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
      render: (row) => formatDate(row.date),
    },
    {
      key: "category",
      label: "Category",
      render: (row) => (
        <span className="rounded-md bg-[#F1F3EE] px-2.5 py-1 text-xs font-medium text-[#18221B]">
          {CATEGORY_LABEL_MAP[row.category] || row.category}
        </span>
      ),
    },
    {
      key: "description",
      label: "Description & Vendor",
      render: (row) => (
        <div className="max-w-xs whitespace-normal">
          <span className="font-medium text-[#18221B]">{row.description}</span>
          {row.vendor && (
            <span className="block text-xs text-[#6E7D72]">{row.vendor}</span>
          )}
        </div>
      ),
    },
    {
      key: "batch",
      label: "Allocation",
      render: (row) =>
        row.batchId ? (
          <span className="text-xs font-semibold text-[#14532D]">
            {row.batchId.batchCode} ({row.batchId.shedId?.shedCode || "Shed"})
          </span>
        ) : (
          <span className="text-xs text-[#6E7D72]">Farm Overhead</span>
        ),
    },
    {
      key: "amountInr",
      label: "Amount (INR)",
      align: "right",
      render: (row) => (
        <span className="font-semibold text-[#18221B]">
          {formatINR(row.amountInr)}
        </span>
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
              setEditingExpense(row);
              setFormModalOpen(true);
            }}
            className="rounded-lg p-1.5 text-[#5C6B60] hover:bg-[#F1F3EE] hover:text-[#18221B]"
            title="Edit expense"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            className="rounded-lg p-1.5 text-[#5C6B60] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
            title="Delete expense"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const error = expensesQuery.error || batchesQuery.error;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <p className="text-sm text-[#5C6B60]">
          Track farm expenditures in Indian Rupees (₹) across chicks, feed,
          utilities, labor, and batch allocations.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-[#E4E7E2] bg-white px-3 py-2 text-xs font-medium text-[#48564C] focus:border-[#14532D] focus:outline-none"
          >
            <option value="all">All Categories</option>
            {EXPENSE_CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="rounded-lg border border-[#E4E7E2] bg-white px-3 py-2 text-xs font-medium text-[#48564C] focus:border-[#14532D] focus:outline-none"
          >
            <option value="all">All Batches &amp; Overhead</option>
            {batches.map((b) => (
              <option key={b._id} value={b._id}>
                {b.batchCode}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setEditingExpense(null);
              setFormModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F3F22]"
          >
            <Plus className="h-4 w-4" />
            Record Expense
          </button>
        </div>
      </div>

      {error && (
        <ErrorState message={error.message} onRetry={expensesQuery.refetch} />
      )}

      {expensesQuery.loading ? (
        <SkeletonKpiGrid count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Total Spend (INR)"
            value={formatINR(summary.totalSpendInr)}
            subtext={`${formatNumber(summary.count)} recorded entries`}
            icon={IndianRupee}
            tone="brand"
          />
          <KpiCard
            label="Batch-Direct Costs"
            value={formatINR(summary.batchAllocatedInr)}
            subtext="Allocated directly to flocks"
            icon={Layers}
          />
          <KpiCard
            label="Farm Overhead"
            value={formatINR(summary.overheadInr)}
            subtext="Utilities, labor & general"
            icon={Building2}
          />
          <KpiCard
            label="Top Spend Category"
            value={
              summary.categoryBreakdown[0]
                ? CATEGORY_LABEL_MAP[summary.categoryBreakdown[0].category]
                : "—"
            }
            subtext={
              summary.categoryBreakdown[0]
                ? formatINR(summary.categoryBreakdown[0].totalInr)
                : "No expenses yet"
            }
            icon={Receipt}
          />
        </div>
      )}

      <ExpenseCategoryChart data={summary.categoryBreakdown} />

      <DataTable
        columns={columns}
        rows={expenses}
        loading={expensesQuery.loading}
        emptyState={{
          icon: IndianRupee,
          title: "No INR expenses match this filter",
          description:
            "Record feed purchases, chick invoices, utilities, or labor costs in Indian Rupees (₹).",
          actionLabel: "Record First Expense",
          onAction: () => {
            setEditingExpense(null);
            setFormModalOpen(true);
          },
        }}
      />

      <ExpenseFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        onSaved={expensesQuery.refetch}
        batches={batches}
        initialExpense={editingExpense}
      />

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Expense Record?"
        subtitle="This removes the entry from INR spend totals and batch cost reports."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#48564C]">
            Delete{" "}
            <span className="font-semibold text-[#18221B]">
              {deleteTarget?.description}
            </span>{" "}
            ({formatINR(deleteTarget?.amountInr)})?
          </p>
          <div className="flex items-center justify-end gap-3 border-t border-[#E4E7E2] pt-4">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-lg border border-[#CFD5CB] bg-white px-4 py-2 text-sm font-medium text-[#48564C]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
