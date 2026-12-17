import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Info,
  RotateCcw,
} from "lucide-react";
import StatusBadge from "../ui/StatusBadge";
import { formatDate } from "../../utils/formatters";

const RULE_LABELS = {
  MORTALITY_SPIKE: "Mortality Pattern",
  FEED_DROP: "Feed Intake Shift",
  WATER_FEED_RATIO: "Water / Feed Balance",
  GROWTH_STAGNATION: "Growth Pace",
};

export default function PulseAlertCard({ alert, onUpdateStatus, updatingId }) {
  const isCritical = alert.severity === "critical";
  const isUpdating = updatingId === alert._id;

  return (
    <article
      className={`rounded-xl border bg-white p-5 transition-colors ${
        alert.status === "resolved"
          ? "border-[#E4E7E2] opacity-80"
          : isCritical
          ? "border-[#FECACA]"
          : "border-[#FDE68A]"
      }`}
    >
      {/* Top Row: Badges & Context */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={alert.severity}>{alert.severity}</StatusBadge>
            <StatusBadge tone={alert.status}>{alert.status}</StatusBadge>
            <span className="rounded-md bg-[#F1F3EE] px-2 py-0.5 text-xs font-medium text-[#48564C]">
              {RULE_LABELS[alert.ruleCode] || alert.ruleCode}
            </span>
            <StatusBadge tone="illustrative">
              {alert.isThresholdIllustrative
                ? "Illustrative Default"
                : "Custom Threshold"}
            </StatusBadge>
          </div>

          <h3 className="flex items-center gap-2 text-base font-semibold text-[#18221B]">
            <AlertTriangle
              className={`h-4 w-4 shrink-0 ${
                isCritical ? "text-[#DC2626]" : "text-[#D97706]"
              }`}
            />
            <span>{alert.title}</span>
          </h3>

          <p className="text-xs text-[#6E7D72]">
            Batch{" "}
            <span className="font-semibold text-[#18221B]">
              {alert.batchId?.batchCode || "—"}
            </span>{" "}
            ({alert.batchId?.shedId?.shedCode || "Shed"}) • Logged{" "}
            {formatDate(alert.recordDate)} (Day {alert.ageInDays})
          </p>
        </div>

        {/* Status Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {alert.status === "active" && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onUpdateStatus(alert._id, "acknowledged")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFD5CB] bg-white px-3 py-1.5 text-xs font-medium text-[#18221B] hover:bg-[#F6F7F4] disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              Acknowledge
            </button>
          )}
          {alert.status !== "resolved" ? (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onUpdateStatus(alert._id, "resolved")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F3F22] disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Resolve
            </button>
          ) : (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onUpdateStatus(alert._id, "active")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFD5CB] bg-white px-3 py-1.5 text-xs font-medium text-[#48564C] hover:bg-[#F6F7F4] disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reopen
            </button>
          )}
        </div>
      </div>

      {/* Plain-Language Explanation */}
      <p className="mt-3 text-sm leading-relaxed text-[#48564C]">
        {alert.explanation}
      </p>

      {/* Explainable Data Comparison Strip */}
      <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-[#E4E7E2] bg-[#F6F7F4] p-3.5 sm:grid-cols-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E7D72]">
            Recorded Today
          </span>
          <p className="mt-1 text-xs font-semibold text-[#18221B] tabular-nums">
            {alert.evidence?.observedText}
          </p>
        </div>
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E7D72]">
            Batch Baseline
          </span>
          <p className="mt-1 text-xs font-medium text-[#48564C] tabular-nums">
            {alert.evidence?.baselineText}
          </p>
        </div>
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E7D72]">
            Active Rule Threshold
          </span>
          <p className="mt-1 text-xs font-medium text-[#48564C] tabular-nums">
            {alert.evidence?.thresholdText}
          </p>
        </div>
      </div>

      {/* Operational Checks */}
      {alert.suggestedChecks?.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
            <ClipboardCheck className="h-3.5 w-3.5" />
            <span>Suggested Operational Checks</span>
          </div>
          <ul className="mt-1.5 space-y-1 text-xs text-[#5C6B60]">
            {alert.suggestedChecks.map((check, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#14532D]" />
                <span>{check}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 flex items-center gap-1.5 border-t border-[#EEF0EC] pt-3 text-[11px] text-[#6E7D72]">
        <Info className="h-3.5 w-3.5 shrink-0" />
        <span>
          Generated strictly from recorded farm data. Operational pattern alert
          only — consult a qualified veterinarian for flock health decisions.
        </span>
      </div>
    </article>
  );
}
