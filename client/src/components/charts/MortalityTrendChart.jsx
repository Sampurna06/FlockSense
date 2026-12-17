import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartCard from "./ChartCard";

export default function MortalityTrendChart({ data = [] }) {
  return (
    <ChartCard
      title="Daily Mortality Trend"
      subtitle="Recorded bird losses over the last 14 logged days"
    >
      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-xs text-[#6E7D72]">
          Log daily records to visualize mortality trends.
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="mortalityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#DC2626" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#DC2626" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF0EC" />
              <XAxis
                dataKey="dateLabel"
                tick={{ fontSize: 11, fill: "#6E7D72" }}
                axisLine={{ stroke: "#E4E7E2" }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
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
                formatter={(value) => [`${value} birds`, "Mortality"]}
              />
              <Area
                type="monotone"
                dataKey="mortalityCount"
                stroke="#DC2626"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#mortalityFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
