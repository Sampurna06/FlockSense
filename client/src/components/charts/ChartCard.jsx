export default function ChartCard({ title, subtitle, action, children }) {
  return (
    <section className="rounded-xl border border-[#E4E7E2] bg-white p-5">
      <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div>
          <h3 className="text-sm font-semibold text-[#18221B]">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[#6E7D72]">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
