import { useEffect, useState } from "react";
import recommends from "../../../../data/ai-recommendations.json";
import useAuth from "../../../../Hooks/useAuth";

const AIRecommendations = () => {
    const { user } = useAuth();
    const [contributions, setContributions] = useState({});
    const [weeks, setWeeks] = useState([]);
    const [monthLabels, setMonthLabels] = useState([]);
    const [totalContributions, setTotalContributions] = useState(0);

    // Generate dates for the last year (365 days)
    const generateDateRange = () => {
        const dates = [];
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + 1); // Adds days

        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 49); // 48 days ago (48 because we include today)

        const current = new Date(startDate);

        while (current <= endDate) {
            const month = current.toLocaleDateString('en-US', { month: 'short' });
            const day = current.getDate();
            const weekDay = current.getDay();

            dates.push({
                date: current.toISOString().split('T')[0],
                display: `${month} ${day}`,
                month,
                day,
                weekDay,
                timestamp: current.getTime(),
                isPlaceholder: false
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
                    // This shouldn't happen with full year data, but just in case
                    const placeholderDate = new Date(sortedWeek[0].timestamp);
                    placeholderDate.setDate(placeholderDate.getDate() + (i - sortedWeek[0].weekDay));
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

    // Generate month labels for the heatmap
    const generateMonthLabels = (heatmapGrid) => {
        if (!heatmapGrid.length) return [];

        const monthMap = new Map();

        // Get unique months from the heatmap grid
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

        // Convert to array and sort by timestamp
        const months = Array.from(monthMap.values()).sort((a, b) => a.timestamp - b.timestamp);

        // Return month labels (like "Jan", "Feb", etc.)
        return months.map(monthObj => monthObj.month);
    };

    // Count recommendations by date from JSON data for the current mentor
    const countRecommendationsByDate = () => {
        const counts = {};
        let total = 0;

        // Filter recommendations for the current logged-in mentor
        const mentorRecommendations = recommends.recommendations.filter(
            rec => rec.mentorId === user?.user_id
        );

        // Count recommendations for each date
        mentorRecommendations.forEach(rec => {
            const date = rec.date;
            counts[date] = (counts[date] || 0) + 1;
            total++;
        });

        return { counts, total };
    };

    useEffect(() => {
        const generateContributions = () => {
            if (!user?.user_id) return;

            const { counts: contribData, total } = countRecommendationsByDate();
            const dates = generateDateRange();

            setContributions(contribData);
            setTotalContributions(total);

            // Full week day names for y-axis (always show all 7 days)
            const weekDays = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
            setWeeks(weekDays);

            // Generate the heatmap grid first, then generate month labels from it
            const heatmapGrid = groupDatesByWeek(dates);
            const labels = generateMonthLabels(heatmapGrid);
            setMonthLabels(labels);
        };

        generateContributions();
    }, [user]);

    const getColorIntensity = (count) => {
        if (count === 0) return 'bg-gray-100';
        if (count === 1) return 'bg-green-200';
        if (count === 2) return 'bg-green-300';
        if (count === 3) return 'bg-green-400';
        return 'bg-green-500';
    };

    const getTooltipText = (date, count) => {
        const formattedDate = new Date(date).toLocaleDateString('en-US', {
            // weekday: 'long',
            month: 'long',
            day: 'numeric',
            // year: 'numeric'
        });

        if (count === 0) {
            return `No recommendations on ${formattedDate}`;
        } else if (count === 1) {
            return `1 recommendation on ${formattedDate}`;
        } else {
            return `${count} recommendations on ${formattedDate}.`;
        }
    };

    // Generate the heatmap grid data (weeks as columns, days as rows)
    const generateHeatmapGrid = () => {
        const dates = generateDateRange();
        return groupDatesByWeek(dates);
    };

    const heatmapGrid = generateHeatmapGrid();

    // Show loading or no data message if user is not logged in or has no data
    if (!user?.user_id) {
        return (
            <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
                <div className="text-center py-8">
                    <p className="text-gray-500">Please log in to view your recommendations activity.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
            <div className="flex justify-between gap-3 mb-6 break-all">
                <div>
                    <h3 className="md:text-lg font-semibold">SMS Recommendations Activity</h3>
                    <p className="text-sm">Visualization of your daily AI-generated recommendations</p>
                </div>
                <div className="text-right">
                    <p><strong>{totalContributions}</strong> recommendations in the last year</p>
                </div>
            </div>

            <div className="flex items-start">
                {/* Y-axis labels */}
                <div className="flex flex-col gap-y-[0.28rem] justify-evenly mr-3 h-[114px] mt-5">
                    {weeks.map((day) => (
                        <div key={day} className="text-sm h-4 w-8 flex items-center justify-end font-medium drop-shadow">
                            {day}
                        </div>
                    ))}
                </div>

                <div className="flex-1 overflow-hidden">
                    {/* X-axis labels */}
                    <div className="flex mb-1 min-w-max gap-x-8 pl-1">
                        {monthLabels.map((label, index) => (
                            <div key={`${label}-${index}`} className="text-sm font-medium drop-shadow min-w-[30px]">
                                {label}
                            </div>
                        ))}
                    </div>

                    {/* Heatmap grid */}
                    <div className="overflow-x-auto pb-2">
                        <div className="flex gap-1 min-w-max">
                            {heatmapGrid.map((week, weekIndex) => (
                                <div key={weekIndex} className="flex flex-col gap-1">
                                    {week.map((dateObj, dayIndex) => {
                                        const count = contributions[dateObj.date] || 0;
                                        return (
                                            <div
                                                key={dateObj.date}
                                                className={`w-4 h-4 ${getColorIntensity(count)} rounded-sm relative group transition-all duration-200 hover:scale-105 hover:shadow-lg hover:z-10 ${dateObj.isPlaceholder ? 'opacity-0' : 'cursor-pointer'}`}
                                                title={getTooltipText(dateObj.date, count)}
                                            />
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Legend */}
            <div className="flex justify-center md:justify-end mt-5 gap-6 font-medium border-t border-gray-200 pt-5">
                {/* Legend container */}
                <div className="flex items-center gap-4">
                    {/* Each legend item */}
                    {[
                        { color: 'bg-gray-100 border border-gray-200', label: '0', title: 'No recommendations' },
                        { color: 'bg-green-200', label: '1-5', title: 'Low recommendations' },
                        { color: 'bg-green-400', label: '5-10', title: 'Moderate recommendations' },
                        { color: 'bg-green-600', label: '10-15', title: 'High recommendations' },
                        { color: 'bg-green-800', label: '15-25+', title: 'Very high recommendations' },
                    ].map((item, index) => (
                        <div key={index} className="flex flex-col items-center gap-1" title={item.title}>
                            <div
                                className={`w-3 h-3 md:w-3.5 md:h-3.5 lg:w-4 lg:h-4 ${item.color} rounded-sm transition-all duration-200 hover:scale-110 hover:shadow-sm cursor-pointer drop-shadow-md`}
                            ></div>
                            <span className="text-[0.8rem] drop-shadow">{item.label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Usage guidance */}
            <div className="text-sm text-center font-medium mt-3">
                Hover over squares to see details
            </div>
        </div>
    );
};

export default AIRecommendations;







// // Reserve code
// import { useEffect, useState } from "react";

// const AIRecommendations = () => {
//     const [contributions, setContributions] = useState({});
//     const [weeks, setWeeks] = useState([]);
//     const [monthLabels, setMonthLabels] = useState([]);
//     const [totalContributions, setTotalContributions] = useState(0);

//     // Generate dates for the last 17 weeks
//     const generateDateRange = () => {
//         const dates = [];
//         const today = new Date();

//         // Start from 16 weeks ago
//         const startDate = new Date(today);
//         startDate.setDate(today.getDate() - (16 * 7));

//         const current = new Date(startDate);

//         while (current <= today) {
//             const month = current.toLocaleDateString('en-US', { month: 'short' });
//             const day = current.getDate();
//             const weekDay = current.getDay();

//             dates.push({
//                 date: current.toISOString().split('T')[0],
//                 display: `${month} ${day}`,
//                 month,
//                 day,
//                 weekDay,
//                 timestamp: current.getTime()
//             });

//             current.setDate(current.getDate() + 1);
//         }

//         return dates;
//     };

//     // Group dates by week (each column represents a week)
//     const groupDatesByWeek = (dates) => {
//         const weeksMap = new Map();

//         dates.forEach(dateObj => {
//             // Create a week key based on the date
//             const weekStart = new Date(dateObj.timestamp);
//             weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of week (Sunday)

//             const weekKey = weekStart.toISOString().split('T')[0];

//             if (!weeksMap.has(weekKey)) {
//                 weeksMap.set(weekKey, []);
//             }
//             weeksMap.get(weekKey).push(dateObj);
//         });

//         // Sort each week's days from Sunday to Saturday and ensure exactly 7 days per week
//         const weeksArray = Array.from(weeksMap.values()).map(week => {
//             // Sort by day of week (0=Sunday to 6=Saturday)
//             const sortedWeek = week.sort((a, b) => a.weekDay - b.weekDay);

//             // Ensure we have exactly 7 days (Sunday to Saturday)
//             const fullWeek = [];

//             for (let i = 0; i < 7; i++) {
//                 const dayInWeek = sortedWeek.find(day => day.weekDay === i);
//                 if (dayInWeek) {
//                     fullWeek.push(dayInWeek);
//                 } else {
//                     // Create a placeholder for missing days
//                     const lastDate = sortedWeek[sortedWeek.length - 1];
//                     const placeholderDate = new Date(lastDate.timestamp);
//                     placeholderDate.setDate(placeholderDate.getDate() + (i - lastDate.weekDay));
//                     fullWeek.push({
//                         date: placeholderDate.toISOString().split('T')[0],
//                         display: `${placeholderDate.toLocaleDateString('en-US', { month: 'short' })} ${placeholderDate.getDate()}`,
//                         month: placeholderDate.toLocaleDateString('en-US', { month: 'short' }),
//                         day: placeholderDate.getDate(),
//                         weekDay: i,
//                         timestamp: placeholderDate.getTime(),
//                         isPlaceholder: true
//                     });
//                 }
//             }

//             return fullWeek;
//         });

//         return weeksArray.sort((a, b) => a[0].timestamp - b[0].timestamp);
//     };

//     // Generate month labels with dates (like "Sep 2")
//     const generateMonthLabels = (heatmapGrid) => {
//         if (!heatmapGrid.length) return [];

//         // Create a map to store the first occurrence of each month with its date
//         const monthMap = new Map();

//         // Iterate through all weeks and days to find the first occurrence of each month
//         heatmapGrid.forEach(week => {
//             week.forEach(dayObj => {
//                 if (!dayObj.isPlaceholder) {
//                     const monthKey = dayObj.month;
//                     if (!monthMap.has(monthKey)) {
//                         monthMap.set(monthKey, dayObj);
//                     }
//                 }
//             });
//         });

//         return Array.from(monthMap.values())
//             .sort((a, b) => a.timestamp - b.timestamp)
//             .map(monthObj => monthObj.display);
//     };

//     useEffect(() => {
//         const generateContributions = () => {
//             const dates = generateDateRange();
//             const contribData = {};
//             let total = 0;

//             // Generate mock contributions for each date
//             dates.forEach(dateObj => {
//                 // Random contributions between 0-20
//                 const count = Math.floor(Math.random() * 21);
//                 contribData[dateObj.date] = count;
//                 total += count;
//             });

//             setContributions(contribData);
//             setTotalContributions(total);

//             // Full week day names for y-axis (always show all 7 days)
//             const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
//             setWeeks(weekDays);

//             // Generate the heatmap grid first, then generate month labels from it
//             const heatmapGrid = groupDatesByWeek(dates);
//             const labels = generateMonthLabels(heatmapGrid);
//             setMonthLabels(labels);
//         };

//         generateContributions();
//     }, []);

//     const getColorIntensity = (count) => {
//         if (count === 0) return 'bg-gray-100';
//         if (count < 5) return 'bg-green-200';
//         if (count < 10) return 'bg-green-400';
//         if (count < 15) return 'bg-green-600';
//         return 'bg-green-800';
//     };

//     const getTooltipText = (date, count) => {
//         const formattedDate = new Date(date).toLocaleDateString('en-US', {
//             // weekday: 'long',
//             month: 'long',
//             day: 'numeric',
//             // year: 'numeric'
//         });
//         return `${count} recommendations on ${formattedDate}`;
//     };

//     // Generate the heatmap grid data (weeks as columns, days as rows)
//     const generateHeatmapGrid = () => {
//         const dates = generateDateRange();
//         return groupDatesByWeek(dates);
//     };

//     const heatmapGrid = generateHeatmapGrid();

//     return (
//         <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
//             <div className="flex justify-between gap-3 mb-6 break-all">
//                 <div>
//                     <h3 className="md:text-lg font-semibold">SMS Recommendations Activity</h3>
//                     <p className="text-sm">Visualization of daily AI-generated recommendations</p>
//                 </div>
//                 <div className="text-right">
//                     <p><strong>{totalContributions}</strong> recommendations in the last year</p>
//                 </div>
//             </div>

//             <div className="flex items-start">
//                 {/* Y-axis labels */}
//                 <div className="flex flex-col gap-y-1 justify-evenly mr-3 h-[114px] mt-5">
//                     {weeks.map((day) => (
//                         <div key={day} className="text-sm h-4 w-8 flex items-center justify-end font-medium drop-shadow">
//                             {day}
//                         </div>
//                     ))}
//                 </div>

//                 <div className="flex-1 overflow-hidden">
//                     {/* X-axis labels */}
//                     <div className="flex justify-between mb-1 min-w-max gap-2">
//                         {monthLabels.map((label, index) => (
//                             <div key={`${label}-${index}`} className="text-sm font-medium drop-shadow">
//                                 {label}
//                             </div>
//                         ))}
//                     </div>

//                     {/* Heatmap grid */}
//                     <div className="overflow-x-auto pb-2">
//                         <div className="flex gap-1 min-w-max">
//                             {heatmapGrid.map((week, weekIndex) => (
//                                 <div key={weekIndex} className="flex flex-col gap-[0.34rem]">
//                                     {week.map((dateObj, dayIndex) => {
//                                         const count = contributions[dateObj.date] || 0;
//                                         return (
//                                             <div
//                                                 key={dateObj.date}
//                                                 className={`w-3.5 h-3.5 ${getColorIntensity(count)} rounded-sm relative group transition-all duration-200 hover:scale-110 hover:shadow-sm ${dateObj.isPlaceholder ? 'opacity-20' : 'cursor-pointer'}`}
//                                                 title={getTooltipText(dateObj.date, count)}
//                                             />
//                                         );
//                                     })}
//                                 </div>
//                             ))}
//                         </div>
//                     </div>
//                 </div>
//             </div>

//             {/* Legend */}
//             <div className="flex justify-center md:justify-end mt-5 gap-6 font-medium border-t border-gray-200 pt-5">
//                 {/* Legend container */}
//                 <div className="flex items-center gap-4">
//                     {/* Each legend item */}
//                     {[
//                         { color: 'bg-gray-100 border border-gray-200', label: '0', title: 'No recommendations' },
//                         { color: 'bg-green-200', label: '1-5', title: 'Low recommendations' },
//                         { color: 'bg-green-400', label: '5-10', title: 'Moderate recommendations' },
//                         { color: 'bg-green-600', label: '10-15', title: 'High recommendations' },
//                         { color: 'bg-green-800', label: '15-25+', title: 'Very high recommendations' },
//                     ].map((item, index) => (
//                         <div key={index} className="flex flex-col items-center gap-1" title={item.title}>
//                             <div
//                                 className={`w-3 h-3 md:w-3.5 md:h-3.5 lg:w-4 lg:h-4 ${item.color} rounded-sm transition-all duration-200 hover:scale-110 hover:shadow-sm cursor-pointer drop-shadow-md`}
//                             ></div>
//                             <span className="text-[0.8rem] drop-shadow">{item.label}</span>
//                         </div>
//                     ))}
//                 </div>
//             </div>

//             {/* Usage guidance */}
//             <div className="text-sm text-center font-medium mt-3">
//                 Hover over squares to see details
//             </div>
//         </div>
//     );
// };

// export default AIRecommendations;
