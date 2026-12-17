import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { RotateCcw, Save, SlidersHorizontal } from "lucide-react";
import { alertApi } from "../../api/alertApi";
import StatusBadge from "../ui/StatusBadge";

function validateBoundedNumber(rawValue, { label, min, max, integer = false }) {
  const normalized = typeof rawValue === "string" ? rawValue.trim() : rawValue;
  if (normalized === "" || normalized === null || normalized === undefined) {
    return `${label} is required.`;
  }

  const num = Number(normalized);
  if (!Number.isFinite(num)) {
    return `${label} must be a valid number.`;
  }
  if (integer && !Number.isInteger(num)) {
    return `${label} must be a whole number.`;
  }
  if (num < min || num > max) {
    return `${label} must be between ${min} and ${max}.`;
  }
  return null;
}

export default function PulseThresholdPanel({
  config,
  onSaved,
}) {
  const [rules, setRules] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (config?.rules) {
      setRules(JSON.parse(JSON.stringify(config.rules)));
    }
  }, [config]);

  if (!rules) return null;

  function updateRule(ruleKey, field, value) {
    setRules((prev) => ({
      ...prev,
      [ruleKey]: {
        ...prev[ruleKey],
        [field]: value,
      },
    }));
  }

  function validate() {
    const nextErrors = {};

    const mortCeilingErr = validateBoundedNumber(
      rules.mortalitySpike.maxDailyPercent,
      { label: "Daily ceiling (%)", min: 0.1, max: 10 }
    );
    const mortMultErr = validateBoundedNumber(
      rules.mortalitySpike.baselineMultiplier,
      { label: "Rolling multiplier", min: 1.2, max: 10 }
    );
    const mortMinBirdsErr = validateBoundedNumber(
      rules.mortalitySpike.minBirdsThreshold,
      { label: "Min birds floor", min: 1, max: 500, integer: true }
    );
    if (mortCeilingErr || mortMultErr || mortMinBirdsErr) {
      nextErrors.mortalitySpike =
        mortCeilingErr || mortMultErr || mortMinBirdsErr;
    }

    const feedDropErr = validateBoundedNumber(
      rules.feedDrop.dropPercentThreshold,
      { label: "Feed drop trigger (%)", min: 5, max: 80 }
    );
    const feedLookbackErr = validateBoundedNumber(
      rules.feedDrop.lookbackDays,
      { label: "Lookback window (days)", min: 2, max: 14, integer: true }
    );
    if (feedDropErr || feedLookbackErr) {
      nextErrors.feedDrop = feedDropErr || feedLookbackErr;
    }

    const minRatioErr = validateBoundedNumber(rules.waterFeedRatio.minRatio, {
      label: "Min ratio (L/kg)",
      min: 0.5,
      max: 3.0,
    });
    const maxRatioErr = validateBoundedNumber(rules.waterFeedRatio.maxRatio, {
      label: "Max ratio (L/kg)",
      min: 1.5,
      max: 6.0,
    });
    if (minRatioErr || maxRatioErr) {
      nextErrors.waterFeedRatio = minRatioErr || maxRatioErr;
    } else if (
      Number(rules.waterFeedRatio.minRatio) >=
      Number(rules.waterFeedRatio.maxRatio)
    ) {
      nextErrors.waterFeedRatio =
        "Minimum ratio must be lower than maximum ratio.";
    }

    const gainErr = validateBoundedNumber(
      rules.growthStagnation.minDailyGainGrams,
      { label: "Min avg gain (g/day)", min: 0, max: 150 }
    );
    const growthLookbackErr = validateBoundedNumber(
      rules.growthStagnation.lookbackRecords,
      { label: "Weigh-in lookback", min: 1, max: 7, integer: true }
    );
    if (gainErr || growthLookbackErr) {
      nextErrors.growthStagnation = gainErr || growthLookbackErr;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        mortalitySpike: {
          enabled: Boolean(rules.mortalitySpike.enabled),
          maxDailyPercent: Number(rules.mortalitySpike.maxDailyPercent),
          baselineMultiplier: Number(rules.mortalitySpike.baselineMultiplier),
          minBirdsThreshold: Number(rules.mortalitySpike.minBirdsThreshold),
        },
        feedDrop: {
          enabled: Boolean(rules.feedDrop.enabled),
          dropPercentThreshold: Number(rules.feedDrop.dropPercentThreshold),
          lookbackDays: Number(rules.feedDrop.lookbackDays),
        },
        waterFeedRatio: {
          enabled: Boolean(rules.waterFeedRatio.enabled),
          minRatio: Number(rules.waterFeedRatio.minRatio),
          maxRatio: Number(rules.waterFeedRatio.maxRatio),
        },
        growthStagnation: {
          enabled: Boolean(rules.growthStagnation.enabled),
          minDailyGainGrams: Number(rules.growthStagnation.minDailyGainGrams),
          lookbackRecords: Number(rules.growthStagnation.lookbackRecords),
        },
      };

      const res = await alertApi.updateConfig(payload);
      toast.success(
        `Saved! Re-evaluated ${res.data?.evaluation?.evaluatedRecords ?? 0} daily record(s).`
      );
      window.dispatchEvent(new Event("flocksense:alerts-updated"));
      onSaved?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setSaving(true);
    try {
      await alertApi.resetConfig();
      toast.success("Restored illustrative operational defaults and re-evaluated");
      window.dispatchEvent(new Event("flocksense:alerts-updated"));
      onSaved?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} noValidate className="space-y-5">
      {/* Honest Labeling Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#0F766E]" />
            <span className="text-sm font-semibold text-[#134E4A]">
              Configurable Operational Rules
            </span>
            <StatusBadge tone="illustrative">
              {config.isIllustrativeDefault
                ? "Using Illustrative Defaults"
                : "Customized for Farm"}
            </StatusBadge>
          </div>
          <p className="text-xs leading-relaxed text-[#115E59]">
            Default thresholds below are illustrative operational baselines —
            not universal scientific or veterinary standards. Adjust them to
            match your breed, local climate, housing setup, and veterinarian
            guidance.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleReset}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#99F6E4] bg-white px-3 py-2 text-xs font-semibold text-[#0F766E] hover:bg-[#F0FDFA] disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Defaults
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Rule 1: Mortality Spike */}
        <div className="rounded-xl border border-[#E4E7E2] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#18221B]">
                1. Elevated Daily Mortality
              </h3>
              <p className="text-xs text-[#6E7D72]">
                Flags sudden mortality spikes vs. daily ceiling or 7-day rolling
                farm baseline.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#48564C]">
              <input
                type="checkbox"
                checked={rules.mortalitySpike.enabled}
                onChange={(e) =>
                  updateRule("mortalitySpike", "enabled", e.target.checked)
                }
                className="h-4 w-4 accent-[#14532D]"
              />
              Enabled
            </label>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#48564C]">
                Daily Ceiling (%)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="10"
                value={rules.mortalitySpike.maxDailyPercent}
                onChange={(e) =>
                  updateRule("mortalitySpike", "maxDailyPercent", e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-[#CFD5CB] px-2.5 py-1.5 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#48564C]">
                Rolling Multiplier (×)
              </label>
              <input
                type="number"
                step="0.1"
                min="1.2"
                max="10"
                value={rules.mortalitySpike.baselineMultiplier}
                onChange={(e) =>
                  updateRule(
                    "mortalitySpike",
                    "baselineMultiplier",
                    e.target.value
                  )
                }
                className="mt-1 w-full rounded-lg border border-[#CFD5CB] px-2.5 py-1.5 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#48564C]">
                Min Birds Floor
              </label>
              <input
                type="number"
                step="1"
                min="1"
                max="500"
                value={rules.mortalitySpike.minBirdsThreshold}
                onChange={(e) =>
                  updateRule(
                    "mortalitySpike",
                    "minBirdsThreshold",
                    e.target.value
                  )
                }
                className="mt-1 w-full rounded-lg border border-[#CFD5CB] px-2.5 py-1.5 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>
          {errors.mortalitySpike && (
            <p className="mt-2 text-xs text-[#DC2626]">
              {errors.mortalitySpike}
            </p>
          )}
        </div>

        {/* Rule 2: Feed Drop */}
        <div className="rounded-xl border border-[#E4E7E2] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#18221B]">
                2. Feed Intake Drop
              </h3>
              <p className="text-xs text-[#6E7D72]">
                Detects sudden feed consumption drops vs. the batch&apos;s own
                recent average.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#48564C]">
              <input
                type="checkbox"
                checked={rules.feedDrop.enabled}
                onChange={(e) =>
                  updateRule("feedDrop", "enabled", e.target.checked)
                }
                className="h-4 w-4 accent-[#14532D]"
              />
              Enabled
            </label>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#48564C]">
                Drop Trigger (%)
              </label>
              <input
                type="number"
                step="1"
                min="5"
                max="80"
                value={rules.feedDrop.dropPercentThreshold}
                onChange={(e) =>
                  updateRule("feedDrop", "dropPercentThreshold", e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-[#CFD5CB] px-2.5 py-1.5 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#48564C]">
                Lookback Window (Days)
              </label>
              <input
                type="number"
                step="1"
                min="2"
                max="14"
                value={rules.feedDrop.lookbackDays}
                onChange={(e) =>
                  updateRule("feedDrop", "lookbackDays", e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-[#CFD5CB] px-2.5 py-1.5 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>
          {errors.feedDrop && (
            <p className="mt-2 text-xs text-[#DC2626]">{errors.feedDrop}</p>
          )}
        </div>

        {/* Rule 3: Water-to-Feed Ratio */}
        <div className="rounded-xl border border-[#E4E7E2] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#18221B]">
                3. Water-to-Feed Ratio Band
              </h3>
              <p className="text-xs text-[#6E7D72]">
                Highlights drinker clogs, pipe leaks, or heat stress via L/kg
                balance.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#48564C]">
              <input
                type="checkbox"
                checked={rules.waterFeedRatio.enabled}
                onChange={(e) =>
                  updateRule("waterFeedRatio", "enabled", e.target.checked)
                }
                className="h-4 w-4 accent-[#14532D]"
              />
              Enabled
            </label>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#48564C]">
                Min Ratio (L/kg)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                max="3.0"
                value={rules.waterFeedRatio.minRatio}
                onChange={(e) =>
                  updateRule("waterFeedRatio", "minRatio", e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-[#CFD5CB] px-2.5 py-1.5 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#48564C]">
                Max Ratio (L/kg)
              </label>
              <input
                type="number"
                step="0.1"
                min="1.5"
                max="6.0"
                value={rules.waterFeedRatio.maxRatio}
                onChange={(e) =>
                  updateRule("waterFeedRatio", "maxRatio", e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-[#CFD5CB] px-2.5 py-1.5 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>
          {errors.waterFeedRatio && (
            <p className="mt-2 text-xs text-[#DC2626]">
              {errors.waterFeedRatio}
            </p>
          )}
        </div>

        {/* Rule 4: Growth Pace */}
        <div className="rounded-xl border border-[#E4E7E2] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#18221B]">
                4. Growth Pace &amp; Weight Gain
              </h3>
              <p className="text-xs text-[#6E7D72]">
                Flags stagnant or declining bird weights compared to prior
                recorded weigh-ins.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#48564C]">
              <input
                type="checkbox"
                checked={rules.growthStagnation.enabled}
                onChange={(e) =>
                  updateRule("growthStagnation", "enabled", e.target.checked)
                }
                className="h-4 w-4 accent-[#14532D]"
              />
              Enabled
            </label>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#48564C]">
                Min Avg Gain (g/day)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="150"
                value={rules.growthStagnation.minDailyGainGrams}
                onChange={(e) =>
                  updateRule(
                    "growthStagnation",
                    "minDailyGainGrams",
                    e.target.value
                  )
                }
                className="mt-1 w-full rounded-lg border border-[#CFD5CB] px-2.5 py-1.5 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#48564C]">
                Weigh-In Lookback
              </label>
              <input
                type="number"
                step="1"
                min="1"
                max="7"
                value={rules.growthStagnation.lookbackRecords}
                onChange={(e) =>
                  updateRule(
                    "growthStagnation",
                    "lookbackRecords",
                    e.target.value
                  )
                }
                className="mt-1 w-full rounded-lg border border-[#CFD5CB] px-2.5 py-1.5 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>
          {errors.growthStagnation && (
            <p className="mt-2 text-xs text-[#DC2626]">
              {errors.growthStagnation}
            </p>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0F3F22] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving
            ? "Saving & Re-evaluating..."
            : "Save & Re-evaluate Active Batches"}
        </button>
      </div>
    </form>
  );
}
