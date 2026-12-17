import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartCard from "./ChartCard";

export default function GrowthCurveChart({ data = [] }) {
  return (
    <ChartCard
      title="Average Bird Weight Progression"
      subtitle="Sampled average weight (grams) by flock age in days"
    >
      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-xs text-[#6E7D72]">
          Log daily average weights to track flock growth pace.
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF0EC" />
              <XAxis
                dataKey="dayLabel"
                tick={{ fontSize: 11, fill: "#6E7D72" }}
                axisLine={{ stroke: "#E4E7E2" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#6E7D72" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18221B",
                  border: "none",
                  borderRadius: "10px",
                  color: "#FFFFFF",
                  fontSize: "12px",
                }}
                formatter={(value) => [`${value} g`, "Avg Bird Weight"]}
              />
              <Line
                type="monotone"
                dataKey="avgWeightGrams"
                stroke="#D97706"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#D97706" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
