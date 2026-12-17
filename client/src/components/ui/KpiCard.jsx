export default function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = "neutral",
}) {
  const iconTone =
    tone === "brand"
      ? "bg-[#ECFDF5] text-[#14532D] border-[#BBF7D0]"
      : tone === "warning"
      ? "bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]"
      : tone === "critical"
      ? "bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]"
      : "bg-[#F1F3EE] text-[#48564C] border-[#E4E7E2]";

  return (
    <div className="rounded-xl border border-[#E4E7E2] bg-white p-5 transition-colors hover:border-[#CFD5CB]">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-wider text-[#6E7D72]">
          {label}
        </span>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${iconTone}`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className="mt-3 font-['Plus_Jakarta_Sans'] text-2xl font-bold text-[#18221B] tabular-nums">
        {value}
      </div>
      {subtext && (
        <p className="mt-1.5 text-xs text-[#5C6B60] tabular-nums">{subtext}</p>
      )}
    </div>
  );
}
