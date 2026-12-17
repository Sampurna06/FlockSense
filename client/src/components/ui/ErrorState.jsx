import { AlertCircle, RotateCw } from "lucide-react";

export default function ErrorState({
  title = "Could not load farm data",
  message = "Something went wrong while communicating with the FlockSense server.",
  onRetry,
}) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-5 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
        <div>
          <h3 className="text-sm font-semibold text-[#991B1B]">{title}</h3>
          <p className="mt-0.5 text-sm text-[#B91C1C]">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#FCA5A5] bg-white px-3.5 py-2 text-xs font-semibold text-[#991B1B] transition-colors hover:bg-[#FEF2F2]"
        >
          <RotateCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
