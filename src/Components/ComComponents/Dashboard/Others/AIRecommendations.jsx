import { useEffect, useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
import useAuth from "../../../../Hooks/useAuth";
import { format, subDays, addDays, startOfWeek, eachDayOfInterval } from 'date-fns';

const AIRecommendations = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [heatmapContainer, setHeatmapContainer] = useState(null);

    // Fetch AI recommendations data using useQuery
    const { data: recommendationsData, isLoading: queryLoading, error: queryError } = useQuery({
        queryKey: ['aiRecommendations', user?.user_id],
        queryFn: async () => {
            const res = await axiosSecure.get(`/ai-recommendations/mentor/${user.user_id}/heatmap-data`);
            return res.data;
        },
        enabled: !!user?.user_id,
    });

    // Get the first recommendation date across all years
    const firstRecommendationDate = useMemo(() => {
        if (!recommendationsData?.data?.recommendations?.length) {
            return null;
        }

        try {
            const dates = recommendationsData.data.recommendations
                .map(rec => new Date(rec.generated_at))
                .filter(date => !isNaN(date.getTime()))
                .sort((a, b) => a - b);

            return dates.length > 0 ? dates[0] : null;
        } catch (error) {
            console.error("Error parsing recommendation dates:", error);
            return null;
        }
    }, [recommendationsData]);

    // Get available years - based on first recommendation date
    const availableYears = useMemo(() => {
        if (!user?.user_id) {
            return [new Date().getFullYear()];
        }

        const currentYear = new Date().getFullYear();

        // If no recommendations at all, just show current year
        if (!firstRecommendationDate) {
            return [currentYear];
        }

        const firstYear = firstRecommendationDate.getFullYear();
        const years = [];

        // Generate years from first recommendation year to current year
        for (let year = currentYear; year >= firstYear; year--) {
            years.push(year);
        }

        // Limit to maximum 4 most recent years
        return years.slice(0, 4);
    }, [recommendationsData, user, firstRecommendationDate]);

    // Generate dates for the selected year - ALWAYS generate timeline
    const generateDateRange = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const today = new Date();

        let startDate;
        let endDate;

        if (selectedYear === currentYear) {
            // For current year: Always show from Jan 1 to today
            // Or if you want to show exactly 365 days: startDate = subDays(today, 364);
            // Let's show Jan 1 to today for consistency
            startDate = new Date(selectedYear, 0, 1); // Jan 1 of selected year
            endDate = today;
        } else {
            // For past years: Always show full year Jan 1 to Dec 31
            startDate = new Date(selectedYear, 0, 1); // Jan 1
            endDate = new Date(selectedYear, 11, 31); // Dec 31

            // If somehow selected year is future, limit to today
            if (endDate > today) {
                endDate = today;
            }
        }

        // Ensure start date is not after end date
        if (startDate > endDate) {
            // If start date is after end date (e.g., selecting future year), adjust
            startDate = endDate;
        }

        // Always generate the date range regardless of data
        return eachDayOfInterval({ start: startDate, end: endDate }).map(date => ({
            date: format(date, 'yyyy-MM-dd'),
            display: format(date, 'MMM d'),
            month: format(date, 'MMM'),
            day: date.getDate(),
            weekDay: date.getDay(),
            timestamp: date.getTime(),
            isPlaceholder: false,
            year: date.getFullYear()
        }));
    }, [selectedYear]);

    // Count recommendations by date
    const contributions = useMemo(() => {
        const counts = {};
        if (recommendationsData?.data?.recommendations) {
            const mentorRecommendations = recommendationsData.data.recommendations.filter(
                rec => new Date(rec.generated_at).getFullYear() === selectedYear
            );

            mentorRecommendations.forEach(rec => {
                const date = format(new Date(rec.generated_at), 'yyyy-MM-dd');
                counts[date] = (counts[date] || 0) + 1;
            });
        }
        return counts;
    }, [recommendationsData, selectedYear]);

    // Calculate total contributions
    const totalContributions = useMemo(() => {
        return Object.values(contributions).reduce((sum, count) => sum + count, 0);
    }, [contributions]);

    // Group dates by week - ALWAYS generate grid
    const heatmapGrid = useMemo(() => {
        if (generateDateRange.length === 0) {
            return [];
        }

        const weeksMap = new Map();

        generateDateRange.forEach(dateObj => {
            const weekStart = startOfWeek(new Date(dateObj.timestamp), { weekStartsOn: 6 });
            const weekKey = format(weekStart, 'yyyy-MM-dd');

            if (!weeksMap.has(weekKey)) {
                weeksMap.set(weekKey, []);
            }
            weeksMap.get(weekKey).push(dateObj);
        });

        // Sort each week's days from Saturday to Friday and ensure exactly 7 days per week
        const weeksArray = Array.from(weeksMap.values()).map(week => {
            // Sort by day of week
            const sortedWeek = week.sort((a, b) => {
                // Map days to new order: Saturday=0, Sunday=1, Monday=2, ..., Friday=6
                const aDay = (a.weekDay + 1) % 7;
                const bDay = (b.weekDay + 1) % 7;
                return aDay - bDay;
            });

            // Ensure we have exactly 7 days (Saturday to Friday)
            const fullWeek = [];

            for (let i = 0; i < 7; i++) {
                // Convert back to actual day of week: 0=Saturday, 1=Sunday, 2=Monday, ..., 6=Friday
                const targetDayOfWeek = (i + 6) % 7;
                const dayInWeek = sortedWeek.find(day => day.weekDay === targetDayOfWeek);

                if (dayInWeek) {
                    fullWeek.push(dayInWeek);
                } else {
                    // Create placeholder date
                    const weekStartDate = new Date(sortedWeek[0].timestamp);
                    // Calculate the target date for this position in the week
                    const daysToAdd = (targetDayOfWeek - sortedWeek[0].weekDay + 7) % 7;
                    const placeholderDate = addDays(weekStartDate, daysToAdd);
                    fullWeek.push({
                        date: format(placeholderDate, 'yyyy-MM-dd'),
                        display: format(placeholderDate, 'MMM d'),
                        month: format(placeholderDate, 'MMM'),
                        day: placeholderDate.getDate(),
                        weekDay: targetDayOfWeek,
                        timestamp: placeholderDate.getTime(),
                        isPlaceholder: true,
                        year: placeholderDate.getFullYear()
                    });
                }
            }

            return fullWeek;
        });

        return weeksArray.sort((a, b) => a[0].timestamp - b[0].timestamp);
    }, [generateDateRange]);

    // Generate month labels - ALWAYS generate labels
    const monthLabels = useMemo(() => {
        if (!heatmapGrid.length) return [];

        const labels = Array(heatmapGrid.length).fill('');
        const seenMonths = new Set();

        heatmapGrid.forEach((week, weekIndex) => {
            // Find the first non-placeholder day in the week
            const firstRealDay = week.find(day => !day.isPlaceholder);
            if (firstRealDay) {
                const month = firstRealDay.month;
                const monthKey = `${firstRealDay.year}-${month}`;

                // If we haven't seen this month yet, mark it
                if (!seenMonths.has(monthKey)) {
                    seenMonths.add(monthKey);
                    labels[weekIndex] = month;
                }
            }
        });

        return labels;
    }, [heatmapGrid]);

    // Week days for y-axis
    const weeks = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

    // Check if a year has any data
    const hasYearData = (year) => {
        if (!user?.user_id || !recommendationsData?.data?.recommendations) return false;

        // For years before first recommendation, return false
        if (firstRecommendationDate && year < firstRecommendationDate.getFullYear()) {
            return false;
        }

        const mentorRecommendations = recommendationsData.data.recommendations.filter(
            rec => new Date(rec.generated_at).getFullYear() === year
        );
        return mentorRecommendations.length > 0;
    };

    // Scroll heatmap to show today
    const scrollToToday = () => {
        if (heatmapContainer) {
            heatmapContainer.scrollLeft = heatmapContainer.scrollWidth;
        }
    };

    // Scroll to today when heatmap container is available and on medium/small screens
    useEffect(() => {
        const handleResize = () => {
            // Check if screen width is medium or small (less than 1024px)
            if (window.innerWidth < 1024) {
                setTimeout(scrollToToday, 100);
            }
        };

        // Initial scroll
        handleResize();

        // Add resize listener
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [heatmapContainer, selectedYear]);

    const getColorIntensity = (count) => {
        if (count === 0) return 'bg-gray-100';
        if (count <= 5) return 'bg-green-200';
        if (count <= 10) return 'bg-green-400';
        if (count <= 15) return 'bg-green-600';
        return 'bg-green-800';
    };

    const getTooltipText = (date, count) => {
        const formattedDate = format(new Date(date), 'MMMM d, yyyy');

        if (count === 0) {
            return `No recommendations on ${formattedDate}`;
        } else if (count === 1) {
            return `1 recommendation on ${formattedDate}`;
        } else {
            return `${count} recommendations on ${formattedDate}`;
        }
    };

    // Handle year selection - only allow clicking on different years
    const handleYearSelect = (year) => {
        if (year !== selectedYear) {
            setSelectedYear(year);
        }
    };

    // Show error state if query fails
    if (queryError) {
        return (
            <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
                <div className="text-center py-8">
                    <p className="text-red-500">Error loading recommendations data. Please try again later.</p>
                </div>
            </div>
        );
    }

    // Show loading or no data message if user is not logged in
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
            <div className="mb-3 md:mb-5 drop-shadow">
                <div>
                    <h3 className="md:text-lg font-semibold">SMS Recommendations Activity</h3>
                    <div className="md:flex justify-between items-center gap-3">
                        <p className="text-sm">Visualization of your daily AI-generated recommendations</p>
                        <div className="flex items-center gap-4">
                            <p><strong>{totalContributions}</strong> recommendations in {selectedYear}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row justify-between lg:justify-center gap-4 lg:gap-10">
                {/* Heatmap container - ALWAYS SHOW TIMELINE */}
                {queryLoading ? (
                    // Loading state
                    <div className="w-full max-w-7xl">
                        <div className="flex items-start">
                            {/* Y-axis labels */}
                            <div className="flex flex-col gap-y-[0.43rem] justify-evenly mr-1.5 mt-5">
                                {weeks.map((day) => (
                                    <div key={day} className="text-sm h-4 w-8 flex items-center justify-end font-medium drop-shadow">
                                        {day}
                                    </div>
                                ))}
                            </div>

                            <div className="flex-1 overflow-hidden">
                                <div className="overflow-x-auto">
                                    <div className="min-w-max">
                                        {/* X-axis labels loading */}
                                        <div className="flex mb-1 pl-1">
                                            {Array.from({ length: 52 }).map((_, index) => (
                                                <div key={index} className="text-sm font-medium drop-shadow min-w-[1.45rem] flex-shrink-0">
                                                    {index % 4 === 0 ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Math.floor(index / 4)] : ''}
                                                </div>
                                            ))}
                                        </div>

                                        {/* Heatmap grid loading */}
                                        <div className="flex gap-1.5 min-w-max pl-1 pr-1 pb-1">
                                            {Array.from({ length: 52 }).map((_, weekIndex) => (
                                                <div key={weekIndex} className="flex flex-col gap-1.5 drop-shadow">
                                                    {Array.from({ length: 7 }).map((_, dayIndex) => (
                                                        <div key={dayIndex} className="w-4 h-4 bg-gray-100 rounded-sm animate-pulse" />
                                                    ))}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Loading message */}
                        <div className="block lg:hidden text-center mt-1 text-sm">
                            Loading recommendations data...
                        </div>
                    </div>
                ) : (
                    // ALWAYS show heatmap (even with no data)
                    <div className="w-full max-w-7xl">
                        <div className="flex items-start">
                            {/* Y-axis labels */}
                            <div className="flex flex-col gap-y-[0.43rem] justify-evenly mr-1.5 mt-5">
                                {weeks.map((day) => (
                                    <div key={day} className="text-sm h-4 w-8 flex items-center justify-end font-medium drop-shadow">
                                        {day}
                                    </div>
                                ))}
                            </div>

                            <div className="flex-1 overflow-hidden">
                                <div ref={setHeatmapContainer} className="overflow-x-auto">
                                    <div className="min-w-max">
                                        {/* X-axis labels */}
                                        <div className="flex mb-1 pl-1">
                                            {monthLabels.map((label, index) => (
                                                <div
                                                    key={`${label}-${index}`}
                                                    className="text-sm font-medium drop-shadow min-w-[1.3rem] flex-shrink-0"
                                                    style={{ minWidth: '1.3rem' }}
                                                >
                                                    {label}
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex gap-1.5 min-w-max pl-1 pr-1 pb-1">
                                            {heatmapGrid.map((week, weekIndex) => (
                                                <div key={weekIndex} className="flex flex-col gap-1.5 drop-shadow">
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
                        </div>

                        {/* No data message if needed */}
                        {/* {recommendationsData && totalContributions === 0 && (
                            <div className="mt-4 max-w-md mx-auto text-sm text-red-800 text-center p-2 bg-red-100 rounded-lg customized-shadow">
                                <p className="drop-shadow">
                                    No recommendations found for {selectedYear}. <br />
                                    {selectedYear === new Date().getFullYear() ?
                                        " Start generating AI recommendations to see your activity!" :
                                        " This year doesn't have any recommendation data."
                                    }
                                </p>
                            </div>
                        )} */}

                        {/* Scroll indicator for mobile */}
                        {heatmapGrid.length > 0 && (
                            <div className="lg:hidden flex justify-center items-center gap-2 mt-1 text-xs font-medium">
                                <span>← Scroll to see older dates</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Year Selector */}
                <div className="w-full max-w-full lg:w-0 flex lg:flex-col justify-between lg:justify-start items-center gap-2 drop-shadow">
                    <div className="text-sm font-semibold truncate">Select Year</div>
                    <div className="flex lg:flex-col gap-2 md:gap-x-4 lg:gap-2.5">
                        {availableYears.map(year => {
                            const hasData = hasYearData(year);
                            const isCurrentYear = year === new Date().getFullYear();
                            const isSelected = year === selectedYear;

                            return (
                                <button
                                    key={year}
                                    onClick={() => handleYearSelect(year)}
                                    className={`px-3 py-1 text-sm font-medium rounded-md transition-all duration-200 ${isSelected
                                        ? 'bg-green-600 text-white customized-shadow cursor-default'
                                        : 'bg-gray-100 hover:bg-green-200 drop-shadow hover:shadow-sm cursor-pointer'
                                        }`}
                                    title={isSelected ? `Currently viewing ${year}` : (hasData ? `View ${year} recommendations` : `No recommendations data for ${year}`)}
                                    disabled={isSelected}
                                >
                                    {year}
                                    {isCurrentYear && <span className="ml-1 text-sm animate-pulse">●</span>}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Legend */}
            <div className="flex justify-center lg:justify-between mt-5 gap-6 font-medium border-t border-gray-200 pt-5 drop-shadow rounded-t-md">
                {/* Usage guidance */}
                <div className="hidden lg:block text-sm text-center font-medium">
                    Hover over squares to see details<strong className="mx-1.5">•</strong>Click on years to switch between them
                </div>

                {/* Legend container */}
                <div className="flex items-center gap-3">
                    {/* Each legend item */}
                    {[
                        { color: 'bg-gray-100 border border-gray-200', label: '0', title: 'No recommendations' },
                        { color: 'bg-green-200', label: '1-5', title: 'Low recommendations' },
                        { color: 'bg-green-400', label: '5-10', title: 'Moderate recommendations' },
                        { color: 'bg-green-600', label: '10-15', title: 'High recommendations' },
                        { color: 'bg-green-800', label: '15+', title: 'Very high recommendations' },
                    ].map((item, index) => (
                        <div key={index} className="flex flex-col items-center gap-1" title={item.title}>
                            <div className={`w-4 h-4 ${item.color} rounded-sm transition-all duration-200 hover:scale-110 hover:shadow-sm cursor-pointer drop-shadow`} />
                            <span className="text-sm">{item.label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Usage guidance */}
            <div className="block lg:hidden text-sm text-center font-medium mt-3">
                Hover over squares to see details<strong className="mx-1.5">•</strong>Click on years to switch between them
                <span className="lg:hidden inline-block"><strong className="mx-1.5">•</strong>Scroll horizontally to navigate</span>
            </div>
        </div>
    );
};

export default AIRecommendations;









// // 🔴 2nd Final Version
// import { useEffect, useState, useMemo } from "react";
// import { useQuery } from "@tanstack/react-query";
// import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
// import useAuth from "../../../../Hooks/useAuth";
// import { format, subDays, addDays, startOfWeek, eachDayOfInterval, startOfMonth, subYears, getMonth } from 'date-fns';

// const AIRecommendations = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
//     const [heatmapContainer, setHeatmapContainer] = useState(null);

//     // Fetch AI recommendations data using useQuery
//     const { data: recommendationsData, isLoading: queryLoading, error: queryError } = useQuery({
//         queryKey: ['aiRecommendations', user?.user_id],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/ai-recommendations/mentor/${user.user_id}/heatmap-data`);
//             return res.data;
//         },
//         enabled: !!user?.user_id,
//     });

//     // Get the first recommendation date across all years
//     const firstRecommendationDate = useMemo(() => {
//         if (!recommendationsData?.data?.recommendations?.length) {
//             return null;
//         }

//         const dates = recommendationsData.data.recommendations
//             .map(rec => new Date(rec.generated_at))
//             .sort((a, b) => a - b);

//         return dates[0];
//     }, [recommendationsData]);

//     // Get available years - based on first recommendation date
//     const availableYears = useMemo(() => {
//         if (!user?.user_id) {
//             return [new Date().getFullYear()];
//         }

//         const currentYear = new Date().getFullYear();

//         // If no recommendations at all, just show current year
//         if (!firstRecommendationDate) {
//             return [currentYear];
//         }

//         const firstYear = firstRecommendationDate.getFullYear();
//         const years = [];

//         // Generate years from first recommendation year to current year
//         for (let year = currentYear; year >= firstYear; year--) {
//             years.push(year);
//         }

//         // Limit to maximum 4 most recent years
//         return years.slice(0, 4);
//     }, [recommendationsData, user, firstRecommendationDate]);

//     // Generate dates from first recommendation to today/end of selected year
//     const generateDateRange = useMemo(() => {
//         const currentYear = new Date().getFullYear();

//         // If no recommendations data, show standard current year view
//         if (!firstRecommendationDate || !recommendationsData?.data?.recommendations) {
//             const endDate = selectedYear === currentYear
//                 ? new Date()
//                 : new Date(selectedYear, 11, 31);
//             const startDate = subDays(endDate, 364);

//             return eachDayOfInterval({ start: startDate, end: endDate }).map(date => ({
//                 date: format(date, 'yyyy-MM-dd'),
//                 display: format(date, 'MMM d'),
//                 month: format(date, 'MMM'),
//                 day: date.getDate(),
//                 weekDay: date.getDay(),
//                 timestamp: date.getTime(),
//                 isPlaceholder: false,
//                 year: date.getFullYear()
//             }));
//         }

//         // For the year that contains the first recommendation, start from that actual date
//         const startDate = selectedYear === firstRecommendationDate.getFullYear()
//             ? firstRecommendationDate
//             : new Date(selectedYear, 0, 1); // Jan 1st of selected year for other years

//         const endDate = selectedYear === currentYear
//             ? new Date()
//             : new Date(selectedYear, 11, 31);

//         // Ensure we don't have negative date range
//         if (startDate > endDate) {
//             // If start date is after end date (can happen for future years), return empty
//             return [];
//         }

//         const dateRange = eachDayOfInterval({ start: startDate, end: endDate });

//         return dateRange.map(date => ({
//             date: format(date, 'yyyy-MM-dd'),
//             display: format(date, 'MMM d'),
//             month: format(date, 'MMM'),
//             day: date.getDate(),
//             weekDay: date.getDay(),
//             timestamp: date.getTime(),
//             isPlaceholder: false,
//             year: date.getFullYear()
//         }));
//     }, [selectedYear, firstRecommendationDate, recommendationsData]);

//     // Count recommendations by date
//     const contributions = useMemo(() => {
//         const counts = {};
//         if (recommendationsData?.data?.recommendations) {
//             const mentorRecommendations = recommendationsData.data.recommendations.filter(
//                 rec => new Date(rec.generated_at).getFullYear() === selectedYear
//             );

//             mentorRecommendations.forEach(rec => {
//                 const date = format(new Date(rec.generated_at), 'yyyy-MM-dd');
//                 counts[date] = (counts[date] || 0) + 1;
//             });
//         }
//         return counts;
//     }, [recommendationsData, selectedYear]);

//     // Calculate total contributions
//     const totalContributions = useMemo(() => {
//         return Object.values(contributions).reduce((sum, count) => sum + count, 0);
//     }, [contributions]);

//     // Group dates by week
//     const heatmapGrid = useMemo(() => {
//         if (generateDateRange.length === 0) {
//             return [];
//         }

//         const weeksMap = new Map();

//         generateDateRange.forEach(dateObj => {
//             const weekStart = startOfWeek(new Date(dateObj.timestamp), { weekStartsOn: 6 });
//             const weekKey = format(weekStart, 'yyyy-MM-dd');

//             if (!weeksMap.has(weekKey)) {
//                 weeksMap.set(weekKey, []);
//             }
//             weeksMap.get(weekKey).push(dateObj);
//         });

//         // Sort each week's days from Saturday to Friday and ensure exactly 7 days per week
//         const weeksArray = Array.from(weeksMap.values()).map(week => {
//             // Sort by day of week
//             const sortedWeek = week.sort((a, b) => {
//                 // Map days to new order: Saturday=0, Sunday=1, Monday=2, ..., Friday=6
//                 const aDay = (a.weekDay + 1) % 7;
//                 const bDay = (b.weekDay + 1) % 7;
//                 return aDay - bDay;
//             });

//             // Ensure we have exactly 7 days (Saturday to Friday)
//             const fullWeek = [];

//             for (let i = 0; i < 7; i++) {
//                 // Convert back to actual day of week: 0=Saturday, 1=Sunday, 2=Monday, ..., 6=Friday
//                 const targetDayOfWeek = (i + 6) % 7;
//                 const dayInWeek = sortedWeek.find(day => day.weekDay === targetDayOfWeek);

//                 if (dayInWeek) {
//                     fullWeek.push(dayInWeek);
//                 } else {
//                     // Create placeholder date
//                     const weekStartDate = new Date(sortedWeek[0].timestamp);
//                     // Calculate the target date for this position in the week
//                     const daysToAdd = (targetDayOfWeek - sortedWeek[0].weekDay + 7) % 7;
//                     const placeholderDate = addDays(weekStartDate, daysToAdd);
//                     fullWeek.push({
//                         date: format(placeholderDate, 'yyyy-MM-dd'),
//                         display: format(placeholderDate, 'MMM d'),
//                         month: format(placeholderDate, 'MMM'),
//                         day: placeholderDate.getDate(),
//                         weekDay: targetDayOfWeek,
//                         timestamp: placeholderDate.getTime(),
//                         isPlaceholder: true,
//                         year: placeholderDate.getFullYear()
//                     });
//                 }
//             }

//             return fullWeek;
//         });

//         return weeksArray.sort((a, b) => a[0].timestamp - b[0].timestamp);
//     }, [generateDateRange]);

//     // Generate month labels - FIXED VERSION
//     const monthLabels = useMemo(() => {
//         if (!heatmapGrid.length) return [];

//         const labels = Array(heatmapGrid.length).fill('');
//         const seenMonths = new Set();

//         heatmapGrid.forEach((week, weekIndex) => {
//             // Find the first non-placeholder day in the week
//             const firstRealDay = week.find(day => !day.isPlaceholder);
//             if (firstRealDay) {
//                 const month = firstRealDay.month;
//                 const monthKey = `${firstRealDay.year}-${month}`;

//                 // If we haven't seen this month yet, mark it
//                 if (!seenMonths.has(monthKey)) {
//                     seenMonths.add(monthKey);
//                     labels[weekIndex] = month;
//                 }
//             }
//         });

//         return labels;
//     }, [heatmapGrid]);

//     // Week days for y-axis
//     const weeks = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

//     // Check if a year has any data
//     const hasYearData = (year) => {
//         if (!user?.user_id || !recommendationsData?.data?.recommendations) return false;

//         // For years before first recommendation, return false
//         if (firstRecommendationDate && year < firstRecommendationDate.getFullYear()) {
//             return false;
//         }

//         const mentorRecommendations = recommendationsData.data.recommendations.filter(
//             rec => new Date(rec.generated_at).getFullYear() === year
//         );
//         return mentorRecommendations.length > 0;
//     };

//     // Get activity start text
//     const getActivityStartText = () => {
//         if (!firstRecommendationDate) return "No recommendations yet";

//         const startYear = firstRecommendationDate.getFullYear();
//         if (startYear === selectedYear) {
//             return `Activity started ${format(firstRecommendationDate, 'MMM d')}`;
//         }
//         return `Activity started in ${startYear}`;
//     };

//     // Scroll heatmap to show today
//     const scrollToToday = () => {
//         if (heatmapContainer) {
//             heatmapContainer.scrollLeft = heatmapContainer.scrollWidth;
//         }
//     };

//     // Scroll to today when heatmap container is available and on medium/small screens
//     useEffect(() => {
//         const handleResize = () => {
//             // Check if screen width is medium or small (less than 1024px)
//             if (window.innerWidth < 1024) {
//                 setTimeout(scrollToToday, 100);
//             }
//         };

//         // Initial scroll
//         handleResize();

//         // Add resize listener
//         window.addEventListener('resize', handleResize);
//         return () => window.removeEventListener('resize', handleResize);
//     }, [heatmapContainer, selectedYear]);

//     const getColorIntensity = (count) => {
//         if (count === 0) return 'bg-gray-100';
//         if (count <= 5) return 'bg-green-200';
//         if (count <= 10) return 'bg-green-400';
//         if (count <= 15) return 'bg-green-600';
//         return 'bg-green-800';
//     };

//     const getTooltipText = (date, count) => {
//         const formattedDate = format(new Date(date), 'MMMM d, yyyy');

//         if (count === 0) {
//             return `No recommendations on ${formattedDate}`;
//         } else if (count === 1) {
//             return `1 recommendation on ${formattedDate}`;
//         } else {
//             return `${count} recommendations on ${formattedDate}`;
//         }
//     };

//     // Handle year selection - only allow clicking on different years
//     const handleYearSelect = (year) => {
//         if (year !== selectedYear) {
//             setSelectedYear(year);
//         }
//     };

//     // Show error state if query fails
//     if (queryError) {
//         return (
//             <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
//                 <div className="text-center py-8">
//                     <p className="text-red-500">Error loading recommendations data. Please try again later.</p>
//                 </div>
//             </div>
//         );
//     }

//     // Show loading or no data message if user is not logged in
//     if (!user?.user_id) {
//         return (
//             <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
//                 <div className="text-center py-8">
//                     <p className="text-gray-500">Please log in to view your recommendations activity.</p>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
//             <div className="mb-3 md:mb-5 drop-shadow">
//                 <div>
//                     <h3 className="md:text-lg font-semibold">SMS Recommendations Activity</h3>
//                     <div className="md:flex justify-between items-center gap-3">
//                         <p className="text-sm">Visualization of your daily AI-generated recommendations</p>
//                         <div className="flex items-center gap-4">
//                             <p><strong>{totalContributions}</strong> recommendations in {selectedYear}</p>
//                             {/* {firstRecommendationDate && (
//                                 <p className="text-xs text-gray-500">{getActivityStartText()}</p>
//                             )} */}
//                         </div>
//                     </div>
//                 </div>
//             </div>

//             <div className="flex flex-col lg:flex-row justify-between lg:justify-center gap-4 lg:gap-10">
//                 {/* Heatmap container */}
//                 {queryLoading ? (
//                     // Loading state
//                     <div className="w-full max-w-7xl">
//                         <div className="flex items-start">
//                             {/* Y-axis labels */}
//                             <div className="flex flex-col gap-y-[0.43rem] justify-evenly mr-1.5 mt-5">
//                                 {weeks.map((day) => (
//                                     <div key={day} className="text-sm h-4 w-8 flex items-center justify-end font-medium drop-shadow">
//                                         {day}
//                                     </div>
//                                 ))}
//                             </div>

//                             <div className="flex-1 overflow-hidden">
//                                 <div className="overflow-x-auto">
//                                     <div className="min-w-max">
//                                         {/* X-axis labels loading */}
//                                         <div className="flex mb-1 pl-1">
//                                             {Array.from({ length: 52 }).map((_, index) => (
//                                                 <div key={index} className="text-sm font-medium drop-shadow min-w-[1.45rem] flex-shrink-0">
//                                                     {index % 4 === 0 ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Math.floor(index / 4)] : ''}
//                                                 </div>
//                                             ))}
//                                         </div>

//                                         {/* Heatmap grid loading */}
//                                         <div className="flex gap-1.5 min-w-max pl-1 pr-1 pb-1">
//                                             {Array.from({ length: 52 }).map((_, weekIndex) => (
//                                                 <div key={weekIndex} className="flex flex-col gap-1.5 drop-shadow">
//                                                     {Array.from({ length: 7 }).map((_, dayIndex) => (
//                                                         <div key={dayIndex} className="w-4 h-4 bg-gray-100 rounded-sm animate-pulse" />
//                                                     ))}
//                                                 </div>
//                                             ))}
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Loading message */}
//                         <div className="block lg:hidden text-center mt-1 text-sm">
//                             Loading recommendations data...
//                         </div>
//                     </div>
//                 ) : recommendationsData && totalContributions > 0 && heatmapGrid.length > 0 ? (
//                     // Heatmap with data
//                     <div className="w-full max-w-7xl">
//                         <div className="flex items-start">
//                             {/* Y-axis labels */}
//                             <div className="flex flex-col gap-y-[0.43rem] justify-evenly mr-1.5 mt-5">
//                                 {weeks.map((day) => (
//                                     <div key={day} className="text-sm h-4 w-8 flex items-center justify-end font-medium drop-shadow">
//                                         {day}
//                                     </div>
//                                 ))}
//                             </div>

//                             <div className="flex-1 overflow-hidden">
//                                 <div ref={setHeatmapContainer} className="overflow-x-auto">
//                                     <div className="min-w-max">
//                                         {/* X-axis labels - FIXED */}
//                                         <div className="flex mb-1 pl-1">
//                                             {monthLabels.map((label, index) => (
//                                                 <div
//                                                     key={`${label}-${index}`}
//                                                     className="text-sm font-medium drop-shadow min-w-[1.3rem] flex-shrink-0"
//                                                     style={{ minWidth: '1.3rem' }}
//                                                 >
//                                                     {label}
//                                                 </div>
//                                             ))}
//                                         </div>
//                                         <div className="flex gap-1.5 min-w-max pl-1 pr-1 pb-1">
//                                             {heatmapGrid.map((week, weekIndex) => (
//                                                 <div key={weekIndex} className="flex flex-col gap-1.5 drop-shadow">
//                                                     {week.map((dateObj, dayIndex) => {
//                                                         const count = contributions[dateObj.date] || 0;
//                                                         return (
//                                                             <div
//                                                                 key={dateObj.date}
//                                                                 className={`w-4 h-4 ${getColorIntensity(count)} rounded-sm relative group transition-all duration-200 hover:scale-105 hover:shadow-lg hover:z-10 ${dateObj.isPlaceholder ? 'opacity-0' : 'cursor-pointer'}`}
//                                                                 title={getTooltipText(dateObj.date, count)}
//                                                             />
//                                                         );
//                                                     })}
//                                                 </div>
//                                             ))}
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Scroll indicator for mobile */}
//                         <div className="lg:hidden flex justify-center items-center gap-2 mt-1 text-xs font-medium">
//                             <span>← Scroll to see older dates</span>
//                         </div>
//                     </div>
//                 ) : recommendationsData ? (
//                     // No data message
//                     <div className="w-full max-w-7xl">
//                         <div className="max-w-md w-full mx-auto text-sm text-red-800 text-center p-2 bg-red-100 rounded-lg customized-shadow">
//                             <p className="drop-shadow">
//                                 No recommendations found for {selectedYear}. <br />
//                                 {selectedYear === new Date().getFullYear() ?
//                                     " Start generating AI recommendations to see your activity!" :
//                                     " This year doesn't have any recommendation data."
//                                 }
//                             </p>
//                         </div>
//                     </div>
//                 ) : (
//                     // Should not reach here, but just in case
//                     <div className="w-full max-w-7xl">
//                         <div className="max-w-md w-full mx-auto text-sm text-gray-500 text-center p-2 bg-gray-100 rounded-lg">
//                             <p className="drop-shadow">
//                                 Loading...
//                             </p>
//                         </div>
//                     </div>
//                 )}

//                 {/* Year Selector */}
//                 <div className="w-full max-w-full lg:w-0 flex lg:flex-col justify-between lg:justify-start items-center gap-2 drop-shadow">
//                     <div className="text-sm font-semibold truncate">Select Year</div>
//                     <div className="flex lg:flex-col gap-2 md:gap-x-4 lg:gap-2.5">
//                         {availableYears.map(year => {
//                             const hasData = hasYearData(year);
//                             const isCurrentYear = year === new Date().getFullYear();
//                             const isSelected = year === selectedYear;

//                             return (
//                                 <button
//                                     key={year}
//                                     onClick={() => handleYearSelect(year)}
//                                     className={`px-3 py-1 text-sm font-medium rounded-md transition-all duration-200 ${isSelected
//                                         ? 'bg-green-600 text-white customized-shadow cursor-default'
//                                         : 'bg-gray-100 hover:bg-green-200 drop-shadow hover:shadow-sm cursor-pointer'
//                                         }`}
//                                     title={isSelected ? `Currently viewing ${year}` : (hasData ? `View ${year} recommendations` : `No recommendations data for ${year}`)}
//                                     disabled={isSelected}
//                                 >
//                                     {year}
//                                     {isCurrentYear && <span className="ml-1 text-sm animate-pulse">●</span>}
//                                 </button>
//                             );
//                         })}
//                     </div>
//                 </div>
//             </div>

//             {/* Legend */}
//             <div className="flex justify-center lg:justify-between mt-5 gap-6 font-medium border-t border-gray-200 pt-5 drop-shadow rounded-t-md">
//                 {/* Usage guidance */}
//                 <div className="hidden lg:block text-sm text-center font-medium">
//                     Hover over squares to see details<strong className="mx-1.5">•</strong>Click on years to switch between them
//                 </div>

//                 {/* Legend container */}
//                 <div className="flex items-center gap-3">
//                     {/* Each legend item */}
//                     {[
//                         { color: 'bg-gray-100 border border-gray-200', label: '0', title: 'No recommendations' },
//                         { color: 'bg-green-200', label: '1-5', title: 'Low recommendations' },
//                         { color: 'bg-green-400', label: '5-10', title: 'Moderate recommendations' },
//                         { color: 'bg-green-600', label: '10-15', title: 'High recommendations' },
//                         { color: 'bg-green-800', label: '15+', title: 'Very high recommendations' },
//                     ].map((item, index) => (
//                         <div key={index} className="flex flex-col items-center gap-1" title={item.title}>
//                             <div className={`w-4 h-4 ${item.color} rounded-sm transition-all duration-200 hover:scale-110 hover:shadow-sm cursor-pointer drop-shadow`} />
//                             <span className="text-sm">{item.label}</span>
//                         </div>
//                     ))}
//                 </div>
//             </div>

//             {/* Usage guidance */}
//             <div className="block lg:hidden text-sm text-center font-medium mt-3">
//                 Hover over squares to see details<strong className="mx-1.5">•</strong>Click on years to switch between them
//                 <span className="lg:hidden inline-block"><strong className="mx-1.5">•</strong>Scroll horizontally to navigate</span>
//             </div>
//         </div>
//     );
// };

// export default AIRecommendations;







// // 🔴 1st Final Version
// import { useEffect, useState, useMemo } from "react";
// import { useQuery } from "@tanstack/react-query";
// import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
// import useAuth from "../../../../Hooks/useAuth";
// import { format, subDays, addDays, startOfWeek, eachDayOfInterval, startOfMonth, subYears } from 'date-fns';

// const AIRecommendations = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
//     const [heatmapContainer, setHeatmapContainer] = useState(null);

//     // Fetch AI recommendations data using useQuery
//     const { data: recommendationsData, isLoading: queryLoading, error: queryError } = useQuery({
//         queryKey: ['aiRecommendations', user?.user_id],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/ai-recommendations/mentor/${user.user_id}/heatmap-data`);
//             return res.data;
//         },
//         enabled: !!user?.user_id,
//         // staleTime: 60 * 60 * 1000,
//     });

//     // Get available years
//     const availableYears = useMemo(() => {
//         if (!user?.user_id || !recommendationsData?.data?.recommendations) {
//             return [new Date().getFullYear()];
//         }

//         const mentorRecommendations = recommendationsData.data.recommendations;
//         let yearsWithData = [...new Set(
//             mentorRecommendations.map(rec => new Date(rec.generated_at).getFullYear())
//         )].sort((a, b) => b - a);

//         const currentYear = new Date().getFullYear();

//         // Always include current year even if no data
//         if (!yearsWithData.includes(currentYear)) {
//             yearsWithData.unshift(currentYear);
//         }

//         // Take only the 4 most recent years (current + up to 3 previous)
//         // This will include years with gaps if they are within the 4 most recent
//         const recentYears = yearsWithData.filter(year => year >= currentYear - 3);

//         // If we have less than 4 years in the recent range, add the next available ones
//         if (recentYears.length < 4) {
//             const olderYears = yearsWithData.filter(year => year < currentYear - 3)
//                 .slice(0, 4 - recentYears.length);
//             return [...recentYears, ...olderYears].sort((a, b) => b - a);
//         }

//         return recentYears.sort((a, b) => b - a);
//     }, [recommendationsData, user]);

//     // Generate dates for exactly 1 year
//     const generateDateRange = useMemo(() => {
//         const endDate = selectedYear === new Date().getFullYear()
//             ? new Date()
//             : new Date(selectedYear, 11, 31);

//         const startDate = subDays(endDate, 364);
//         return eachDayOfInterval({ start: startDate, end: endDate }).map(date => ({
//             date: format(date, 'yyyy-MM-dd'),
//             display: format(date, 'MMM d'),
//             month: format(date, 'MMM'),
//             day: date.getDate(),
//             weekDay: date.getDay(),
//             timestamp: date.getTime(),
//             isPlaceholder: false,
//             year: date.getFullYear()
//         }));
//     }, [selectedYear]);

//     // Count recommendations by date
//     const contributions = useMemo(() => {
//         const counts = {};
//         if (recommendationsData?.data?.recommendations) {
//             const mentorRecommendations = recommendationsData.data.recommendations.filter(
//                 rec => new Date(rec.generated_at).getFullYear() === selectedYear
//             );

//             mentorRecommendations.forEach(rec => {
//                 const date = format(new Date(rec.generated_at), 'yyyy-MM-dd');
//                 counts[date] = (counts[date] || 0) + 1;
//             });
//         }
//         return counts;
//     }, [recommendationsData, selectedYear]);

//     // Calculate total contributions
//     const totalContributions = useMemo(() => {
//         return Object.values(contributions).reduce((sum, count) => sum + count, 0);
//     }, [contributions]);

//     // Group dates by week
//     const heatmapGrid = useMemo(() => {
//         const weeksMap = new Map();

//         generateDateRange.forEach(dateObj => {
//             const weekStart = startOfWeek(new Date(dateObj.timestamp), { weekStartsOn: 6 });
//             const weekKey = format(weekStart, 'yyyy-MM-dd');

//             if (!weeksMap.has(weekKey)) {
//                 weeksMap.set(weekKey, []);
//             }
//             weeksMap.get(weekKey).push(dateObj);
//         });

//         // Sort each week's days from Saturday to Friday and ensure exactly 7 days per week
//         const weeksArray = Array.from(weeksMap.values()).map(week => {
//             // Sort by day of week
//             const sortedWeek = week.sort((a, b) => {
//                 // Map days to new order: Saturday=0, Sunday=1, Monday=2, ..., Friday=6
//                 const aDay = (a.weekDay + 1) % 7;
//                 const bDay = (b.weekDay + 1) % 7;
//                 return aDay - bDay;
//             });

//             // Ensure we have exactly 7 days (Saturday to Friday)
//             const fullWeek = [];

//             for (let i = 0; i < 7; i++) {
//                 // Convert back to actual day of week: 0=Saturday, 1=Sunday, 2=Monday, ..., 6=Friday
//                 const targetDayOfWeek = (i + 6) % 7;
//                 const dayInWeek = sortedWeek.find(day => day.weekDay === targetDayOfWeek);

//                 if (dayInWeek) {
//                     fullWeek.push(dayInWeek);
//                 } else {
//                     // Create placeholder date
//                     const weekStartDate = new Date(sortedWeek[0].timestamp);
//                     // Calculate the target date for this position in the week
//                     const daysToAdd = (targetDayOfWeek - sortedWeek[0].weekDay + 7) % 7;
//                     const placeholderDate = addDays(weekStartDate, daysToAdd);
//                     fullWeek.push({
//                         date: format(placeholderDate, 'yyyy-MM-dd'),
//                         display: format(placeholderDate, 'MMM d'),
//                         month: format(placeholderDate, 'MMM'),
//                         day: placeholderDate.getDate(),
//                         weekDay: targetDayOfWeek,
//                         timestamp: placeholderDate.getTime(),
//                         isPlaceholder: true,
//                         year: placeholderDate.getFullYear()
//                     });
//                 }
//             }

//             return fullWeek;
//         });

//         return weeksArray.sort((a, b) => a[0].timestamp - b[0].timestamp);
//     }, [generateDateRange]);

//     // Generate month labels
//     const monthLabels = useMemo(() => {
//         if (!heatmapGrid.length) return [];

//         const monthPositions = [];
//         const seenMonths = new Set();

//         // Find the position of the first week of each month
//         heatmapGrid.forEach((week, weekIndex) => {
//             // Check if this week contains the start of a new month
//             const firstNonPlaceholderDay = week.find(day => !day.isPlaceholder);
//             if (firstNonPlaceholderDay) {
//                 const date = new Date(firstNonPlaceholderDay.timestamp);
//                 const monthKey = format(date, 'yyyy-MM');
//                 const isFirstWeekOfMonth = date.getDate() <= 7;

//                 if (isFirstWeekOfMonth && !seenMonths.has(monthKey)) {
//                     seenMonths.add(monthKey);
//                     monthPositions.push({
//                         month: format(date, 'MMM'),
//                         weekIndex: weekIndex
//                     });
//                 }
//             }
//         });

//         // Create labels array with proper spacing
//         const labels = Array(heatmapGrid.length).fill('');

//         // Place month labels at their respective positions
//         monthPositions.forEach(({ month, weekIndex }) => {
//             if (weekIndex < labels.length) {
//                 labels[weekIndex] = month;
//             }
//         });

//         return labels;
//     }, [heatmapGrid]);

//     // Week days for y-axis
//     const weeks = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

//     // Check if a year has any data
//     const hasYearData = (year) => {
//         if (!user?.user_id || !recommendationsData?.data?.recommendations) return false;
//         const mentorRecommendations = recommendationsData.data.recommendations.filter(
//             rec => new Date(rec.generated_at).getFullYear() === year
//         );
//         return mentorRecommendations.length > 0;
//     };

//     // Scroll heatmap to show today
//     const scrollToToday = () => {
//         if (heatmapContainer) {
//             heatmapContainer.scrollLeft = heatmapContainer.scrollWidth;
//         }
//     };

//     // Scroll to today when heatmap container is available and on medium/small screens
//     useEffect(() => {
//         const handleResize = () => {
//             // Check if screen width is medium or small (less than 1024px)
//             if (window.innerWidth < 1024) {
//                 setTimeout(scrollToToday, 100);
//             }
//         };

//         // Initial scroll
//         handleResize();

//         // Add resize listener
//         window.addEventListener('resize', handleResize);
//         return () => window.removeEventListener('resize', handleResize);
//     }, [heatmapContainer, selectedYear]);

//     const getColorIntensity = (count) => {
//         if (count === 0) return 'bg-gray-100';
//         if (count <= 5) return 'bg-green-200';
//         if (count <= 10) return 'bg-green-400';
//         if (count <= 15) return 'bg-green-600';
//         return 'bg-green-800';
//     };

//     const getTooltipText = (date, count) => {
//         const formattedDate = format(new Date(date), 'MMMM d, yyyy');

//         if (count === 0) {
//             return `No recommendations on ${formattedDate}`;
//         } else if (count === 1) {
//             return `1 recommendation on ${formattedDate}`;
//         } else {
//             return `${count} recommendations on ${formattedDate}`;
//         }
//     };

//     // Handle year selection - only allow clicking on different years
//     const handleYearSelect = (year) => {
//         if (year !== selectedYear) {
//             setSelectedYear(year);
//         }
//     };

//     // Debug logs
//     // useEffect(() => {
//     //     console.log('Debug State:', {
//     //         queryLoading,
//     //         hasData: !!recommendationsData,
//     //         recommendationsCount: recommendationsData?.data?.recommendations?.length,
//     //         totalContributions,
//     //         selectedYear,
//     //         availableYears
//     //     });
//     // }, [queryLoading, recommendationsData, totalContributions, selectedYear, availableYears]);

//     // Show error state if query fails
//     if (queryError) {
//         return (
//             <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
//                 <div className="text-center py-8">
//                     <p className="text-red-500">Error loading recommendations data. Please try again later.</p>
//                 </div>
//             </div>
//         );
//     }

//     // Show loading or no data message if user is not logged in
//     if (!user?.user_id) {
//         return (
//             <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
//                 <div className="text-center py-8">
//                     <p className="text-gray-500">Please log in to view your recommendations activity.</p>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
//             <div className="mb-3 md:mb-5 drop-shadow">
//                 <div>
//                     <h3 className="md:text-lg font-semibold">SMS Recommendations Activity</h3>
//                     <div className="md:flex justify-between items-center gap-3">
//                         <p className="text-sm">Visualization of your daily AI-generated recommendations</p>
//                         <p><strong>{totalContributions}</strong> recommendations in {selectedYear}</p>
//                     </div>
//                 </div>
//             </div>

//             <div className="flex flex-col lg:flex-row justify-between lg:justify-center gap-4 lg:gap-10">
//                 {/* Heatmap container */}
//                 {queryLoading ? (
//                     // Loading state
//                     <div className="w-full max-w-7xl">
//                         <div className="flex items-start">
//                             {/* Y-axis labels */}
//                             <div className="flex flex-col gap-y-[0.43rem] justify-evenly mr-1.5 mt-5">
//                                 {weeks.map((day) => (
//                                     <div key={day} className="text-sm h-4 w-8 flex items-center justify-end font-medium drop-shadow">
//                                         {day}
//                                     </div>
//                                 ))}
//                             </div>

//                             <div className="flex-1 overflow-hidden">
//                                 <div className="overflow-x-auto">
//                                     <div className="min-w-max">
//                                         {/* X-axis labels loading */}
//                                         <div className="flex mb-1 pl-1">
//                                             {Array.from({ length: 52 }).map((_, index) => (
//                                                 <div key={index} className="text-sm font-medium drop-shadow min-w-[1.3rem] flex-shrink-0">
//                                                     {index % 4 === 0 ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Math.floor(index / 4)] : ''}
//                                                 </div>
//                                             ))}
//                                         </div>

//                                         {/* Heatmap grid loading */}
//                                         <div className="flex gap-1.5 min-w-max pl-1 pr-1 pb-1">
//                                             {Array.from({ length: 52 }).map((_, weekIndex) => (
//                                                 <div key={weekIndex} className="flex flex-col gap-1.5 drop-shadow">
//                                                     {Array.from({ length: 7 }).map((_, dayIndex) => (
//                                                         <div key={dayIndex} className="w-4 h-4 bg-gray-100 rounded-sm animate-pulse" />
//                                                     ))}
//                                                 </div>
//                                             ))}
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Loading message */}
//                         <div className="block lg:hidden text-center mt-1 text-sm">
//                             Loading recommendations data...
//                         </div>
//                     </div>
//                 ) : recommendationsData && totalContributions > 0 ? (
//                     // Heatmap with data
//                     <div className="w-full max-w-7xl">
//                         <div className="flex items-start">
//                             {/* Y-axis labels */}
//                             <div className="flex flex-col gap-y-[0.43rem] justify-evenly mr-1.5 mt-5">
//                                 {weeks.map((day) => (
//                                     <div key={day} className="text-sm h-4 w-8 flex items-center justify-end font-medium drop-shadow">
//                                         {day}
//                                     </div>
//                                 ))}
//                             </div>

//                             <div className="flex-1 overflow-hidden">
//                                 <div ref={setHeatmapContainer} className="overflow-x-auto">
//                                     <div className="min-w-max">
//                                         {/* X-axis labels */}
//                                         <div className="flex mb-1 pl-1">
//                                             {monthLabels.map((label, index) => (
//                                                 <div key={`${label}-${index}`} className="text-sm font-medium drop-shadow min-w-[1.3rem] flex-shrink-0">
//                                                     {label}
//                                                 </div>
//                                             ))}
//                                         </div>
//                                         <div className="flex gap-1.5 min-w-max pl-1 pr-1 pb-1">
//                                             {heatmapGrid.map((week, weekIndex) => (
//                                                 <div key={weekIndex} className="flex flex-col gap-1.5 drop-shadow">
//                                                     {week.map((dateObj, dayIndex) => {
//                                                         const count = contributions[dateObj.date] || 0;
//                                                         return (
//                                                             <div
//                                                                 key={dateObj.date}
//                                                                 className={`w-4 h-4 ${getColorIntensity(count)} rounded-sm relative group transition-all duration-200 hover:scale-105 hover:shadow-lg hover:z-10 ${dateObj.isPlaceholder ? 'opacity-0' : 'cursor-pointer'}`}
//                                                                 title={getTooltipText(dateObj.date, count)}
//                                                             />
//                                                         );
//                                                     })}
//                                                 </div>
//                                             ))}
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Scroll indicator for mobile */}
//                         <div className="lg:hidden flex justify-center items-center gap-2 mt-1 text-xs font-medium">
//                             <span>← Scroll to see older dates</span>
//                         </div>
//                     </div>
//                 ) : recommendationsData ? (
//                     // No data message
//                     <div className="w-full max-w-7xl">
//                         <div className="max-w-md w-full mx-auto text-sm text-red-800 text-center p-2 bg-red-100 rounded-lg customized-shadow">
//                             <p className="drop-shadow">
//                                 No recommendations found for {selectedYear}. <br />
//                                 {selectedYear === new Date().getFullYear() ?
//                                     " Start generating AI recommendations to see your activity!" :
//                                     " This year doesn't have any recommendation data."
//                                 }
//                             </p>
//                         </div>
//                     </div>
//                 ) : (
//                     // Should not reach here, but just in case
//                     <div className="w-full max-w-7xl">
//                         <div className="max-w-md w-full mx-auto text-sm text-gray-500 text-center p-2 bg-gray-100 rounded-lg">
//                             <p className="drop-shadow">
//                                 Loading...
//                             </p>
//                         </div>
//                     </div>
//                 )}

//                 {/* Year Selector */}
//                 <div className="w-full max-w-full lg:w-0 flex lg:flex-col justify-between lg:justify-start items-center gap-2 drop-shadow">
//                     <div className="text-sm font-semibold truncate">Select Year</div>
//                     <div className="flex lg:flex-col gap-2 md:gap-x-4 lg:gap-2.5">
//                         {availableYears.map(year => {
//                             const hasData = hasYearData(year);
//                             const isCurrentYear = year === new Date().getFullYear();
//                             const isSelected = year === selectedYear;

//                             return (
//                                 <button
//                                     key={year}
//                                     onClick={() => handleYearSelect(year)}
//                                     className={`px-3 py-1 text-sm font-medium rounded-md transition-all duration-200 ${isSelected
//                                         ? 'bg-green-600 text-white customized-shadow cursor-default'
//                                         : 'bg-gray-100 hover:bg-green-200 drop-shadow hover:shadow-sm cursor-pointer'
//                                         }`}
//                                     title={isSelected ? `Currently viewing ${year}` : (hasData ? `View ${year} recommendations` : `No recommendations data for ${year}`)}
//                                     disabled={isSelected}
//                                 >
//                                     {year}
//                                     {isCurrentYear && <span className="ml-1 text-sm animate-pulse">●</span>}
//                                 </button>
//                             );
//                         })}
//                     </div>
//                 </div>
//             </div>

//             {/* Legend */}
//             <div className="flex justify-center lg:justify-between mt-5 gap-6 font-medium border-t border-gray-200 pt-5 drop-shadow rounded-t-md">
//                 {/* Usage guidance */}
//                 <div className="hidden lg:block text-sm text-center font-medium">
//                     Hover over squares to see details<strong className="mx-1.5">•</strong>Click on years to switch between them
//                 </div>

//                 {/* Legend container */}
//                 <div className="flex items-center gap-3">
//                     {/* Each legend item */}
//                     {[
//                         { color: 'bg-gray-100 border border-gray-200', label: '0', title: 'No recommendations' },
//                         { color: 'bg-green-200', label: '1-5', title: 'Low recommendations' },
//                         { color: 'bg-green-400', label: '5-10', title: 'Moderate recommendations' },
//                         { color: 'bg-green-600', label: '10-15', title: 'High recommendations' },
//                         { color: 'bg-green-800', label: '15+', title: 'Very high recommendations' },
//                     ].map((item, index) => (
//                         <div key={index} className="flex flex-col items-center gap-1" title={item.title}>
//                             <div className={`w-4 h-4 ${item.color} rounded-sm transition-all duration-200 hover:scale-110 hover:shadow-sm cursor-pointer drop-shadow`} />
//                             <span className="text-sm">{item.label}</span>
//                         </div>
//                     ))}
//                 </div>
//             </div>

//             {/* Usage guidance */}
//             <div className="block lg:hidden text-sm text-center font-medium mt-3">
//                 Hover over squares to see details<strong className="mx-1.5">•</strong>Click on years to switch between them
//                 <span className="lg:hidden inline-block"><strong className="mx-1.5">•</strong>Scroll horizontally to navigate</span>
//             </div>
//         </div>
//     );
// };

// export default AIRecommendations;







// // 🔴 Fully Responsive Another Design Reserve Code (Don't Remove)
// import { useEffect, useState } from "react";
// import recommends from "../../../../data/ai-recommendations.json";
// import useAuth from "../../../../Hooks/useAuth";
// import { format, subDays, addDays, startOfWeek, eachDayOfInterval, startOfMonth, subYears } from 'date-fns';

// const AIRecommendations = () => {
//     const { user } = useAuth();
//     const [contributions, setContributions] = useState({});
//     const [weeks, setWeeks] = useState([]);
//     const [monthLabels, setMonthLabels] = useState([]);
//     const [totalContributions, setTotalContributions] = useState(0);
//     const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
//     const [availableYears, setAvailableYears] = useState([]);
//     const [heatmapContainer, setHeatmapContainer] = useState(null);
//     const [isLoading, setIsLoading] = useState(true);

//     // Get available years - current year plus up to 3 previous years
//     const getAvailableYears = () => {
//         if (!user?.user_id) return [];

//         // Get all years that have data for the current mentor
//         const mentorRecommendations = recommends.recommendations.filter(
//             rec => rec.mentorId === user?.user_id
//         );

//         // Extract unique years from recommendations
//         let yearsWithData = [...new Set(
//             mentorRecommendations.map(rec => new Date(rec.date).getFullYear())
//         )].sort((a, b) => b - a); // Sort descending (newest first)

//         const currentYear = new Date().getFullYear();

//         // Always include current year even if no data
//         if (!yearsWithData.includes(currentYear)) {
//             yearsWithData.unshift(currentYear);
//         }

//         // Take only the 4 most recent years (current + up to 3 previous)
//         // This will include years with gaps if they are within the 4 most recent
//         const recentYears = yearsWithData.filter(year => year >= currentYear - 3);

//         // If we have less than 4 years in the recent range, add the next available ones
//         if (recentYears.length < 4) {
//             const olderYears = yearsWithData.filter(year => year < currentYear - 3)
//                 .slice(0, 4 - recentYears.length);
//             return [...recentYears, ...olderYears].sort((a, b) => b - a);
//         }

//         return recentYears.sort((a, b) => b - a);
//     };

//     // Generate dates for exactly 1 year (365 days) for the selected year
//     const generateDateRange = (year = selectedYear) => {
//         const endDate = year === new Date().getFullYear()
//             ? new Date()
//             : new Date(year, 11, 31); // Dec 31 of selected year

//         const startDate = subDays(endDate, 365); // 364 days back to get 365 days total

//         return eachDayOfInterval({ start: startDate, end: endDate }).map(date => ({
//             date: format(date, 'yyyy-MM-dd'),
//             display: format(date, 'MMM d'),
//             month: format(date, 'MMM'),
//             day: date.getDate(),
//             weekDay: date.getDay(),
//             timestamp: date.getTime(),
//             isPlaceholder: false,
//             year: date.getFullYear()
//         }));
//     };

//     // Group dates by week (each column represents a week) - Saturday to Friday
//     const groupDatesByWeek = (dates) => {
//         const weeksMap = new Map();

//         dates.forEach(dateObj => {
//             // Create a week key based on the start of week (Saturday)
//             const weekStart = startOfWeek(new Date(dateObj.timestamp), { weekStartsOn: 6 });
//             const weekKey = format(weekStart, 'yyyy-MM-dd');

//             if (!weeksMap.has(weekKey)) {
//                 weeksMap.set(weekKey, []);
//             }
//             weeksMap.get(weekKey).push(dateObj);
//         });

//         // Sort each week's days from Saturday to Friday and ensure exactly 7 days per week
//         const weeksArray = Array.from(weeksMap.values()).map(week => {
//             // Sort by day of week
//             const sortedWeek = week.sort((a, b) => {
//                 // Map days to new order: Saturday=0, Sunday=1, Monday=2, ..., Friday=6
//                 const aDay = (a.weekDay + 1) % 7;
//                 const bDay = (b.weekDay + 1) % 7;
//                 return aDay - bDay;
//             });

//             // Ensure we have exactly 7 days (Saturday to Friday)
//             const fullWeek = [];

//             for (let i = 0; i < 7; i++) {
//                 // Convert back to actual day of week: 0=Saturday, 1=Sunday, 2=Monday, ..., 6=Friday
//                 const targetDayOfWeek = (i + 6) % 7;
//                 const dayInWeek = sortedWeek.find(day => day.weekDay === targetDayOfWeek);

//                 if (dayInWeek) {
//                     fullWeek.push(dayInWeek);
//                 } else {
//                     // Create placeholder date
//                     const weekStartDate = new Date(sortedWeek[0].timestamp);
//                     // Calculate the target date for this position in the week
//                     const daysToAdd = (targetDayOfWeek - sortedWeek[0].weekDay + 7) % 7;
//                     const placeholderDate = addDays(weekStartDate, daysToAdd);
//                     fullWeek.push({
//                         date: format(placeholderDate, 'yyyy-MM-dd'),
//                         display: format(placeholderDate, 'MMM d'),
//                         month: format(placeholderDate, 'MMM'),
//                         day: placeholderDate.getDate(),
//                         weekDay: targetDayOfWeek,
//                         timestamp: placeholderDate.getTime(),
//                         isPlaceholder: true,
//                         year: placeholderDate.getFullYear()
//                     });
//                 }
//             }

//             return fullWeek;
//         });

//         return weeksArray.sort((a, b) => a[0].timestamp - b[0].timestamp);
//     };

//     // Generate month labels for the heatmap
//     const generateMonthLabels = (heatmapGrid) => {
//         if (!heatmapGrid.length) return [];

//         const monthPositions = [];
//         const seenMonths = new Set();

//         // Find the position of the first week of each month
//         heatmapGrid.forEach((week, weekIndex) => {
//             // Check if this week contains the start of a new month
//             const firstNonPlaceholderDay = week.find(day => !day.isPlaceholder);
//             if (firstNonPlaceholderDay) {
//                 const date = new Date(firstNonPlaceholderDay.timestamp);
//                 const monthKey = format(date, 'yyyy-MM');
//                 const isFirstWeekOfMonth = date.getDate() <= 7;

//                 if (isFirstWeekOfMonth && !seenMonths.has(monthKey)) {
//                     seenMonths.add(monthKey);
//                     monthPositions.push({
//                         month: format(date, 'MMM'),
//                         weekIndex: weekIndex
//                     });
//                 }
//             }
//         });

//         // Create labels array with proper spacing
//         const labels = Array(heatmapGrid.length).fill('');

//         // Place month labels at their respective positions
//         monthPositions.forEach(({ month, weekIndex }) => {
//             if (weekIndex < labels.length) {
//                 labels[weekIndex] = month;
//             }
//         });

//         return labels;
//     };

//     // Count recommendations by date from JSON data for the current mentor and selected year
//     const countRecommendationsByDate = (year = selectedYear) => {
//         const counts = {};
//         let total = 0;

//         // Filter recommendations for the current logged-in mentor and selected year
//         const mentorRecommendations = recommends.recommendations.filter(
//             rec => rec.mentorId === user?.user_id && new Date(rec.date).getFullYear() === year
//         );

//         // Count recommendations for each date
//         mentorRecommendations.forEach(rec => {
//             const date = rec.date;
//             counts[date] = (counts[date] || 0) + 1;
//             total++;
//         });

//         return { counts, total };
//     };

//     // Check if a year has any data (for display purposes only)
//     const hasYearData = (year) => {
//         if (!user?.user_id) return false;

//         const mentorRecommendations = recommends.recommendations.filter(
//             rec => rec.mentorId === user?.user_id && new Date(rec.date).getFullYear() === year
//         );

//         return mentorRecommendations.length > 0;
//     };

//     // Scroll heatmap to show today (right side) on medium and small screens
//     const scrollToToday = () => {
//         if (heatmapContainer) {
//             heatmapContainer.scrollLeft = heatmapContainer.scrollWidth;
//         }
//     };

//     useEffect(() => {
//         const generateContributions = () => {
//             if (!user?.user_id) return;

//             setIsLoading(true); // Start loading

//             const years = getAvailableYears();
//             setAvailableYears(years);

//             // Set selected year to current year if not already set or if current year is not in available years
//             if (!selectedYear || !years.includes(selectedYear)) {
//                 setSelectedYear(years[0] || new Date().getFullYear());
//                 return;
//             }

//             const { counts: contribData, total } = countRecommendationsByDate(selectedYear);
//             const dates = generateDateRange(selectedYear);

//             setContributions(contribData);
//             setTotalContributions(total);

//             // Week day names for y-axis (Saturday to Friday)
//             const weekDays = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
//             setWeeks(weekDays);

//             // Generate the heatmap grid first, then generate month labels from it
//             const heatmapGrid = groupDatesByWeek(dates);
//             const labels = generateMonthLabels(heatmapGrid);
//             setMonthLabels(labels);

//             // Simulate loading completion
//             setTimeout(() => {
//                 setIsLoading(false);
//             }, 100);
//         };

//         generateContributions();
//     }, [user, selectedYear]);

//     // Scroll to today when heatmap container is available and on medium/small screens
//     useEffect(() => {
//         const handleResize = () => {
//             // Check if screen width is medium or small (less than 1024px)
//             if (window.innerWidth < 1024) {
//                 setTimeout(scrollToToday, 100);
//             }
//         };

//         // Initial scroll
//         handleResize();

//         // Add resize listener
//         window.addEventListener('resize', handleResize);

//         return () => {
//             window.removeEventListener('resize', handleResize);
//         };
//     }, [heatmapContainer, selectedYear]);

//     const getColorIntensity = (count) => {
//         if (count === 0) return 'bg-gray-100';
//         if (count <= 10) return 'bg-green-200';
//         if (count <= 20) return 'bg-green-400';
//         if (count <= 30) return 'bg-green-600';
//         return 'bg-green-800';
//     };

//     const getTooltipText = (date, count) => {
//         const formattedDate = format(new Date(date), 'MMMM d, yyyy');

//         if (count === 0) {
//             return `No recommendations on ${formattedDate}`;
//         } else if (count === 1) {
//             return `1 recommendation on ${formattedDate}`;
//         } else {
//             return `${count} recommendations on ${formattedDate}`;
//         }
//     };

//     // Generate the heatmap grid data (weeks as columns, days as rows)
//     const generateHeatmapGrid = () => {
//         const dates = generateDateRange(selectedYear);
//         return groupDatesByWeek(dates);
//     };

//     const heatmapGrid = generateHeatmapGrid();

//     // Handle year selection - only allow clicking on different years
//     const handleYearSelect = (year) => {
//         if (year !== selectedYear) {
//             setSelectedYear(year);
//             setIsLoading(true); // Set loading when year changes
//         }
//     };

//     // Show loading or no data message if user is not logged in or has no data
//     if (!user?.user_id) {
//         return (
//             <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
//                 <div className="text-center py-8">
//                     <p className="text-gray-500">Please log in to view your recommendations activity.</p>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
//             <div className="mb-3 md:mb-5 drop-shadow">
//                 <div>
//                     <h3 className="md:text-lg font-semibold">SMS Recommendations Activity</h3>
//                     <div className="md:flex justify-between items-center gap-3">
//                         <p className="text-sm">Visualization of your daily AI-generated recommendations</p>
//                         <p><strong>{totalContributions}</strong> recommendations in the last year</p> {/* {selectedYear} */}
//                     </div>
//                 </div>
//             </div>

//             <div className="flex flex-col lg:flex-row justify-between lg:justify-center gap-4 lg:gap-10">
//                 {/* Heatmap container */}
//                 {isLoading ? (
//                     // Loading state for heatmap
//                     <div className="w-full max-w-7xl">
//                         <div className="flex items-start">
//                             {/* Y-axis labels */}
//                             <div className="flex flex-col gap-y-[0.43rem] justify-evenly mr-1.5 mt-5">
//                                 {['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day) => (
//                                     <div key={day} className="text-sm h-4 w-8 flex items-center justify-end font-medium drop-shadow">
//                                         {day}
//                                     </div>
//                                 ))}
//                             </div>

//                             <div className="flex-1 overflow-hidden">
//                                 <div className="overflow-x-auto">
//                                     <div className="min-w-max">
//                                         {/* X-axis labels loading */}
//                                         <div className="flex mb-1 pl-1">
//                                             {['Jan', '', '', '', '', 'Feb', '', '', '', 'Mar', '', '', '', '', 'Apr', '', '', '', 'May', '', '', '', '', 'Jun', '', '', '', 'Jul', '', '', '', '', 'Aug', '', '', '', '', 'Sep', '', '', '', 'Oct', '', '', '', 'Nov', '', '', '', 'Dec'].map((month, index) => (
//                                                 <div
//                                                     key={index}
//                                                     className="text-sm font-medium drop-shadow min-w-[1.3rem] flex-shrink-0"
//                                                 >
//                                                     {month}
//                                                 </div>
//                                             ))}
//                                         </div>

//                                         {/* Heatmap grid loading */}
//                                         <div className="flex gap-1.5 min-w-max pl-1 pr-1 pb-1">
//                                             {Array.from({ length: 52 }).map((_, weekIndex) => (
//                                                 <div key={weekIndex} className="flex flex-col gap-1.5 drop-shadow">
//                                                     {Array.from({ length: 7 }).map((_, dayIndex) => (
//                                                         <div
//                                                             key={dayIndex}
//                                                             className="w-4 h-4 bg-gray-100 rounded-sm animate-pulse"
//                                                         />
//                                                     ))}
//                                                 </div>
//                                             ))}
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Loading message */}
//                         <div className="block lg:hidden text-center mt-1 text-sm">
//                             Loading recommendations data...
//                         </div>
//                     </div>
//                 ) : totalContributions > 0 ? (
//                     <div className="w-full max-w-7xl">
//                         <div className="flex items-start">
//                             {/* Y-axis labels */}
//                             <div className="flex flex-col gap-y-[0.43rem] justify-evenly mr-1.5 mt-5">
//                                 {weeks.map((day) => (
//                                     <div key={day} className="text-sm h-4 w-8 flex items-center justify-end font-medium drop-shadow">
//                                         {day}
//                                     </div>
//                                 ))}
//                             </div>

//                             <div className="flex-1 overflow-hidden">
//                                 {/* Combined scrollable container for both month labels and heatmap */}
//                                 <div
//                                     ref={setHeatmapContainer}
//                                     className="overflow-x-auto"
//                                 >
//                                     <div className="min-w-max">
//                                         {/* X-axis labels */}
//                                         <div className="flex mb-1 pl-1">
//                                             {monthLabels.map((label, index) => (
//                                                 <div
//                                                     key={`${label}-${index}`}
//                                                     className="text-sm font-medium drop-shadow min-w-[1.3rem] flex-shrink-0"
//                                                 >
//                                                     {label}
//                                                 </div>
//                                             ))}
//                                         </div>

//                                         {/* Heatmap grid */}
//                                         <div className="flex gap-1.5 min-w-max pl-1 pr-1 pb-1">
//                                             {heatmapGrid.map((week, weekIndex) => (
//                                                 <div key={weekIndex} className="flex flex-col gap-1.5 drop-shadow">
//                                                     {week.map((dateObj, dayIndex) => {
//                                                         const count = contributions[dateObj.date] || 0;
//                                                         return (
//                                                             <div
//                                                                 key={dateObj.date}
//                                                                 className={`w-4 h-4 ${getColorIntensity(count)} rounded-sm relative group transition-all duration-200 hover:scale-105 hover:shadow-lg hover:z-10 ${dateObj.isPlaceholder ? 'opacity-0' : 'cursor-pointer'}`}
//                                                                 title={getTooltipText(dateObj.date, count)}
//                                                             />
//                                                         );
//                                                     })}
//                                                 </div>
//                                             ))}
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Scroll indicator for mobile */}
//                         <div className="lg:hidden flex justify-center items-center gap-2 mt-1 text-xs font-medium">
//                             <span>← Scroll to see older dates</span>
//                         </div>
//                     </div>
//                 ) : (
//                     <div className="w-full max-w-7xl lg:pt-[4.5rem]">
//                         <div className="max-w-[37rem] w-full mx-auto text-sm text-red-800 text-center p-2 bg-red-100 rounded-lg customized-shadow mb-2 lg:mb-0">
//                             <p className="drop-shadow">
//                                 No recommendations found for {selectedYear}.
//                                 {selectedYear === new Date().getFullYear() ?
//                                     " Start generating AI recommendations to see your activity!" :
//                                     " This year doesn't have any recommendation data."
//                                 }
//                             </p>
//                         </div>
//                     </div>
//                 )}

//                 {/* Year Selector */}
//                 <div className="w-full max-w-full lg:w-0 flex lg:flex-col justify-between lg:justify-start items-center gap-2 drop-shadow">
//                     <div className="text-sm font-semibold truncate">
//                         Select Year
//                     </div>
//                     <div className="flex lg:flex-col gap-2 md:gap-x-4 lg:gap-2.5">
//                         {availableYears.map(year => {
//                             const hasData = hasYearData(year);
//                             const isCurrentYear = year === new Date().getFullYear();
//                             const isSelected = year === selectedYear;

//                             return (
//                                 <button
//                                     key={year}
//                                     onClick={() => handleYearSelect(year)}
//                                     className={`px-3 py-1 text-sm font-medium rounded-md transition-all duration-200 ${isSelected
//                                         ? 'bg-green-600 text-white customized-shadow cursor-default'
//                                         : 'bg-gray-100 hover:bg-green-200 drop-shadow hover:shadow-sm cursor-pointer'
//                                         }`}
//                                     title={isSelected ? `Currently viewing ${year}` : (hasData ? `View ${year} recommendations` : `No recommendations data for ${year}`)}
//                                     disabled={isSelected}
//                                 >
//                                     {year}
//                                     {isCurrentYear && <span className="ml-1 text-sm animate-pulse">●</span>}
//                                 </button>
//                             );
//                         })}
//                     </div>
//                 </div>
//             </div>

//             {/* Legend */}
//             <div className="flex justify-center lg:justify-between mt-5 gap-6 font-medium border-t border-gray-200 pt-5 drop-shadow rounded-t-lg">
//                 {/* Usage guidance */}
//                 <div className="hidden lg:block text-sm text-center font-medium">
//                     Hover over squares to see details<strong className="mx-1.5">•</strong>Click on years to switch between them
//                 </div>

//                 {/* Legend container */}
//                 <div className="flex items-center gap-4">
//                     {/* Each legend item */}
//                     {[
//                         { color: 'bg-gray-100 border border-gray-200', label: '0', title: 'No recommendations' },
//                         { color: 'bg-green-200', label: '1-10', title: 'Low recommendations' },
//                         { color: 'bg-green-400', label: '10-20', title: 'Moderate recommendations' },
//                         { color: 'bg-green-600', label: '20-30', title: 'High recommendations' },
//                         { color: 'bg-green-800', label: '30+', title: 'Very high recommendations' },
//                     ].map((item, index) => (
//                         <div key={index} className="flex flex-col items-center gap-1" title={item.title}>
//                             <div
//                                 className={`w-4 h-4 ${item.color} rounded-sm transition-all duration-200 hover:scale-110 hover:shadow-sm cursor-pointer drop-shadow`}
//                             ></div>
//                             <span className="text-sm">{item.label}</span>
//                         </div>
//                     ))}
//                 </div>
//             </div>

//             {/* Usage guidance */}
//             <div className="block lg:hidden text-sm text-center font-medium mt-3">
//                 Hover over squares to see details<strong className="mx-1.5">•</strong>Click on years to switch between them
//                 <span className="lg:hidden inline-block"><strong className="mx-1.5">•</strong>Scroll horizontally to navigate</span>
//             </div>
//         </div>
//     );
// };

// export default AIRecommendations;