import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartCard from "./ChartCard";

export default function FeedWaterChart({ data = [] }) {
  return (
    <ChartCard
      title="Feed & Water Intake"
      subtitle="Daily feed (kg) vs. water consumption (Liters)"
    >
      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-xs text-[#6E7D72]">
          Log feed and water intake to compare daily consumption.
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF0EC" />
              <XAxis
                dataKey="dateLabel"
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
                formatter={(value, name) => [
                  name === "Feed (kg)" ? `${value} kg` : `${value} L`,
                  name,
                ]}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar
                dataKey="feedConsumedKg"
                name="Feed (kg)"
                fill="#14532D"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="waterConsumedLiters"
                name="Water (L)"
                fill="#0F766E"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
