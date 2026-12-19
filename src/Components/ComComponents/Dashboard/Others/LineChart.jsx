import { LineChart as RLineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts";

const splitLabel = (name, max = 12) => {
    if (!name) return [""];
    const words = String(name).split(" ");
    const lines = [];
    let cur = words[0] || "";
    for (let i = 1; i < words.length; i++) {
        const next = `${cur} ${words[i]}`;
        if (next.length <= max) cur = next;
        else { lines.push(cur); cur = words[i]; }
    }
    lines.push(cur);
    return lines.slice(0, 2);
};

const XTick = ({ x, y, payload, index }) => {
    const lines = splitLabel(payload.value, 12);
    return (
        <g transform={`translate(${x},${y})`}>
            {lines.map((line, i) => (
                <text key={i} x={0} y={0} dy={14 + i * 12} textAnchor="middle" fill="#4b5563" fontSize={10} fontWeight={600}>
                    {index === 0 ? "0" : line}
                </text>
            ))}
        </g>
    );
};

const LineChart = ({ data }) => {
    const normalized = [
        { name: "", value: 0 },
        ...(data || [])
            .filter((item) => item && item.name)
            .map((item) => ({
                name: item.name,
                value: Array.isArray(item.sessions) ? (item.sessions[0] ?? 0) : (Number(item.sessions) || 0),
            })),
    ];

    if (!normalized.length) {
        return (
            <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
                <h3 className="md:text-lg font-semibold text-gray-800">Statistic of Mentoring</h3>
                <p className="text-sm text-gray-500 mt-4">No data available</p>
            </div>
        );
    }

    const maxValue = Math.max(1, ...normalized.map((d) => d.value));

    return (
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
            <div className="flex flex-col justify-start mb-4">
                <h3 className="md:text-lg font-semibold drop-shadow text-gray-800">Mentoring Activity Trend</h3>
                <p className="text-xs">Last 30 days overview</p>
            </div>
            <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                    <RLineChart data={normalized} margin={{ top: 20, right: 24, left: -10, bottom: 28 }}>
                        <defs>
                            <linearGradient id="lineStroke" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#0f766e" />
                                <stop offset="100%" stopColor="#14b8a6" />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff" />
                        <XAxis dataKey="name" tick={<XTick />} axisLine={{ stroke: "#e5e7eb" }} tickLine={false} interval={0} height={52} />
                        <YAxis
                            allowDecimals={false}
                            domain={[0, maxValue]}
                            tick={{ fill: "#6b7280", fontSize: 11, fontWeight: 600 }}
                            axisLine={false}
                            tickLine={false}
                            width={36}
                        />
                        <Tooltip
                            cursor={{ stroke: "#99f6e4", strokeDasharray: "4 4" }}
                            contentStyle={{
                                fontSize: 12,
                                fontWeight: 600,
                                backgroundColor: "#ffffff",
                                border: "1px solid #e5e7eb",
                                borderRadius: "0.375rem",
                                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                            }}
                            itemStyle={{ color: "#115e59" }}
                            labelStyle={{ color: "#374151" }}
                            formatter={(value) => [value, "Count"]}
                        />
                        <Line
                            type="monotone"
                            dataKey="value"
                            stroke="url(#lineStroke)"
                            strokeWidth={3}
                            dot={{ r: 4, fill: "#115e59", stroke: "#ffffff", strokeWidth: 2 }}
                            activeDot={{ r: 6, fill: "#0f766e", stroke: "#ccfbf1", strokeWidth: 2 }}
                        />
                    </RLineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default LineChart;
