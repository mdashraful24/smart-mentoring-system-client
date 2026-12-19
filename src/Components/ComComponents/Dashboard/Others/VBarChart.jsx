import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, LabelList } from "recharts";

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

const XTick = ({ x, y, payload }) => {
    const lines = splitLabel(payload.value, 12);
    return (
        <g transform={`translate(${x},${y})`}>
            {lines.map((line, i) => (
                <text key={i} x={0} y={0} dy={14 + i * 12} textAnchor="middle" fill="#4b5563" fontSize={10} fontWeight={600}>
                    {line}
                </text>
            ))}
        </g>
    );
};

const VBarChart = ({ data }) => {
    const labels = data?.labels || [];
    const values = data?.datasets?.[0]?.data || [];
    const items = labels
        .map((label, i) => ({ name: label, value: values[i] }))
        .filter((d) => d.name && String(d.name).trim() && typeof d.value === "number");

    if (!items.length) {
        return (
            <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
                <h3 className="md:text-lg font-semibold text-gray-800">Quantity of Mentoring</h3>
                <p className="text-sm text-gray-500 mt-4">No data available</p>
            </div>
        );
    }

    const maxValue = Math.max(1, ...items.map((d) => d.value));

    return (
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
            <div className="flex flex-col justify-start mb-4">
                <h3 className="md:text-lg font-semibold drop-shadow">Quantity of Mentoring</h3>
                <p className="text-xs">Last 30 days overview</p>
            </div>
            <div className="h-80 lg:h-96">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={items} margin={{ top: 24, right: 10, left: -10 }} barCategoryGap="22%">
                        <defs>
                            <linearGradient id="qtyBarGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#0f766e" stopOpacity={0.95} />
                                <stop offset="100%" stopColor="#115e59" stopOpacity={1} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff" /> {/* #eef2f7 */}
                        <XAxis dataKey="name" tick={<XTick />} axisLine={{ stroke: "#e5e7eb" }} tickLine={false} interval={0} height={52} />
                        <YAxis allowDecimals={false} domain={[0, maxValue]} tick={{ fill: "#6b7280", fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} width={36} />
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
                            itemStyle={{ color: "#115e59" }}
                            labelStyle={{ color: "#374151" }}
                            formatter={(value) => [value, "Count"]}
                        />
                        <Bar dataKey="value" fill="url(#qtyBarGradient)" radius={[10, 10, 0, 0]} maxBarSize={52} background={{ fill: "#f1f5f9", radius: 10 }}>
                            <LabelList dataKey="value" position="top" fill="#115e59" fontSize={12} fontWeight={700} formatter={(v) => (v > 0 ? v : "")} />
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default VBarChart;
