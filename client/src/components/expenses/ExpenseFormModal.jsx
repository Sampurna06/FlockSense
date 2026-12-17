import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Modal from "../ui/Modal";
import { expenseApi } from "../../api/expenseApi";

export const EXPENSE_CATEGORY_OPTIONS = [
  { value: "chicks", label: "Day-Old Chicks" },
  { value: "feed", label: "Poultry Feed" },
  { value: "veterinary_supplements", label: "Supplements & Vet Care" },
  { value: "utilities", label: "Electricity & Water" },
  { value: "labor", label: "Farm Labor" },
  { value: "equipment_maintenance", label: "Equipment & Shed Maint." },
  { value: "other", label: "Other Farm Expense" },
];

function getTodayISO() {
  return new Date().toISOString().split("T")[0];
}

export default function ExpenseFormModal({
  isOpen,
  onClose,
  onSaved,
  batches = [],
  initialExpense = null,
}) {
  const isEditing = Boolean(initialExpense);
  const [form, setForm] = useState({
    batchId: "",
    category: "feed",
    amountInr: "",
    date: getTodayISO(),
    vendor: "",
    description: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialExpense) {
      setForm({
        batchId: initialExpense.batchId?._id || initialExpense.batchId || "",
        category: initialExpense.category || "feed",
        amountInr: String(initialExpense.amountInr ?? ""),
        date: initialExpense.date
          ? new Date(initialExpense.date).toISOString().split("T")[0]
          : getTodayISO(),
        vendor: initialExpense.vendor || "",
        description: initialExpense.description || "",
      });
    } else {
      setForm({
        batchId: "",
        category: "feed",
        amountInr: "",
        date: getTodayISO(),
        vendor: "",
        description: "",
      });
    }
    setErrors({});
  }, [isOpen, initialExpense]);

  function validate() {
    const nextErrors = {};
    const amount = Number(form.amountInr);
    if (!Number.isFinite(amount) || amount < 1) {
      nextErrors.amountInr = "Enter an amount of at least ₹1.";
    }
    if (!form.date) {
      nextErrors.date = "Expense date is required.";
    }
    if (!form.description.trim() || form.description.trim().length < 2) {
      nextErrors.description = "Enter a brief description (at least 2 chars).";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        batchId: form.batchId || null,
        category: form.category,
        amountInr: Number(form.amountInr),
        date: form.date,
        vendor: form.vendor.trim(),
        description: form.description.trim(),
      };

      if (isEditing) {
        await expenseApi.update(initialExpense._id, payload);
        toast.success("Expense updated");
      } else {
        await expenseApi.create(payload);
        toast.success("Expense recorded in INR");
      }

      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Edit Farm Expense (INR)" : "Record Farm Expense (INR)"}
      subtitle="Link costs to a specific broiler batch or leave unassigned for farm overhead."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] bg-white px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            >
              {EXPENSE_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Amount (INR ₹) *
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6E7D72]">
                ₹
              </span>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 45000"
                value={form.amountInr}
                onChange={(e) =>
                  setForm({ ...form, amountInr: e.target.value })
                }
                className="w-full rounded-lg border border-[#CFD5CB] py-2 pl-7 pr-3 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
              />
            </div>
            {errors.amountInr && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.amountInr}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Date *
            </label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            />
            {errors.date && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.date}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Assign to Batch (Optional)
            </label>
            <select
              value={form.batchId}
              onChange={(e) => setForm({ ...form, batchId: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] bg-white px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            >
              <option value="">General Farm Overhead</option>
              {batches.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.batchCode} ({b.shedId?.shedCode || "Shed"})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#48564C]">
            Vendor / Supplier (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Godrej Agrovet Feeds"
            value={form.vendor}
            onChange={(e) => setForm({ ...form, vendor: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#48564C]">
            Description *
          </label>
          <textarea
            rows={2}
            placeholder="Feed bag quantity, electricity bill period, chick invoice..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.description}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#E4E7E2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#CFD5CB] bg-white px-4 py-2 text-sm font-medium text-[#48564C] hover:bg-[#F6F7F4]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F3F22] disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : isEditing
              ? "Save Changes"
              : "Record Expense"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
