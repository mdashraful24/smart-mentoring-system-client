import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, LabelList } from "recharts";

const splitName = (name, maxLength = 18) => {
    if (!name) return [""];
    if (name.length <= maxLength) return [name];
    const words = name.split(" ");
    const lines = [];
    let current = words[0] || "";
    for (let i = 1; i < words.length; i++) {
        const next = `${current} ${words[i]}`;
        if (next.length <= maxLength) current = next;
        else { lines.push(current); current = words[i]; }
    }
    lines.push(current);
    return lines;
};

const YTick = ({ x, y, payload }) => {
    const lines = splitName(payload.value, 18);
    return (
        <g transform={`translate(${x},${y})`}>
            {lines.map((line, i) => (
                <text
                    key={i}
                    x={-6}
                    y={0}
                    dy={i * 12 - ((lines.length - 1) * 6)}
                    textAnchor="end"
                    fill="#374151"
                    fontSize={11}
                    fontWeight={600}
                >
                    {line}
                </text>
            ))}
        </g>
    );
};

const HBarChart = ({ data }) => {
    const normalized = (data || [])
        .filter((item) => item && item.name)
        .map((item) => ({
            name: item.name,
            sessions: Array.isArray(item.sessions) ? (item.sessions[0] ?? 0) : (Number(item.sessions) || 0),
        }));

    if (!normalized.length) {
        return (
            <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
                <p>No data available for the chart</p>
            </div>
        );
    }

    const maxValue = Math.max(1, ...normalized.map((d) => d.sessions));

    return (
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
            <div className="flex flex-col justify-start mb-4">
                <h3 className="md:text-lg font-semibold drop-shadow">Statistic of Mentoring</h3>
                <p className="text-xs">Last 30 days overview</p>
            </div>
            <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                        data={normalized}
                        layout="vertical"
                        margin={{ top: 5, right: 28, left: -28 }}
                        barCategoryGap="18%"
                    >
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#ffffff" />
                        <XAxis
                            type="number"
                            allowDecimals={false}
                            domain={[0, maxValue]}
                            tick={{ fill: "#6b7280", fontSize: 12, fontWeight: 600 }}
                            axisLine={{ stroke: "#e5e7eb" }}
                        />
                        <YAxis
                            type="category"
                            dataKey="name"
                            width={150}
                            tick={<YTick />}
                            axisLine={{ stroke: "#e5e7eb" }}
                            interval={0}
                        />
                        <Tooltip
                            cursor={false}
                            contentStyle={{
                                fontSize: 12,
                                fontWeight: 600,
                                backgroundColor: "#ffffff",
                                border: "1px solid #e5e7eb",
                                borderRadius: "0.375rem",
                                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                            }}
                            formatter={(value) => [value, "Count"]}
                        />
                        <Bar dataKey="sessions" fill="#115e59" radius={[0, 6, 6, 0]} barSize={20} background={{ fill: "#f1f5f9", radius: 6 }}>
                            <LabelList dataKey="sessions" position="right" fill="#115e59" fontSize={12} fontWeight={700} />
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default HBarChart;
