import { SkeletonTable } from "./Skeleton";
import EmptyState from "./EmptyState";

export default function DataTable({
  columns,
  rows = [],
  loading = false,
  emptyState,
  rowKey = "_id",
}) {
  if (loading) {
    return <SkeletonTable rows={5} />;
  }

  if (!rows.length && emptyState) {
    return <EmptyState {...emptyState} />;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#E4E7E2] bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#E4E7E2] text-left text-sm">
          <thead className="bg-[#F6F7F4]">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#5C6B60] ${
                    col.align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0EC] bg-white">
            {rows.map((row, idx) => (
              <tr
                key={row[rowKey] || idx}
                className="transition-colors hover:bg-[#FAFBF9]"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`whitespace-nowrap px-4 py-3.5 text-[#18221B] ${
                      col.align === "right" ? "text-right tabular-nums" : ""
                    }`}
                  >
                    {col.render ? col.render(row) : row[col.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
