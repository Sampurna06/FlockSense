import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Modal from "../ui/Modal";
import { shedApi } from "../../api/shedApi";

const INITIAL_FORM = {
  shedCode: "",
  name: "",
  capacity: "",
  status: "active",
  notes: "",
};

export default function ShedFormModal({ isOpen, onClose, onSaved, initialShed = null }) {
  const isEditing = Boolean(initialShed);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialShed) {
      setForm({
        shedCode: initialShed.shedCode || "",
        name: initialShed.name || "",
        capacity: String(initialShed.capacity ?? ""),
        status: initialShed.status || "active",
        notes: initialShed.notes || "",
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setErrors({});
  }, [isOpen, initialShed]);

  function validate() {
    const nextErrors = {};
    if (!form.shedCode.trim() || form.shedCode.trim().length < 2) {
      nextErrors.shedCode = "Enter a shed code (at least 2 characters, e.g. SHED-A).";
    }
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = "Enter a descriptive shed name.";
    }
    const capacityNum = Number(form.capacity);
    if (!Number.isInteger(capacityNum) || capacityNum < 1) {
      nextErrors.capacity = "Capacity must be a whole number of at least 1 bird.";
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
        shedCode: form.shedCode.trim().toUpperCase(),
        name: form.name.trim(),
        capacity: Number(form.capacity),
        status: form.status,
        notes: form.notes.trim(),
      };

      if (isEditing) {
        await shedApi.update(initialShed._id, payload);
        toast.success("Shed updated");
      } else {
        await shedApi.create(payload);
        toast.success("Shed added to farm");
      }

      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.message);
      if (err.details?.length) {
        const apiErrors = {};
        err.details.forEach((d) => {
          apiErrors[d.field] = d.message;
        });
        setErrors((prev) => ({ ...prev, ...apiErrors }));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit ${initialShed.shedCode}` : "Add Poultry Shed"}
      subtitle="Define shed capacity and operational readiness."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Shed Code *
            </label>
            <input
              type="text"
              placeholder="e.g. SHED-A"
              value={form.shedCode}
              onChange={(e) => setForm({ ...form, shedCode: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm uppercase focus:border-[#14532D] focus:outline-none"
            />
            {errors.shedCode && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.shedCode}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Bird Capacity *
            </label>
            <input
              type="number"
              min="1"
              placeholder="e.g. 5000"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
            />
            {errors.capacity && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.capacity}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#48564C]">
            Shed Name *
          </label>
          <input
            type="text"
            placeholder="e.g. Shed A — North Broiler House"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.name}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#48564C]">
            Operational Status
          </label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] bg-white px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
          >
            <option value="active">Active (Ready for birds)</option>
            <option value="maintenance">Maintenance (Cleaning / Offline)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#48564C]">
            Notes (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="Ventilation type, drinker line notes..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
          />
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
              : "Create Shed"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
