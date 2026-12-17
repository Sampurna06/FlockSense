import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartCard from "../charts/ChartCard";
import { formatINR } from "../../utils/formatINR";

const CATEGORY_LABELS = {
  chicks: "Chicks",
  feed: "Feed",
  veterinary_supplements: "Supplements",
  utilities: "Utilities",
  labor: "Labor",
  equipment_maintenance: "Maintenance",
  other: "Other",
};

export default function ExpenseCategoryChart({ data = [] }) {
  const chartData = data.map((item) => ({
    name: CATEGORY_LABELS[item.category] || item.category,
    totalInr: item.totalInr,
  }));

  return (
    <ChartCard
      title="Spend Breakdown by Category (INR)"
      subtitle="Total recorded farm expenditure across operational categories"
    >
      {chartData.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-xs text-[#6E7D72]">
          Record expenses in INR to visualize category distribution.
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 12, left: 8, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF0EC" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#6E7D72" }}
                axisLine={{ stroke: "#E4E7E2" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#6E7D72" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) =>
                  val >= 100000
                    ? `₹${(val / 100000).toFixed(1)}L`
                    : val >= 1000
                    ? `₹${(val / 1000).toFixed(0)}k`
                    : `₹${val}`
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18221B",
                  border: "none",
                  borderRadius: "10px",
                  color: "#FFFFFF",
                  fontSize: "12px",
                }}
                formatter={(value) => [formatINR(value), "Total Spend"]}
              />
              <Bar
                dataKey="totalInr"
                fill="#14532D"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
