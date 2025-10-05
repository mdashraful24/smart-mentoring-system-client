import { useEffect, useState } from "react";

const AIRecommendations = () => {
    const [contributions, setContributions] = useState({});
    const [weeks, setWeeks] = useState([]);
    const [monthLabels, setMonthLabels] = useState([]);
    const [totalContributions, setTotalContributions] = useState(0);

    // Generate dates for the last 17 weeks
    const generateDateRange = () => {
        const dates = [];
        const today = new Date();

        // Start from 16 weeks ago (fixed from 100 weeks to 16 weeks)
        const startDate = new Date(today);
        startDate.setDate(today.getDate() - (110 * 7));

        const current = new Date(startDate);

        while (current <= today) {
            const month = current.toLocaleDateString('en-US', { month: 'short' });
            const day = current.getDate();
            const weekDay = current.getDay();

            dates.push({
                date: current.toISOString().split('T')[0],
                display: `${month} ${day}`,
                month,
                day,
                weekDay,
                timestamp: current.getTime()
            });

            current.setDate(current.getDate() + 1);
        }

        return dates;
    };

    // Group dates by week (each column represents a week)
    const groupDatesByWeek = (dates) => {
        const weeksMap = new Map();

        dates.forEach(dateObj => {
            // Create a week key based on the date
            const weekStart = new Date(dateObj.timestamp);
            weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of week (Sunday)
            const weekKey = weekStart.toISOString().split('T')[0];

            if (!weeksMap.has(weekKey)) {
                weeksMap.set(weekKey, []);
            }
            weeksMap.get(weekKey).push(dateObj);
        });

        // Sort each week's days from Sunday to Saturday and ensure exactly 7 days per week
        const weeksArray = Array.from(weeksMap.values()).map(week => {
            // Sort by day of week (0=Sunday to 6=Saturday)
            const sortedWeek = week.sort((a, b) => a.weekDay - b.weekDay);

            // Ensure we have exactly 7 days (Sunday to Saturday)
            const fullWeek = [];
            for (let i = 0; i < 7; i++) {
                const dayInWeek = sortedWeek.find(day => day.weekDay === i);
                if (dayInWeek) {
                    fullWeek.push(dayInWeek);
                } else {
                    // Create a placeholder for missing days
                    const lastDate = sortedWeek[sortedWeek.length - 1];
                    const placeholderDate = new Date(lastDate.timestamp);
                    placeholderDate.setDate(placeholderDate.getDate() + (i - lastDate.weekDay));
                    fullWeek.push({
                        date: placeholderDate.toISOString().split('T')[0],
                        display: `${placeholderDate.toLocaleDateString('en-US', { month: 'short' })} ${placeholderDate.getDate()}`,
                        month: placeholderDate.toLocaleDateString('en-US', { month: 'short' }),
                        day: placeholderDate.getDate(),
                        weekDay: i,
                        timestamp: placeholderDate.getTime(),
                        isPlaceholder: true
                    });
                }
            }

            return fullWeek;
        });

        return weeksArray.sort((a, b) => a[0].timestamp - b[0].timestamp);
    };

    // Generate month labels with dates (like "Sep 2")
    const generateMonthLabels = (heatmapGrid) => {
        if (!heatmapGrid.length) return [];

        const labels = [];

        // Create a map to store the first occurrence of each month with its date
        const monthMap = new Map();

        // Iterate through all weeks and days to find the first occurrence of each month
        heatmapGrid.forEach(week => {
            week.forEach(dayObj => {
                if (!dayObj.isPlaceholder) {
                    const monthKey = dayObj.month;
                    if (!monthMap.has(monthKey)) {
                        monthMap.set(monthKey, dayObj);
                    }
                }
            });
        });

        // Convert the map to an array and sort by timestamp
        const sortedMonths = Array.from(monthMap.values())
            .sort((a, b) => a.timestamp - b.timestamp)
            .map(monthObj => monthObj.display);

        return sortedMonths;
    };

    useEffect(() => {
        const generateContributions = () => {
            const dates = generateDateRange();
            const contribData = {};
            let total = 0;

            // Generate mock contributions for each date
            dates.forEach(dateObj => {
                // Random contributions between 0-20
                const count = Math.floor(Math.random() * 21);
                contribData[dateObj.date] = count;
                total += count;
            });

            setContributions(contribData);
            setTotalContributions(total);

            // Full week day names for y-axis (always show all 7 days)
            const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            setWeeks(weekDays);

            // Generate the heatmap grid first, then generate month labels from it
            const heatmapGrid = groupDatesByWeek(dates);
            const labels = generateMonthLabels(heatmapGrid);
            setMonthLabels(labels);
        };

        generateContributions();
    }, []);

    const getColorIntensity = (count) => {
        if (count === 0) return 'bg-gray-100';
        if (count < 5) return 'bg-green-200';
        if (count < 10) return 'bg-green-400';
        if (count < 15) return 'bg-green-600';
        return 'bg-green-800';
    };

    const getTooltipText = (date, count) => {
        const formattedDate = new Date(date).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
        });
        return `${count} recommendations on ${formattedDate}`;
    };

    // Generate the heatmap grid data (weeks as columns, days as rows)
    const generateHeatmapGrid = () => {
        const dates = generateDateRange();
        return groupDatesByWeek(dates);
    };

    const heatmapGrid = generateHeatmapGrid();

    return (
        <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4 md:p-6">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold">SMS Recommendations Heatmap</h3>
                {/* <span className="text-sm text-gray-600">Total: {totalContributions} recommendations</span> */}
            </div>

            <div className="flex items-start">
                {/* Week day labels on y-axis (left side) - show all 7 days */}
                <div className="flex flex-col justify-between mr-3 h-[114px] mt-4">
                    {weeks.map((day) => (
                        <div key={day} className="text-xs h-4 w-8 flex items-center justify-end font-medium">
                            {day}
                        </div>
                    ))}
                </div>

                <div className="flex-1 overflow-hidden">
                    {/* Month labels on x-axis (top) */}
                    <div className="flex justify-between mb-1 min-w-max gap-2">
                        {monthLabels.map((label, index) => (
                            <div key={`${label}-${index}`} className="text-xs font-medium">
                                {label}
                            </div>
                        ))}
                    </div>

                    {/* Scrollable container for heatmap */}
                    <div className="overflow-x-auto pb-2">
                        <div className="flex gap-1 min-w-max">
                            {heatmapGrid.map((week, weekIndex) => (
                                <div key={weekIndex} className="flex flex-col gap-1">
                                    {week.map((dateObj, dayIndex) => {
                                        const count = contributions[dateObj.date] || 0;
                                        return (
                                            <div
                                                key={dateObj.date}
                                                // // default tooltip
                                                className={`w-3 h-3 ${getColorIntensity(count)} rounded-sm relative group transition-all duration-200 hover:scale-110 ${dateObj.isPlaceholder ? 'opacity-30' : ''}`}
                                                title={getTooltipText(dateObj.date, count)}

                                            // className={`w-3 h-3 ${getColorIntensity(count)} rounded-sm relative group ${dateObj.isPlaceholder ? 'opacity-30' : ''}`}
                                            >
                                                {/* Custom Tooltip */}
                                                {/* <div className="absolute bottom-full left-6 transform -translate-x-1/2 mb-2 bg-gray-900 text-white text-xs rounded p-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 whitespace-nowrap pointer-events-none">
                                                    {getTooltipText(dateObj.date, count)}
                                                </div> */}
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Legend */}
            <div className="flex items-center justify-end gap-3 mt-4 font-medium">
                <span className="text-xs">Less</span>
                <div className="flex gap-1">
                    <div className="w-4 h-4 bg-gray-100 rounded-sm border border-gray-200"></div>
                    <div className="w-4 h-4 bg-green-200 rounded-sm border border-gray-200"></div>
                    <div className="w-4 h-4 bg-green-400 rounded-sm border border-gray-200"></div>
                    <div className="w-4 h-4 bg-green-600 rounded-sm border border-gray-200"></div>
                    <div className="w-4 h-4 bg-green-800 rounded-sm border border-gray-200"></div>
                </div>
                <span className="text-xs">More</span>
            </div>

            {/* Instructions */}
            <div className="text-xs mt-3 text-center font-medium">
                Hover over squares to see details
            </div>
        </div>
    );
};

export default AIRecommendations;
