const TONE_MAP = {
  active: "bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0]",
  healthy: "bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0]",
  harvested: "bg-[#F1F3EE] text-[#48564C] border-[#CFD5CB]",
  resolved: "bg-[#F1F3EE] text-[#48564C] border-[#CFD5CB]",
  maintenance: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
  warning: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
  acknowledged: "bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]",
  illustrative: "bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]",
  critical: "bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]",
  demo: "bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]",
};

export default function StatusBadge({ tone = "active", children, className = "" }) {
  const styles = TONE_MAP[tone] || TONE_MAP.active;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${styles} ${className}`}
    >
      {children}
    </span>
  );
}
