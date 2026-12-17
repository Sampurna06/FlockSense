import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Modal from "../ui/Modal";
import { batchApi } from "../../api/batchApi";
import { formatNumber } from "../../utils/formatters";

function getTodayISO() {
  return new Date().toISOString().split("T")[0];
}

export default function BatchFormModal({ isOpen, onClose, onSaved, sheds = [] }) {
  const activeSheds = sheds.filter((s) => s.status === "active");

  const [form, setForm] = useState({
    batchCode: "",
    shedId: "",
    breed: "Cobb 500",
    placementDate: getTodayISO(),
    initialBirdCount: "",
    targetHarvestDays: "40",
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      batchCode: "",
      shedId: activeSheds[0]?._id || "",
      breed: "Cobb 500",
      placementDate: getTodayISO(),
      initialBirdCount: "",
      targetHarvestDays: "40",
      notes: "",
    });
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const selectedShed = activeSheds.find((s) => s._id === form.shedId);
  const remainingCapacity = selectedShed
    ? Math.max(0, selectedShed.capacity - (selectedShed.currentActiveBirds || 0))
    : 0;

  function validate() {
    const nextErrors = {};
    if (!form.batchCode.trim() || form.batchCode.trim().length < 2) {
      nextErrors.batchCode = "Enter a batch code (e.g. FS-B26-01).";
    }
    if (!form.shedId) {
      nextErrors.shedId = "Select an active shed for this flock.";
    }
    if (!form.breed.trim()) {
      nextErrors.breed = "Enter the broiler breed or strain.";
    }
    if (!form.placementDate) {
      nextErrors.placementDate = "Placement date is required.";
    }
    const birdCount = Number(form.initialBirdCount);
    if (!Number.isInteger(birdCount) || birdCount < 1) {
      nextErrors.initialBirdCount = "Bird count must be a whole number (at least 1).";
    } else if (selectedShed && birdCount > remainingCapacity) {
      nextErrors.initialBirdCount = `Exceeds remaining capacity (${formatNumber(
        remainingCapacity
      )} birds available in ${selectedShed.shedCode}).`;
    }
    const harvestDays = Number(form.targetHarvestDays);
    if (!Number.isInteger(harvestDays) || harvestDays < 21 || harvestDays > 70) {
      nextErrors.targetHarvestDays = "Target harvest age must be between 21 and 70 days.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await batchApi.create({
        batchCode: form.batchCode.trim().toUpperCase(),
        shedId: form.shedId,
        breed: form.breed.trim(),
        placementDate: form.placementDate,
        initialBirdCount: Number(form.initialBirdCount),
        targetHarvestDays: Number(form.targetHarvestDays),
        notes: form.notes.trim(),
      });
      toast.success("New broiler batch placed");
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
      title="Place New Broiler Batch"
      subtitle="Assign chicks to an active shed with automatic capacity checking."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Batch Code *
            </label>
            <input
              type="text"
              placeholder="e.g. FS-B26-04"
              value={form.batchCode}
              onChange={(e) => setForm({ ...form, batchCode: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm uppercase focus:border-[#14532D] focus:outline-none"
            />
            {errors.batchCode && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.batchCode}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Broiler Breed *
            </label>
            <input
              type="text"
              placeholder="e.g. Cobb 500"
              value={form.breed}
              onChange={(e) => setForm({ ...form, breed: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            />
            {errors.breed && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.breed}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#48564C]">
            Assign to Active Shed *
          </label>
          <select
            value={form.shedId}
            onChange={(e) => setForm({ ...form, shedId: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] bg-white px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
          >
            {activeSheds.length === 0 ? (
              <option value="">No active sheds available</option>
            ) : (
              activeSheds.map((shed) => {
                const free = Math.max(
                  0,
                  shed.capacity - (shed.currentActiveBirds || 0)
                );
                return (
                  <option key={shed._id} value={shed._id}>
                    {shed.shedCode} — {shed.name} ({formatNumber(free)} birds free)
                  </option>
                );
              })
            )}
          </select>
          {selectedShed && (
            <p className="mt-1 text-xs text-[#5C6B60] tabular-nums">
              Remaining shed capacity: {formatNumber(remainingCapacity)} /{" "}
              {formatNumber(selectedShed.capacity)} birds
            </p>
          )}
          {errors.shedId && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.shedId}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Placement Date *
            </label>
            <input
              type="date"
              value={form.placementDate}
              onChange={(e) =>
                setForm({ ...form, placementDate: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            />
            {errors.placementDate && (
              <p className="mt-1 text-xs text-[#DC2626]">
                {errors.placementDate}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Initial Chicks *
            </label>
            <input
              type="number"
              min="1"
              placeholder="e.g. 2500"
              value={form.initialBirdCount}
              onChange={(e) =>
                setForm({ ...form, initialBirdCount: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
            />
            {errors.initialBirdCount && (
              <p className="mt-1 text-xs text-[#DC2626]">
                {errors.initialBirdCount}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Target Age (Days)
            </label>
            <input
              type="number"
              min="21"
              max="70"
              value={form.targetHarvestDays}
              onChange={(e) =>
                setForm({ ...form, targetHarvestDays: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
            />
            {errors.targetHarvestDays && (
              <p className="mt-1 text-xs text-[#DC2626]">
                {errors.targetHarvestDays}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#48564C]">
            Notes (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="Hatchery source, brooding observations..."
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
            disabled={submitting || activeSheds.length === 0}
            className="rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F3F22] disabled:opacity-60"
          >
            {submitting ? "Placing..." : "Place Batch"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
