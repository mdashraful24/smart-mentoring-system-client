import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, LabelList, Tooltip } from "recharts";

const TinyLineChart = ({ data }) => {
    if (!data || data.length === 0) {
        return (
            <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
                <p>No data available for the chart</p>
            </div>
        );
    }

    // Filter out empty data points but keep the structure
    const chartData = data.filter(item => item.name !== '' && item.sessions !== 0);

    // Add a starting point at 0 with empty data
    const chartDataWithZero = [
        { name: '', sessions: 0 }, // Starting point at 0 (empty)
        ...chartData
    ];

    // Function to split long names into multiple lines
    const splitNameIntoLines = (name, maxLength = 10) => {
        if (!name) return [];
        if (name.length <= maxLength) return [name];

        const words = name.split(' ');
        const lines = [];
        let currentLine = words[0];

        for (let i = 1; i < words.length; i++) {
            if ((currentLine + ' ' + words[i]).length <= maxLength) {
                currentLine += ' ' + words[i];
            } else {
                lines.push(currentLine);
                currentLine = words[i];
            }
        }
        lines.push(currentLine);
        return lines;
    };

    // Custom label component to show both name and value
    const CustomizedLabel = (props) => {
        const { x, y, stroke, value, index } = props;

        // Don't show label for the first point (index 0) which is empty
        if (index === 0 || value === 0 || !value) return null;

        const name = chartDataWithZero[index]?.name;
        const nameLines = splitNameIntoLines(name);

        // Calculate dynamic height based on number of lines
        const lineHeight = 12;
        const totalHeight = nameLines.length * lineHeight + 20;

        return (
            <g>
                {/* Name lines */}
                {nameLines.map((line, lineIndex) => (
                    <text
                        key={lineIndex}
                        x={x}
                        y={y - totalHeight - 10 + (lineIndex * lineHeight)}
                        fill="#374151"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize={12}
                        fontWeight="bold"
                    >
                        {line}
                    </text>
                ))}

                {/* Value */}
                <text
                    x={x}
                    y={y - 24}
                    fill="#115e59"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={14}
                    fontWeight="bold"
                >
                    ({value})
                </text>
            </g>
        );
    };

    // Custom dot component with proper key prop
    const CustomDot = (props) => {
        const { cx, cy, index } = props;

        // Don't show dot for the first point (index 0)
        if (index === 0) return null;

        return <circle key={`dot-${index}`} cx={cx} cy={cy} r={6} fill="#115e59" />;
    };

    return (
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
            <div className="flex justify-between items-center mb-4 drop-shadow">
                <h3 className="md:text-lg font-semibold">Statistic of Mentoring</h3>
            </div>
            <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartDataWithZero} margin={{ top: 60, right: 30, bottom: 30, left: -20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis
                            dataKey="name"
                            fontSize={12}
                            fontWeight={'bold'}
                            tick={{ fill: '#6b7280' }}
                            axisLine={{ stroke: '#e5e7eb' }}
                            tickFormatter={(value, index) => index === 0 ? '' : index}
                            domain={[0, 'dataMax']}
                        />
                        <YAxis
                            fontSize={12}
                            fontWeight={'bold'}
                            tick={{ fill: '#6b7280' }}
                            axisLine={{ stroke: '#e5e7eb' }}
                        />
                        <Tooltip
                            contentStyle={{
                                fontSize: 12,
                                fontWeight: 600,
                                backgroundColor: '#ffffff',
                                border: '1px solid #e5e7eb',
                                borderRadius: '0.375rem',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                            }}
                            domain={[0, 'auto']}
                        />
                        <Line
                            type="monotone"
                            dataKey="sessions"
                            stroke="#115e59"
                            strokeWidth={2}
                            dot={<CustomDot />}
                            activeDot={false}
                        >
                            {/* Custom label that shows both name and value */}
                            <LabelList
                                dataKey="sessions"
                                content={<CustomizedLabel />}
                            />
                        </Line>
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default TinyLineChart;
