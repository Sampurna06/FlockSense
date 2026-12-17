import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import Modal from "../ui/Modal";
import { dailyRecordApi } from "../../api/dailyRecordApi";
import { formatDate, formatNumber } from "../../utils/formatters";

function getTodayISO() {
  return new Date().toISOString().split("T")[0];
}

export default function DailyRecordFormModal({
  isOpen,
  onClose,
  onSaved,
  batches = [],
  initialRecord = null,
}) {
  const isEditing = Boolean(initialRecord);
  const activeBatches = useMemo(
    () => batches.filter((b) => b.status === "active"),
    [batches]
  );

  const [form, setForm] = useState({
    batchId: "",
    date: getTodayISO(),
    mortalityCount: "0",
    feedConsumedKg: "",
    waterConsumedLiters: "",
    avgWeightGrams: "",
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (initialRecord) {
      setForm({
        batchId: initialRecord.batchId?._id || initialRecord.batchId || "",
        date: initialRecord.date
          ? new Date(initialRecord.date).toISOString().split("T")[0]
          : getTodayISO(),
        mortalityCount: String(initialRecord.mortalityCount ?? 0),
        feedConsumedKg: String(initialRecord.feedConsumedKg ?? ""),
        waterConsumedLiters: String(initialRecord.waterConsumedLiters ?? ""),
        avgWeightGrams: String(initialRecord.avgWeightGrams ?? ""),
        notes: initialRecord.notes || "",
      });
    } else {
      setForm({
        batchId: activeBatches[0]?._id || "",
        date: getTodayISO(),
        mortalityCount: "0",
        feedConsumedKg: "",
        waterConsumedLiters: "",
        avgWeightGrams: "",
        notes: "",
      });
    }
    setErrors({});
  }, [isOpen, initialRecord, activeBatches]);

  const selectedBatch = useMemo(
    () => batches.find((b) => b._id === form.batchId),
    [batches, form.batchId]
  );

  const availableBirds = useMemo(() => {
    if (!selectedBatch) return 0;
    const prevMortality = isEditing ? initialRecord.mortalityCount || 0 : 0;
    return (selectedBatch.currentBirdCount || 0) + prevMortality;
  }, [selectedBatch, isEditing, initialRecord]);

  const previewRatio = useMemo(() => {
    const feed = Number(form.feedConsumedKg);
    const water = Number(form.waterConsumedLiters);
    if (feed > 0 && water >= 0) {
      return (water / feed).toFixed(2);
    }
    return null;
  }, [form.feedConsumedKg, form.waterConsumedLiters]);

  const previewLiveCount = useMemo(() => {
    const mortality = Number(form.mortalityCount);
    if (!Number.isFinite(mortality) || mortality < 0) return availableBirds;
    return Math.max(0, availableBirds - mortality);
  }, [availableBirds, form.mortalityCount]);

  function validate() {
    const nextErrors = {};
    if (!form.batchId) {
      nextErrors.batchId = "Select an active broiler batch.";
    }
    if (!form.date) {
      nextErrors.date = "Select the log date.";
    } else if (selectedBatch?.placementDate) {
      const placedDay = new Date(selectedBatch.placementDate)
        .toISOString()
        .split("T")[0];
      if (form.date < placedDay) {
        nextErrors.date = `Date cannot be earlier than batch placement (${formatDate(
          selectedBatch.placementDate
        )}).`;
      }
    }

    const mortality = Number(form.mortalityCount);
    if (!Number.isInteger(mortality) || mortality < 0) {
      nextErrors.mortalityCount = "Mortality must be 0 or a positive whole number.";
    } else if (selectedBatch && mortality > availableBirds) {
      nextErrors.mortalityCount = `Cannot exceed available live birds (${formatNumber(
        availableBirds
      )}).`;
    }

    const feed = Number(form.feedConsumedKg);
    if (form.feedConsumedKg === "" || !Number.isFinite(feed) || feed < 0) {
      nextErrors.feedConsumedKg = "Enter feed consumed in kg (0 or more).";
    }

    const water = Number(form.waterConsumedLiters);
    if (form.waterConsumedLiters === "" || !Number.isFinite(water) || water < 0) {
      nextErrors.waterConsumedLiters = "Enter water consumed in liters (0 or more).";
    }

    const weight = Number(form.avgWeightGrams);
    if (!Number.isFinite(weight) || weight < 10) {
      nextErrors.avgWeightGrams = "Average bird weight must be at least 10 grams.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (isEditing) {
        await dailyRecordApi.update(initialRecord._id, {
          mortalityCount: Number(form.mortalityCount),
          feedConsumedKg: Number(form.feedConsumedKg),
          waterConsumedLiters: Number(form.waterConsumedLiters),
          avgWeightGrams: Number(form.avgWeightGrams),
          notes: form.notes.trim(),
        });
        toast.success("Daily record updated and bird count synced");
      } else {
        await dailyRecordApi.create({
          batchId: form.batchId,
          date: form.date,
          mortalityCount: Number(form.mortalityCount),
          feedConsumedKg: Number(form.feedConsumedKg),
          waterConsumedLiters: Number(form.waterConsumedLiters),
          avgWeightGrams: Number(form.avgWeightGrams),
          notes: form.notes.trim(),
        });
        toast.success("Daily record logged and live bird count updated");
      }
      window.dispatchEvent(new Event("flocksense:alerts-updated"));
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
      title={isEditing ? "Edit Daily Farm Record" : "Log Daily Farm Record"}
      subtitle="Recording mortality automatically updates the batch's live bird count."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Broiler Batch *
            </label>
            <select
              value={form.batchId}
              disabled={isEditing}
              onChange={(e) => setForm({ ...form, batchId: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] bg-white px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none disabled:bg-[#F6F7F4] disabled:text-[#6E7D72]"
            >
              {(isEditing ? batches : activeBatches).length === 0 ? (
                <option value="">No active batches available</option>
              ) : (
                (isEditing ? batches : activeBatches).map((batch) => (
                  <option key={batch._id} value={batch._id}>
                    {batch.batchCode} ({batch.shedId?.shedCode || "Shed"}) —{" "}
                    {formatNumber(batch.currentBirdCount)} live
                  </option>
                ))
              )}
            </select>
            {errors.batchId && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.batchId}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Record Date *
            </label>
            <input
              type="date"
              value={form.date}
              disabled={isEditing}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none disabled:bg-[#F6F7F4] disabled:text-[#6E7D72]"
            />
            {errors.date && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.date}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Mortality (birds) *
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={form.mortalityCount}
              onChange={(e) =>
                setForm({ ...form, mortalityCount: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
            />
            {errors.mortalityCount && (
              <p className="mt-1 text-xs text-[#DC2626]">
                {errors.mortalityCount}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Avg Bird Weight (grams) *
            </label>
            <input
              type="number"
              min="10"
              step="1"
              placeholder="e.g. 920"
              value={form.avgWeightGrams}
              onChange={(e) =>
                setForm({ ...form, avgWeightGrams: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
            />
            {errors.avgWeightGrams && (
              <p className="mt-1 text-xs text-[#DC2626]">
                {errors.avgWeightGrams}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Feed Consumed (kg) *
            </label>
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="e.g. 240.5"
              value={form.feedConsumedKg}
              onChange={(e) =>
                setForm({ ...form, feedConsumedKg: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
            />
            {errors.feedConsumedKg && (
              <p className="mt-1 text-xs text-[#DC2626]">
                {errors.feedConsumedKg}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#48564C]">
              Water Consumed (Liters) *
            </label>
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="e.g. 445"
              value={form.waterConsumedLiters}
              onChange={(e) =>
                setForm({ ...form, waterConsumedLiters: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-[#CFD5CB] px-3 py-2 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
            />
            {errors.waterConsumedLiters && (
              <p className="mt-1 text-xs text-[#DC2626]">
                {errors.waterConsumedLiters}
              </p>
            )}
          </div>
        </div>

        {/* Live Calculation Preview */}
        {selectedBatch && (
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E4E7E2] bg-[#F6F7F4] p-3 text-xs">
            <div>
              <span className="text-[#6E7D72]">Live Birds After Log</span>
              <p className="mt-0.5 font-semibold text-[#18221B] tabular-nums">
                {formatNumber(previewLiveCount)} birds
              </p>
            </div>
            <div>
              <span className="text-[#6E7D72]">Water / Feed Ratio</span>
              <p className="mt-0.5 font-semibold text-[#18221B] tabular-nums">
                {previewRatio ? `${previewRatio} L/kg` : "—"}
              </p>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#48564C]">
            Observation Notes (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="Weather, drinker pressure, litter condition, feed delivery..."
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
            disabled={submitting || (!isEditing && activeBatches.length === 0)}
            className="rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F3F22] disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : isEditing
              ? "Save Changes"
              : "Log Daily Record"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
