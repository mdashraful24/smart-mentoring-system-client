import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useMemo, useCallback, useEffect } from 'react';
import { X, RotateCcw, ChevronLeft, ChevronRight, Search, Filter, FunnelPlus, FunnelX, Bot } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../../../../Hooks/useAuth';
import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
import { Helmet } from 'react-helmet-async';
import { format } from 'date-fns';
import { showAlert } from '../../../../Utilities/alertConfig';
import SearchBar from '../../../../Shared/SearchBar/SearchBar';

// Priority badges showing control
const PRIORITY_BADGE_CONFIG = {
    showHigh: true,
    showMedium: false,
    showLow: false
};

const AIRecommendationsTable = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [filters, setFilters] = useState({
        category: 'all',
        priority: 'all',
        search: '',
        page: 1,
        limit: 10,
        is_resolved: 'all'
    });

    const [searchInput, setSearchInput] = useState('');
    const [selectedRecommendation, setSelectedRecommendation] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false);

    useEffect(() => {
        if (showModal) {
            const scrollY = window.scrollY;
            const body = document.body;

            body.style.position = 'fixed';
            body.style.top = `-${scrollY}px`;
            body.style.width = '100%';
            body.style.overflow = 'hidden';

            return () => {
                body.style.position = '';
                body.style.top = '';
                body.style.width = '';
                body.style.overflow = '';
                window.scrollTo(0, scrollY);
            };
        }
    }, [showModal]);

    // Mutation for resolving recommendations
    const resolveMutation = useMutation({
        mutationFn: async (recommendationId) => {
            const resolved_name =
                [user?.first_name, user?.last_name].filter(Boolean).join(' ') || "Advisor";

            const response = await axiosSecure.patch(
                `/ai-recommendations/${recommendationId}/resolve`,
                {
                    // resolved_by: user?.user_id,
                    // resolved_id: user?.user_id,
                    resolved_name: resolved_name,
                    resolved_email: user?.email,
                    resolved_designation: user?.designation || 'Advisor',
                    resolved_department: user?.department,
                    resolution_notes: 'Viewed by advisor'
                }
            );

            return response.data;
        },
        onError: (error) => {
            // Only show error alert, no loading/success alerts needed
            showAlert.error(
                'Update Failed',
                'Failed to mark recommendation as viewed. Please try again.'
            );
        },
        // Silently update the cache without showing any success message
        onSuccess: (data, recommendationId) => {
            // Invalidate and refetch the recommendations to update the UI
            queryClient.invalidateQueries(['aiRecommendations', user?.user_id]);
        }
    });

    // Handle search submission
    const handleSearchSubmit = () => {
        setFilters(prev => ({
            ...prev,
            search: searchInput,
            page: 1
        }));
    };

    // Handle Enter key press in search input
    const handleSearchKeyPress = (e) => {
        if (e.key === 'Enter') {
            handleSearchSubmit();
        }
    };

    // Handle search input change
    const handleSearchChange = (value) => {
        setSearchInput(value);
    };

    // Clear search
    const handleClearSearch = () => {
        setSearchInput('');
        setFilters(prev => ({
            ...prev,
            search: '',
            page: 1
        }));
    };

    // Build query key with filters
    const queryKey = ['aiRecommendations', user?.user_id, filters];

    // Fetch data with filters
    const { data: recommendationsData, isLoading, isError, error, isFetching, isPreviousData } = useQuery({
        queryKey,
        queryFn: async () => {
            if (!user?.user_id) throw new Error('User not authenticated');

            const params = new URLSearchParams();
            Object.entries(filters).forEach(([key, value]) => {
                if (value !== '' && value !== null && value !== undefined && value !== 'all') {
                    params.append(key, value.toString());
                }
            });

            const res = await axiosSecure.get(`/ai-recommendations/store-data/mentor/${user.user_id}?${params}`);
            return res.data;
        },
        enabled: !!user?.user_id,
        retry: 2,
        keepPreviousData: true,
        staleTime: 5 * 60 * 1000, // 5 minutes
    });

    // Update filters
    const updateFilter = useCallback((key, value) => {
        setFilters(prev => ({
            ...prev,
            [key]: value,
            page: key === 'page' ? value : 1
        }));
    }, []);

    // Reset all filters
    const handleResetFilters = useCallback(() => {
        setFilters({
            category: 'all',
            priority: 'all',
            search: '',
            page: 1,
            limit: 10,
            is_resolved: 'all'
        });
        setSearchInput('');
    }, []);

    // Get categories and priorities from backend response
    const categories = useMemo(() => {
        const backendCategories = recommendationsData?.data?.filterOptions?.categories || [];
        // Filter out null, empty strings, and remove any existing 'all' values to avoid duplicates
        const validCategories = backendCategories.filter(cat =>
            cat && cat !== '' && cat !== 'all'
        );
        return ['all', ...validCategories.sort()];
    }, [recommendationsData]);

    const priorities = useMemo(() => {
        const backendPriorities = recommendationsData?.data?.filterOptions?.priorities || [];
        // Filter out null, empty strings, and remove any existing 'all' values to avoid duplicates
        const validPriorities = backendPriorities.filter(pri =>
            pri && pri !== '' && pri !== 'all'
        );
        return ['all', ...validPriorities.sort()];
    }, [recommendationsData]);

    // Get resolved status options based on actual data
    const resolvedOptions = useMemo(() => {
        return ['all', 'false', 'true'];
    }, []);

    // const resolvedOptions = useMemo(() => {
    //     if (!recommendationsData?.data?.recommendations) return ['all'];

    //     const recommendations = recommendationsData.data.recommendations;
    //     const hasNew = recommendations.some(rec => !rec.is_resolved);
    //     const hasResolved = recommendations.some(rec => rec.is_resolved);

    //     const options = ['all'];
    //     if (hasNew) options.push('false');
    //     if (hasResolved) options.push('true');

    //     return options;
    // }, [recommendationsData]);

    // Get priority counts from backend
    const priorityCounts = useMemo(() => {
        return recommendationsData?.data?.priorityCounts || {
            high: 0,
            medium: 0,
            low: 0
        };
    }, [recommendationsData]);

    // Get counts for resolved status
    const resolvedCounts = useMemo(() => {
        if (!recommendationsData?.data?.recommendations) {
            return { new: 0, resolved: 0 };
        }

        const recommendations = recommendationsData.data.recommendations;
        return {
            new: recommendations.filter(rec => !rec.is_resolved).length,
            resolved: recommendations.filter(rec => rec.is_resolved).length
        };
    }, [recommendationsData]);

    // Processed data - now much simpler since backend handles everything
    const processedData = useMemo(() => {
        if (!recommendationsData?.data?.recommendations) return [];

        return recommendationsData.data.recommendations.map(r => ({
            ...r,
            studentName: r.student_name || 'Student Name',
            studentEmail: r.student_email || 'Student Email',
            studentDepartment: r.student_department || 'Student Department',
            studentSemester: r.student_semester || 'Student Semester',
            studentId: r.student_id || 'Student ID',
            category: r.category || 'other',
            priority: r.priority || 'medium',
            title: r.title || 'No Title',
            message: r.message || 'No message available',
            suggestion: r.suggestion || 'No suggestion provided',
            type: r.recommendation_type || 'general',
            createdAt: r.created_at || r.created_date || r.generated_at || new Date().toISOString(),
            is_resolved: r.is_resolved || false
        }));
    }, [recommendationsData]);

    // Pagination handlers
    const handleNextPage = () => {
        if (recommendationsData?.data?.pagination?.hasNext) {
            updateFilter('page', filters.page + 1);
        }
    };

    const handlePrevPage = () => {
        if (recommendationsData?.data?.pagination?.hasPrev) {
            updateFilter('page', filters.page - 1);
        }
    };

    // Modal handlers - UPDATED to automatically resolve when opening modal
    const handleViewDetails = async (recommendation) => {
        setSelectedRecommendation(recommendation);
        setShowModal(true);
        setTimeout(() => setIsModalVisible(true), 10);

        // Automatically mark as resolved when viewing details, but only if not already resolved
        if (recommendation.id && !recommendation.is_resolved) {
            try {
                await resolveMutation.mutateAsync(recommendation.id);
                // The mutation will automatically update the cache and UI
            } catch (error) {
                // Error handling is done in the mutation's onError
                console.error('Failed to mark recommendation as resolved:', error);
            }
        }
    };

    const handleCloseModal = () => {
        setIsModalVisible(false);
        setTimeout(() => {
            setShowModal(false);
            setSelectedRecommendation(null);
        }, 300);
    };

    const handleViewStudent = (studentId) => {
        handleCloseModal();
        setTimeout(() => navigate(`/advisorAccess/student-monitoring/${studentId}`), 300);
    };

    // Skeleton Loader Component
    const SkeletonLoader = ({ className = "" }) => (
        <div className={`animate-pulse bg-gray-300 rounded ${className}`}> </div>
    );

    // Priority Badge Component
    const PriorityBadge = ({ priority }) => {
        const safePriority = priority || 'medium';
        const styles = {
            high: 'bg-red-100 text-red-700 border border-red-400',
            medium: 'bg-amber-100 text-amber-700 border border-amber-400',
            low: 'bg-emerald-100 text-emerald-700 border border-emerald-400',
        };
        return (
            <span className={`px-2 py-0.5 text-xs rounded-full ${styles[safePriority] || styles.medium}`}>
                {safePriority.charAt(0).toUpperCase() + safePriority.slice(1)}
            </span>
        );
    };

    // Category Badge Component
    const CategoryBadge = ({ category }) => {
        const safeCategory = category || 'other';
        const styles = {
            academic: 'bg-blue-100 text-blue-700 border border-blue-400',
            financial: 'bg-purple-100 text-purple-700 border border-purple-400',
            attendance: 'bg-orange-100 text-orange-700 border border-orange-400',
            risk: 'bg-rose-100 text-rose-700 border border-rose-400',
            other: 'bg-gray-100 text-gray-700 border border-gray-400',
        };
        return (
            <span className={`px-2 py-0.5 text-xs rounded-full ${styles[safeCategory] || styles.other}`}>
                {safeCategory.charAt(0).toUpperCase() + safeCategory.slice(1)}
            </span>
        );
    };

    // Priority Filter Badge component
    const PriorityFilterBadge = ({ priority, count, isSelected, onClick }) => {
        const getPriorityStyles = (priority) => {
            const styles = {
                high: {
                    base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
                    selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700',
                    badge: 'bg-red-600 text-white'
                },
                medium: {
                    base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
                    selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700',
                    badge: 'bg-red-600 text-white'
                },
                low: {
                    base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
                    selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700',
                    badge: 'bg-red-600 text-white'
                },
                all: {
                    base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
                    selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700',
                    badge: 'bg-red-600 text-white'
                }
            };
            return styles[priority] || styles.all;
        };

        const styles = getPriorityStyles(priority);
        const displayText = priority === 'all' ? 'All' : priority.charAt(0).toUpperCase() + priority.slice(1);

        // Control badge visibility based on config
        const shouldShowBadge =
            count > 0 &&
            priority !== 'all' &&
            (
                (priority === 'high' && PRIORITY_BADGE_CONFIG.showHigh) ||
                (priority === 'medium' && PRIORITY_BADGE_CONFIG.showMedium) ||
                (priority === 'low' && PRIORITY_BADGE_CONFIG.showLow)
            );

        return (
            <button
                onClick={onClick}
                className={`relative px-3 py-1.5 text-sm font-semibold rounded-lg border transition-all customized-shadow ${isSelected
                    ? styles.selected
                    : `bg-white ${styles.base}`
                    }`}
            >
                {displayText}
                {shouldShowBadge && (
                    <span className="absolute -top-0 -right-0">
                        <div className="w-3 h-3 bg-red-600 rounded-full shadow-lg"></div>
                        <div className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-600 rounded-full opacity-75 animate-ping"></div>
                    </span>
                    // <span className={`absolute -top-2 -right-2 min-w-5 h-5 flex items-center justify-center px-1 text-xs rounded-full ${styles.badge} font-bold`}>
                    //     {count > 99 ? '99+' : count}
                    // </span>
                )}
            </button>
        );
    };

    // Resolved Status Filter Badge component
    const ResolvedFilterBadge = ({ status, count, isSelected, onClick }) => {
        const getResolvedStyles = (status) => {
            const styles = {
                all: {
                    base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
                    selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
                },
                false: {
                    base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
                    selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
                },
                true: {
                    base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
                    selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
                }
            };
            return styles[status] || styles.all;
        };

        const styles = getResolvedStyles(status);

        // Determine display text based on status
        const displayText = {
            all: 'All',
            false: 'New',
            true: 'Resolved'
        }[status];

        return (
            <button
                onClick={onClick}
                className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-all customized-shadow ${isSelected
                    ? styles.selected
                    : `bg-white ${styles.base}`
                    }`}
            >
                {displayText}
                {status !== 'all' && (
                    <span className="text-xs opacity-75 ml-1">
                        {/* ({count}) */}
                    </span>
                )}
            </button>
        );
    };

    // // Resolved Status Filter Badge component
    // const ResolvedFilterBadge = ({ status, count, isSelected, onClick }) => {
    //     const getResolvedStyles = (status) => {
    //         const styles = {
    //             all: {
    //                 base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
    //                 selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
    //             },
    //             false: {
    //                 base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
    //                 selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
    //             },
    //             true: {
    //                 base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
    //                 selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
    //             }
    //         };
    //         return styles[status] || styles.all;
    //     };

    //     const styles = getResolvedStyles(status);

    //     // Determine display text based on status
    //     const displayText = {
    //         all: 'All',
    //         false: 'New',
    //         true: 'Resolved'
    //     }[status];

    //     return (
    //         <button
    //             onClick={onClick}
    //             className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-all customized-shadow ${isSelected
    //                 ? styles.selected
    //                 : `bg-white ${styles.base}`
    //                 }`}
    //         >
    //             {displayText}
    //             {status !== 'all' && count > 0 && (
    //                 <span className="text-xs opacity-75">
    //                     {/* ({count}) */}
    //                 </span>
    //             )}
    //         </button>
    //     );
    // };

    // Get priority badge styles for modal
    const getPriorityBadge = (priority) => {
        const safePriority = priority || 'medium';
        const styles = {
            high: 'bg-red-100 text-red-800 border border-red-400',
            medium: 'bg-yellow-100 text-yellow-800 border border-yellow-400',
            low: 'bg-green-200 text-green-800 border border-green-400'
        };
        return styles[safePriority] || styles.medium;
    };

    // Show loading skeleton for entire table when data is loading
    if (isLoading) {
        return (
            <div className="space-y-4 bg-white p-4 rounded-xl customized-shadow">
                <Helmet>
                    <title>AI Recommendations | Advisor Access | Smart Mentoring System </title>
                </Helmet>

                {/* Filters Skeleton */}
                <div className="flex flex-col lg:flex-row justify-between lg:items-start gap-5">
                    <div className="flex flex-col md:flex-row gap-5 lg:gap-12 flex-1 lg:max-w-5xl">
                        {/* Category Filters Skeleton */}
                        <div className="md:flex-1 lg:flex-none">
                            <SkeletonLoader className="w-32 h-4 mb-2" />
                            <div className="flex flex-wrap gap-2">
                                {[1, 2, 3, 4].map(i => (
                                    <SkeletonLoader key={`skeleton-category-${i}`} className="w-20 h-8" />
                                ))}
                            </div>
                        </div>

                        {/* Priority Filters Skeleton */}
                        <div className="md:flex-1 lg:flex-none">
                            <SkeletonLoader className="w-32 h-4 mb-2" />
                            <div className="flex flex-wrap gap-2">
                                {[1, 2, 3, 4].map(i => (
                                    <SkeletonLoader key={`skeleton-priority-${i}`} className="w-16 h-8" />
                                ))}
                            </div>
                        </div>

                        {/* Resolved Filter Skeleton */}
                        <div className="md:flex-1 lg:flex-none">
                            <SkeletonLoader className="w-32 h-4 mb-2" />
                            <div className="flex flex-wrap gap-2">
                                {[1, 2, 3].map(i => (
                                    <SkeletonLoader key={`skeleton-resolved-${i}`} className="w-20 h-8" />
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className='flex flex-row items-end gap-5'>
                        {/* Search Skeleton */}
                        <div className='w-full'>
                            <SkeletonLoader className="w-32 h-4 mb-2" />
                            <div className="flex gap-2">
                                <SkeletonLoader className="lg:w-48 w-full h-9" />
                                <SkeletonLoader className="w-12 md:w-10 h-9" />
                            </div>
                        </div>

                        {/* Reset Button */}
                        <div>
                            <div></div>
                            <SkeletonLoader className="w-10 h-9" />
                        </div>
                    </div>
                </div>

                {/* Table Skeleton */}
                <div className="overflow-hidden border border-gray-200 bg-white shadow-sm">
                    <div className="max-h-[56vh] md:max-h-[60vh] lg:max-h-[68vh] overflow-x-auto">
                        <table className="min-w-full text-sm whitespace-nowrap">
                            <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-bold tracking-wider uppercase sticky top-0 z-10">
                                <tr>
                                    <th className="px-4 py-3.5"> SL </th>
                                    <th className="px-4 py-3.5"> Student ID </th>
                                    <th className="px-4 py-3.5"> Student Name </th>
                                    <th className="px-4 py-3.5"> Student Email </th>
                                    <th className="px-4 py-3.5"> Priority </th>
                                    <th className="px-4 py-3.5"> Category </th>
                                    <th className="px-4 py-3.5"> Title </th>
                                    <th className="px-4 py-3.5"> Recommendation </th>
                                    <th className="px-4 py-3.5"> Status </th>
                                    <th className="px-4 py-3.5"> Date </th>
                                </tr>
                            </thead>
                            <tbody>
                                {[1, 2, 3, 4, 5, 6, 7, 8].map((row, i) => (
                                    <tr key={`skeleton-row-${i}`} className="border-b">
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-6 h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-[5.8rem] h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-[7.5rem] h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-[7.8rem] h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-[4.5rem] h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-[5rem] h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-[4rem] h-6" />
                                        </td>
                                        <td className="px-4 py-3.5 max-w-[180px]">
                                            <SkeletonLoader className="w-full h-6" />
                                        </td>
                                        <td className="px-4 py-3.5 max-w-[220px]">
                                            <SkeletonLoader className="w-full h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-full h-6" />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    }

    // Error state
    if (isError) {
        return (
            <div className="p-8 bg-red-50 border border-red-200 rounded-xl text-center text-red-700">
                <h3 className="text-lg font-semibold mb-2"> Failed to load recommendations </h3>
                <p> {error?.message || 'Unknown error occurred'} </p>
                <button
                    onClick={() => window.location.reload()}
                    className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                    Retry
                </button>
            </div>
        );
    }

    // Check if data exists and has recommendations
    if (!recommendationsData?.data?.recommendations?.length && !isFetching) {
        const hasActiveFilters = filters.category !== 'all' || filters.priority !== 'all' || filters.search !== '' || filters.is_resolved !== 'all';

        return (
            <div className="space-y-4 bg-white p-4 rounded-xl customized-shadow">
                <Helmet>
                    <title>AI Recommendations | Advisor Access | Smart Mentoring System </title>
                </Helmet>

                {/* Filters */}
                <div className="flex flex-col lg:flex-row justify-between lg:items-start gap-5">
                    <div className="flex flex-col md:flex-row gap-5 lg:gap-12 flex-1 lg:max-w-5xl">
                        {/* Category Filters */}
                        <div className="md:flex-1 lg:flex-none">
                            <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <Filter size={14} /> Filter by Category </h4>
                            <div className="flex flex-wrap gap-3">
                                {categories.map(c => (
                                    <button
                                        key={`category-${c}`}
                                        onClick={() => updateFilter('category', c)}
                                        className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-all ${filters.category === c
                                            ? 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
                                            : 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow'
                                            }`}
                                    >
                                        {c === 'all' ? 'All' : c.charAt(0).toUpperCase() + c.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Priority Filters */}
                        <div className="md:flex-1 lg:flex-none">
                            <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <FunnelPlus size={14} /> Filter by Priority </h4>
                            <div className="flex flex-wrap gap-3">
                                {priorities.map(p => (
                                    <PriorityFilterBadge
                                        key={`priority-${p}`}
                                        priority={p}
                                        count={priorityCounts[p] || 0}
                                        isSelected={filters.priority === p}
                                        onClick={() => updateFilter('priority', p)}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Resolved Status Filters */}
                        <div className="md:flex-1 lg:flex-none">
                            <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <FunnelX size={14} /> Filter by Status </h4>
                            <div className="flex flex-wrap gap-3">
                                {resolvedOptions.map(status => (
                                    <ResolvedFilterBadge
                                        key={`resolved-${status}`}
                                        status={status}
                                        count={status === 'false' ? resolvedCounts.new :
                                            status === 'true' ? resolvedCounts.resolved : 0}
                                        isSelected={filters.is_resolved === status}
                                        onClick={() => updateFilter('is_resolved', status)}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-row items-end gap-5">
                        {/* Search */}
                        <div className='w-full'>
                            <h4 className="text-sm font-semibold mb-2"> Search by Student ID </h4>
                            <div className="flex gap-2">
                                {/* <div className="relative lg:w-52 w-full">
                                    <input
                                        type="text"
                                        placeholder="Searching..."
                                        value={searchInput}
                                        onChange={e => handleSearchChange(e.target.value)}
                                        onKeyPress={handleSearchKeyPress}
                                        className="px-3 py-1.5 bg-gray-50 border border-gray-500 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-600 placeholder:text-black w-full"
                                    />
                                </div> */}

                                <SearchBar
                                    value={searchInput}
                                    onChange={e => handleSearchChange(e.target.value)}
                                    onKeyPress={handleSearchKeyPress}
                                    placeholder="Searching..."
                                    width="w-full lg:w-44"
                                    focusWidth="w-full lg:w-52"
                                />
                                <button
                                    onClick={handleSearchSubmit}
                                    disabled={!searchInput.trim()}
                                    className={`flex items-center gap-1 px-2.5 py-1.5 text-sm font-semibold rounded-lg border transition-all ${!searchInput.trim()
                                        ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                                        : 'bg-gradient-to-b from-teal-700 to-teal-950 text-white border-teal-700 hover:bg-gradient-to-br customized-shadow'
                                        }`}
                                >
                                    <Search size={20} />
                                </button>
                                {filters.search && (
                                    <button
                                        onClick={handleClearSearch}
                                        className="flex items-center gap-1 px-2.5 py-1.5 text-sm font-semibold text-red-600 bg-white border-2 border-red-600 rounded-lg hover:bg-red-50 transition-all customized-shadow"
                                        title='Clear'
                                    >
                                        <X size={20} />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Reset Button */}
                        <div>
                            <button
                                onClick={handleResetFilters}
                                disabled={filters.category === 'all' && filters.priority === 'all' && !filters.search && !searchInput && filters.is_resolved === 'all'}
                                className={`flex items-center gap-2 px-2.5 py-[0.41rem] text-sm font-semibold rounded-lg border transition-all ${filters.category === 'all' && filters.priority === 'all' && !filters.search && !searchInput && filters.is_resolved === 'all'
                                    ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                                    : 'bg-white font-semibold text-red-600 border-2 border-red-500 hover:bg-red-50 customized-shadow'
                                    }`}
                                title='Reset All'
                            >
                                <RotateCcw size={20} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Empty State */}
                <div className="p-5 md:p-32 w-full flex flex-col justify-center items-center text-center bg-white border border-gray-400 rounded-xl">
                    <Bot size={40} className="animate-bounce" />
                    <h3 className="text-lg font-semibold mb-2">
                        {hasActiveFilters ? 'No Matching Recommendations' : 'No AI Recommendations'}
                    </h3>
                    <p className="mb-4">
                        {hasActiveFilters
                            ? 'No recommendations found matching your current filters. Try adjusting your search or filters.'
                            : 'No recommendations found for your students.'
                        }
                    </p>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="space-y-4 bg-white p-4 rounded-lg customized-shadow">
                <Helmet>
                    <title>AI Recommendations | Advisor Access | Smart Mentoring System </title>
                </Helmet>

                {/* Filters */}
                <div className="flex flex-col lg:flex-row justify-between lg:items-start gap-5">
                    <div className="flex flex-col md:flex-row gap-5 lg:gap-12 flex-1 lg:max-w-5xl">
                        {/* Category Filters */}
                        <div className="md:flex-1 lg:flex-none">
                            <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <Filter size={14} /> Filter by Category </h4>
                            <div className="flex flex-wrap gap-3">
                                {categories.map(c => (
                                    <button
                                        key={`category-${c}`}
                                        onClick={() => updateFilter('category', c)}
                                        className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-all ${filters.category === c
                                            ? 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
                                            : 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow'
                                            }`}
                                    >
                                        {c === 'all' ? 'All' : c.charAt(0).toUpperCase() + c.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Priority Filters */}
                        <div className="md:flex-1 lg:flex-none">
                            <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <FunnelPlus size={14} /> Filter by Priority </h4>
                            <div className="flex flex-wrap gap-3">
                                {priorities.map(p => (
                                    <PriorityFilterBadge
                                        key={`priority-${p}`}
                                        priority={p}
                                        count={priorityCounts[p] || 0}
                                        isSelected={filters.priority === p}
                                        onClick={() => updateFilter('priority', p)}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Resolved Status Filters */}
                        <div className="md:flex-1 lg:flex-none">
                            <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <FunnelX size={14} /> Filter by Status </h4>
                            <div className="flex flex-wrap gap-3">
                                {resolvedOptions.map(status => (
                                    <ResolvedFilterBadge
                                        key={`resolved-${status}`}
                                        status={status}
                                        count={status === 'false' ? resolvedCounts.new :
                                            status === 'true' ? resolvedCounts.resolved : 0}
                                        isSelected={filters.is_resolved === status}
                                        onClick={() => updateFilter('is_resolved', status)}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-row items-end gap-5">
                        {/* Search */}
                        <div className='w-full'>
                            <h4 className="text-sm font-semibold mb-2"> Search by Student ID </h4>
                            <div className="flex gap-2">
                                {/* <div className="relative lg:w-52 w-full">
                                    <input
                                        type="text"
                                        placeholder="Searching..."
                                        value={searchInput}
                                        onChange={e => handleSearchChange(e.target.value)}
                                        onKeyPress={handleSearchKeyPress}
                                        className="px-3 py-1.5 bg-gray-50 border border-gray-500 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-600 placeholder:text-black w-full"
                                    />
                                </div> */}

                                <SearchBar
                                    value={searchInput}
                                    onChange={e => handleSearchChange(e.target.value)}
                                    onKeyPress={handleSearchKeyPress}
                                    placeholder="Searching..."
                                    width="w-full lg:w-44"
                                    focusWidth="w-full lg:w-52"
                                />
                                <button
                                    onClick={handleSearchSubmit}
                                    disabled={!searchInput.trim()}
                                    className={`flex items-center gap-1 px-2.5 py-1.5 text-sm font-semibold rounded-lg border transition-all ${!searchInput.trim()
                                        ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                                        : 'bg-gradient-to-b from-teal-700 to-teal-950 text-white border-teal-700 hover:bg-gradient-to-br customized-shadow'
                                        }`}
                                >
                                    <Search size={20} />
                                </button>
                                {filters.search && (
                                    <button
                                        onClick={handleClearSearch}
                                        className="flex items-center gap-1 px-2.5 py-1.5 text-sm font-semibold text-red-600 bg-white border-2 border-red-600 rounded-lg hover:bg-red-50 transition-all customized-shadow"
                                        title='Clear'
                                    >
                                        <X size={20} />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Reset Button */}
                        <div>
                            <button
                                onClick={handleResetFilters}
                                disabled={filters.category === 'all' && filters.priority === 'all' && !filters.search && !searchInput && filters.is_resolved === 'all'}
                                className={`flex items-center gap-2 px-2.5 py-[0.41rem] disabled:py-2 text-sm font-semibold rounded-lg border transition-all ${filters.category === 'all' && filters.priority === 'all' && !filters.search && !searchInput && filters.is_resolved === 'all'
                                    ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                                    : 'bg-white font-semibold text-red-600 border-2 border-red-600 hover:bg-red-50 customized-shadow'
                                    }`}
                                title='Reset'
                            >
                                <RotateCcw size={20} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-hidden border border-gray-200 bg-white shadow-sm">
                    <div className="max-h-[56vh] md:max-h-[66vh] lg:max-h-[63vh] overflow-x-auto">
                        <table className="min-w-full text-sm whitespace-nowrap">
                            <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-bold tracking-wider uppercase sticky top-0 z-10">
                                <tr>
                                    <th className="px-4 py-3.5"> SL </th>
                                    <th className="px-4 py-3.5"> Student ID </th>
                                    <th className="px-4 py-3.5"> Student Name </th>
                                    <th className="px-4 py-3.5"> Student Email </th>
                                    <th className="px-4 py-3.5"> Priority </th>
                                    <th className="px-4 py-3.5"> Category </th>
                                    <th className="px-4 py-3.5"> Title </th>
                                    <th className="px-4 py-3.5"> Recommendation </th>
                                    <th className="px-4 py-3.5 text-center"> Status </th>
                                    <th className="px-4 py-3.5"> Date </th>
                                </tr>
                            </thead>
                            <tbody>
                                {processedData.map((r, i) => (
                                    <tr
                                        key={`${r.id}-${i}-${filters.page}`}
                                        className={`border-b hover:bg-teal-50 transition-colors cursor-pointer ${r.is_resolved ? 'bg-gray-50 opacity-75' : ''
                                            }`}
                                        onClick={() => handleViewDetails(r)}
                                    >
                                        <td className="px-4 py-3.5"> {(filters.page - 1) * filters.limit + i + 1}</td>
                                        <td className="px-4 py-3.5 text-teal-800 font-bold"> {r.studentId} </td>
                                        <td className="px-4 py-3.5"> {r.studentName} </td>
                                        <td className="px-4 py-3.5"> {r.studentEmail} </td>
                                        <td className="px-4 py-3.5 font-bold"> <PriorityBadge priority={r.priority} /></td>
                                        <td className="px-4 py-3.5 font-bold"> <CategoryBadge category={r.category} /></td>
                                        <td className="px-4 py-3.5 font-semibold max-w-[180px]">
                                            <p className="truncate"> {r.title} </p>
                                        </td>
                                        <td className="px-4 py-3.5 max-w-[220px]">
                                            <p className="truncate" title={r.message}> {r.message} </p>
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${r.is_resolved
                                                ? 'bg-blue-100 text-blue-700 border border-blue-400'
                                                : 'bg-green-100 text-green-700 border border-green-400'
                                                }`}>
                                                {r.is_resolved ? 'Resolved' : 'New'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5"> {format(new Date(r.createdAt), "MMM d, yyyy")} </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {recommendationsData?.data?.pagination && recommendationsData.data.pagination.totalPages > 1 && (
                        <div className="flex flex-col sm:flex-row justify-between items-center p-2 border-t border-gray-200 bg-gray-50 gap-3">
                            <div className="text-sm">
                                Showing <strong>{processedData.length}</strong> of <strong>{recommendationsData.data.totalCount}</strong> results
                                {filters.search && (
                                    <span className="ml-2">for "<strong>{filters.search}</strong>" </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handlePrevPage}
                                    disabled={!recommendationsData.data.pagination.hasPrev || isFetching}
                                    className={`flex items-center gap-1 px-2 py-1 text-sm rounded-lg border transition-all ${!recommendationsData.data.pagination.hasPrev || isFetching
                                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        : 'bg-teal-100 text-gray-700 font-semibold hover:border-gray-400'
                                        }`}
                                >
                                    <ChevronLeft size={17} />
                                    <span className='hidden lg:block'>Previous</span>
                                </button>

                                <div className="flex items-center gap-1">
                                    <span className="px-2 py-1 text-sm font-semibold bg-gradient-to-b from-teal-900 to-gray-950 text-white rounded-md">
                                        {filters.page}
                                    </span>
                                    <span className="text-sm"> of {recommendationsData.data.pagination.totalPages} </span>
                                </div>

                                <button
                                    onClick={handleNextPage}
                                    disabled={!recommendationsData.data.pagination.hasNext || isFetching}
                                    className={`flex items-center gap-1 px-2 py-1 text-sm rounded-lg border transition-all ${!recommendationsData.data.pagination.hasNext || isFetching
                                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        : 'bg-teal-100 text-gray-700 font-semibold hover:border-gray-400'
                                        }`}
                                >
                                    <span className='hidden lg:block'>Next</span>
                                    <ChevronRight size={17} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Details Modal */}
            {showModal && (
                <div className={`fixed inset-0 flex items-center justify-center z-50 p-3 transition-all duration-300 ease-in-out ${isModalVisible ? 'bg-black bg-opacity-50' : 'bg-black bg-opacity-0'}`}>
                    <div className={`bg-white border rounded-xl shadow-xl w-full max-w-2xl max-h-[95vh] md:max-h-screen overflow-hidden overflow-y-auto mx-auto transform transition-all duration-300 ease-in-out ${isModalVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
                        {/* Modal Header */}
                        <div className="bg-gradient-to-b from-teal-900 to-gray-950 flex justify-between items-center text-white px-4 py-1.5 border-b border-gray-200 shadow">
                            <h3 className="text-lg font-semibold"> AI Recommendation Details </h3>
                            <button
                                onClick={handleCloseModal}
                                className="p-2 hover:bg-teal-800 rounded-lg transition-colors flex-shrink-0"
                                title='Close'
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="p-3 md:p-4 overflow-y-auto">
                            {/* Student Info */}
                            <h4 className="font-semibold mb-2"> Student Information </h4>
                            <div className="bg-gray-100 rounded-lg p-3 mb-3 md:mb-4">
                                <div className="flex flex-col md:grid md:grid-cols-2 gap-2 md:gap-3 text-sm">
                                    <div className="flex gap-2">
                                        <span>Name: </span>
                                        <span className="font-medium truncate"> {selectedRecommendation?.studentName} </span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>ID: </span>
                                        <span className="font-medium"> {selectedRecommendation?.studentId} </span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>Email: </span>
                                        <span className="font-medium truncate"> {selectedRecommendation?.studentEmail} </span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>Semester: </span>
                                        <span className="font-medium"> {selectedRecommendation?.studentSemester} </span>
                                    </div>
                                    <div className="md:col-span-2 space-x-2">
                                        <span>Department: </span>
                                        <span className="font-medium"> {selectedRecommendation?.studentDepartment} </span>
                                    </div>
                                </div>
                            </div>

                            {/* Recommendation Details */}
                            <h4 className="font-semibold mb-2"> Recommendation Details </h4>
                            <div className='bg-gray-100 rounded-lg p-3 mb-3 md:mb-4'>
                                <div className="flex flex-col md:grid md:grid-cols-2 gap-2 md:gap-3 text-sm capitalize">
                                    <div className="flex gap-2">
                                        <span>Title: </span>
                                        <span className="font-medium">
                                            {selectedRecommendation?.title}
                                        </span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>Priority: </span>
                                        <span className={`px-2 py-0.5 rounded-full text-xs text-center font-semibold ${getPriorityBadge(selectedRecommendation?.priority)}`}>
                                            {selectedRecommendation?.priority || 'medium'}
                                        </span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>Category: </span>
                                        <span className="font-medium"> {selectedRecommendation?.category || 'other'}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>Type: </span>
                                        <span className="font-medium"> {(selectedRecommendation?.type || '').replace('_', ' ')}</span>
                                    </div>
                                    {/* Show resolved status */}
                                    <div className="md:col-span-2 flex gap-2">
                                        <span>Status: </span>
                                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${selectedRecommendation?.is_resolved ? 'bg-blue-100 text-blue-700 border border-blue-400' : 'bg-green-100 text-green-700 border border-green-400'}`}>
                                            {selectedRecommendation?.is_resolved ? 'Resolved' : 'New'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* AI Analysis */}
                            <div className="mb-3 md:mb-4">
                                <h4 className="font-semibold mb-2"> AI Analysis </h4>
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                    <p className="text-sm font-medium leading-relaxed">
                                        {selectedRecommendation?.message}
                                    </p>
                                </div>
                            </div>

                            {/* Suggested Actions */}
                            <div>
                                <h4 className="font-semibold mb-2"> Suggested Actions </h4>
                                <div className="flex items-start gap-2 text-sm">
                                    <span className="text-red-600 flex-shrink-0">•</span>
                                    <span className="font-medium"> {selectedRecommendation?.suggestion} </span>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex flex-col md:flex-row justify-between items-stretch sm:items-center gap-5 px-4 py-3 border-t border-gray-200 bg-gray-50">
                            <div className="hidden md:block text-sm text-center">
                                AI - generated recommendation
                            </div>
                            <div className="flex flex-row justify-between gap-3 w-full md:w-auto">
                                <button
                                    onClick={handleCloseModal}
                                    className="bg-[#ffffff] hover:bg-gray-100 px-4 py-2 text-sm font-semibold rounded-lg shadow-md border-2 transition-colors duration-200"
                                >
                                    Close
                                </button>
                                <button
                                    onClick={() => handleViewStudent(selectedRecommendation?.studentId)}
                                    className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-b from-teal-700 to-teal-950 rounded-lg hover:bg-gradient-to-br transition-all duration-200 transform"
                                >
                                    Student Details
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default AIRecommendationsTable;












// // 🚨 This is final code
// import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// import { useState, useMemo, useCallback } from 'react';
// import { X, RotateCcw, ChevronLeft, ChevronRight, Search, Filter, FunnelPlus, FunnelX, Bot } from 'lucide-react';
// import { useNavigate } from 'react-router-dom';
// import useAuth from '../../../../Hooks/useAuth';
// import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
// import { Helmet } from 'react-helmet-async';
// import { showAlert } from '../../../../Utilities/alertConfig';

// // Priority badges showing control
// const PRIORITY_BADGE_CONFIG = {
//     showHigh: true,
//     showMedium: false,
//     showLow: false
// };

// const AIRecommendationsTable = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const navigate = useNavigate();
//     const queryClient = useQueryClient();

//     const [filters, setFilters] = useState({
//         category: 'all',
//         priority: 'all',
//         search: '',
//         page: 1,
//         limit: 10,
//         is_resolved: 'all' // New filter for resolved status
//     });

//     const [searchInput, setSearchInput] = useState('');
//     const [selectedRecommendation, setSelectedRecommendation] = useState(null);
//     const [showModal, setShowModal] = useState(false);
//     const [isModalVisible, setIsModalVisible] = useState(false);

//     // Mutation for resolving recommendations
//     const resolveMutation = useMutation({
//         mutationFn: async (recommendationId) => {
//             const resolved_name =
//                 [user?.first_name, user?.last_name].filter(Boolean).join(' ') || "Advisor";

//             const response = await axiosSecure.patch(
//                 `/ai-recommendations/${recommendationId}/resolve`,
//                 {
//                     // resolved_by: user?.user_id,
//                     // resolved_id: user?.user_id,
//                     resolved_name: resolved_name,
//                     resolved_email: user?.email,
//                     resolved_designation: user?.designation || 'Advisor',
//                     resolved_department: user?.department,
//                     resolution_notes: 'Viewed by advisor'
//                 }
//             );

//             return response.data;
//         },
//         onError: (error) => {
//             // Only show error alert, no loading/success alerts needed
//             showAlert.error(
//                 'Update Failed',
//                 'Failed to mark recommendation as viewed. Please try again.'
//             );
//         },
//         // Silently update the cache without showing any success message
//         onSuccess: (data, recommendationId) => {
//             // Invalidate and refetch the recommendations to update the UI
//             queryClient.invalidateQueries(['aiRecommendations', user?.user_id]);
//         }
//     });

//     // Handle search submission
//     const handleSearchSubmit = () => {
//         setFilters(prev => ({
//             ...prev,
//             search: searchInput,
//             page: 1
//         }));
//     };

//     // Handle Enter key press in search input
//     const handleSearchKeyPress = (e) => {
//         if (e.key === 'Enter') {
//             handleSearchSubmit();
//         }
//     };

//     // Handle search input change
//     const handleSearchChange = (value) => {
//         setSearchInput(value);
//     };

//     // Clear search
//     const handleClearSearch = () => {
//         setSearchInput('');
//         setFilters(prev => ({
//             ...prev,
//             search: '',
//             page: 1
//         }));
//     };

//     // Build query key with filters
//     const queryKey = ['aiRecommendations', user?.user_id, filters];

//     // Fetch data with filters
//     const { data: recommendationsData, isLoading, isError, error, isFetching, isPreviousData } = useQuery({
//         queryKey,
//         queryFn: async () => {
//             if (!user?.user_id) throw new Error('User not authenticated');

//             const params = new URLSearchParams();
//             Object.entries(filters).forEach(([key, value]) => {
//                 if (value !== '' && value !== null && value !== undefined && value !== 'all') {
//                     params.append(key, value.toString());
//                 }
//             });

//             const res = await axiosSecure.get(`/ai-recommendations/store-data/mentor/${user.user_id}?${params}`);
//             return res.data;
//         },
//         enabled: !!user?.user_id,
//         retry: 2,
//         keepPreviousData: true,
//         staleTime: 5 * 60 * 1000, // 5 minutes
//     });

//     // Update filters
//     const updateFilter = useCallback((key, value) => {
//         setFilters(prev => ({
//             ...prev,
//             [key]: value,
//             page: key === 'page' ? value : 1
//         }));
//     }, []);

//     // Reset all filters
//     const handleResetFilters = useCallback(() => {
//         setFilters({
//             category: 'all',
//             priority: 'all',
//             search: '',
//             page: 1,
//             limit: 10,
//             is_resolved: 'all'
//         });
//         setSearchInput('');
//     }, []);

//     // Get categories and priorities from backend response
//     const categories = useMemo(() => {
//         const backendCategories = recommendationsData?.data?.filterOptions?.categories || [];
//         // Filter out null, empty strings, and remove any existing 'all' values to avoid duplicates
//         const validCategories = backendCategories.filter(cat =>
//             cat && cat !== '' && cat !== 'all'
//         );
//         return ['all', ...validCategories.sort()];
//     }, [recommendationsData]);

//     const priorities = useMemo(() => {
//         const backendPriorities = recommendationsData?.data?.filterOptions?.priorities || [];
//         // Filter out null, empty strings, and remove any existing 'all' values to avoid duplicates
//         const validPriorities = backendPriorities.filter(pri =>
//             pri && pri !== '' && pri !== 'all'
//         );
//         return ['all', ...validPriorities.sort()];
//     }, [recommendationsData]);

//     // Get resolved status options
//     const resolvedOptions = useMemo(() => {
//         return ['all', 'false', 'true'];
//     }, []);

//     // Get priority counts from backend
//     const priorityCounts = useMemo(() => {
//         return recommendationsData?.data?.priorityCounts || {
//             high: 0,
//             medium: 0,
//             low: 0
//         };
//     }, [recommendationsData]);

//     // Processed data - now much simpler since backend handles everything
//     const processedData = useMemo(() => {
//         if (!recommendationsData?.data?.recommendations) return [];

//         return recommendationsData.data.recommendations.map(r => ({
//             ...r,
//             studentName: r.student_name || 'Student Name',
//             studentEmail: r.student_email || 'Student Email',
//             studentDepartment: r.student_department || 'Student Department',
//             studentSemester: r.student_semester || 'Student Semester',
//             studentId: r.student_id || 'Student ID',
//             category: r.category || 'other',
//             priority: r.priority || 'medium',
//             title: r.title || 'No Title',
//             message: r.message || 'No message available',
//             suggestion: r.suggestion || 'No suggestion provided',
//             type: r.recommendation_type || 'general',
//             createdAt: r.created_at || r.created_date || new Date().toISOString(),
//             is_resolved: r.is_resolved || false
//         }));
//     }, [recommendationsData]);

//     // Pagination handlers
//     const handleNextPage = () => {
//         if (recommendationsData?.data?.pagination?.hasNext) {
//             updateFilter('page', filters.page + 1);
//         }
//     };

//     const handlePrevPage = () => {
//         if (recommendationsData?.data?.pagination?.hasPrev) {
//             updateFilter('page', filters.page - 1);
//         }
//     };

//     // Modal handlers - UPDATED to automatically resolve when opening modal
//     const handleViewDetails = async (recommendation) => {
//         setSelectedRecommendation(recommendation);
//         setShowModal(true);
//         setTimeout(() => setIsModalVisible(true), 10);

//         // Automatically mark as resolved when viewing details, but only if not already resolved
//         if (recommendation.id && !recommendation.is_resolved) {
//             try {
//                 await resolveMutation.mutateAsync(recommendation.id);
//                 // The mutation will automatically update the cache and UI
//             } catch (error) {
//                 // Error handling is done in the mutation's onError
//                 console.error('Failed to mark recommendation as resolved:', error);
//             }
//         }
//     };

//     const handleCloseModal = () => {
//         setIsModalVisible(false);
//         setTimeout(() => {
//             setShowModal(false);
//             setSelectedRecommendation(null);
//         }, 300);
//     };

//     const handleViewStudent = (studentId) => {
//         handleCloseModal();
//         setTimeout(() => navigate(`/advisorAccess/student-monitoring/${studentId}`), 300);
//     };

//     // Skeleton Loader Component
//     const SkeletonLoader = ({ className = "" }) => (
//         <div className={`animate-pulse bg-gray-300 rounded ${className}`}> </div>
//     );

//     // Priority Badge Component
//     const PriorityBadge = ({ priority }) => {
//         const safePriority = priority || 'medium';
//         const styles = {
//             high: 'bg-red-100 text-red-700 border border-red-200',
//             medium: 'bg-amber-100 text-amber-700 border border-amber-200',
//             low: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
//         };
//         return (
//             <span className={`px-2.5 py-1 text-xs rounded-full ${styles[safePriority] || styles.medium}`}>
//                 {safePriority.charAt(0).toUpperCase() + safePriority.slice(1)}
//             </span>
//         );
//     };

//     // Category Badge Component
//     const CategoryBadge = ({ category }) => {
//         const safeCategory = category || 'other';
//         const styles = {
//             academic: 'bg-blue-100 text-blue-700 border border-blue-200',
//             financial: 'bg-purple-100 text-purple-700 border border-purple-200',
//             attendance: 'bg-orange-100 text-orange-700 border border-orange-200',
//             risk: 'bg-rose-100 text-rose-700 border border-rose-200',
//             other: 'bg-gray-100 text-gray-700 border border-gray-200',
//         };
//         return (
//             <span className={`px-2.5 py-1 text-xs rounded-full ${styles[safeCategory] || styles.other}`}>
//                 {safeCategory.charAt(0).toUpperCase() + safeCategory.slice(1)}
//             </span>
//         );
//     };

//     // Priority Filter Badge component
//     const PriorityFilterBadge = ({ priority, count, isSelected, onClick }) => {
//         const getPriorityStyles = (priority) => {
//             const styles = {
//                 high: {
//                     base: 'bg-white border-gray-300 hover:bg-red-100 customized-shadow',
//                     selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700',
//                     badge: 'bg-red-600 text-white'
//                 },
//                 medium: {
//                     base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
//                     selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700',
//                     badge: 'bg-red-600 text-white'
//                 },
//                 low: {
//                     base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
//                     selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700',
//                     badge: 'bg-red-600 text-white'
//                 },
//                 all: {
//                     base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
//                     selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700',
//                     badge: 'bg-red-600 text-white'
//                 }
//             };
//             return styles[priority] || styles.all;
//         };

//         const styles = getPriorityStyles(priority);
//         const displayText = priority === 'all' ? 'All' : priority.charAt(0).toUpperCase() + priority.slice(1);

//         // Control badge visibility based on config
//         const shouldShowBadge =
//             count > 0 &&
//             priority !== 'all' &&
//             (
//                 (priority === 'high' && PRIORITY_BADGE_CONFIG.showHigh) ||
//                 (priority === 'medium' && PRIORITY_BADGE_CONFIG.showMedium) ||
//                 (priority === 'low' && PRIORITY_BADGE_CONFIG.showLow)
//             );

//         return (
//             <button
//                 onClick={onClick}
//                 className={`relative px-3 py-1.5 text-sm font-semibold rounded-md border transition-all customized-shadow ${isSelected
//                     ? styles.selected
//                     : `bg-white ${styles.base}`
//                     }`}
//             >
//                 {displayText}
//                 {shouldShowBadge && (
//                     <span className={`absolute -top-0.5 -right-0.5 min-w-3 h-3 flex items-center justify-center px-1 text-xs rounded-full ${styles.badge} font-bold`}>
//                     </span>
//                     // <span className={`absolute -top-2 -right-2 min-w-5 h-5 flex items-center justify-center px-1 text-xs rounded-full ${styles.badge} font-bold`}>
//                     //     {count > 99 ? '99+' : count}
//                     // </span>
//                 )}
//             </button>
//         );
//     };

//     // Resolved Status Filter Badge component
//     const ResolvedFilterBadge = ({ status, isSelected, onClick }) => {
//         const getResolvedStyles = (status) => {
//             const styles = {
//                 all: {
//                     base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
//                     selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
//                 },
//                 false: {
//                     base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
//                     selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
//                 },
//                 true: {
//                     base: 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow',
//                     selected: 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
//                 }
//             };
//             return styles[status] || styles.all;
//         };

//         const styles = getResolvedStyles(status);
//         const displayText = {
//             all: 'All',
//             false: 'New',
//             true: 'Resolved'
//         }[status];

//         return (
//             <button
//                 onClick={onClick}
//                 className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-all customized-shadow ${isSelected
//                     ? styles.selected
//                     : `bg-white ${styles.base}`
//                     }`}
//             >
//                 {displayText}
//             </button>
//         );
//     };

//     // Get priority badge styles for modal
//     const getPriorityBadge = (priority) => {
//         const safePriority = priority || 'medium';
//         const styles = {
//             high: 'bg-red-100 text-red-800 border border-red-200',
//             medium: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
//             low: 'bg-green-200 text-green-800 border border-green-300'
//         };
//         return styles[safePriority] || styles.medium;
//     };

//     // Show loading skeleton for entire table when data is loading
//     if (isLoading) {
//         return (
//             <div className="space-y-5 bg-white p-4 rounded-xl customized-shadow">
//                 <Helmet>
//                     <title>AI Recommendations | Advisor Access | Smart Mentoring System </title>
//                 </Helmet>

//                 {/* Filters Skeleton */}
//                 <div className="flex flex-col lg:flex-row justify-between lg:items-start gap-5">
//                     <div className="flex flex-col md:flex-row gap-5 lg:gap-12 flex-1 lg:max-w-5xl">
//                         {/* Category Filters Skeleton */}
//                         <div className="">
//                             <SkeletonLoader className="w-32 h-4 mb-2" />
//                             <div className="flex flex-wrap gap-2">
//                                 {[1, 2, 3, 4].map(i => (
//                                     <SkeletonLoader key={`skeleton-category-${i}`} className="w-20 h-8" />
//                                 ))}
//                             </div>
//                         </div>

//                         {/* Priority Filters Skeleton */}
//                         <div className="">
//                             <SkeletonLoader className="w-32 h-4 mb-2" />
//                             <div className="flex flex-wrap gap-2">
//                                 {[1, 2, 3, 4].map(i => (
//                                     <SkeletonLoader key={`skeleton-priority-${i}`} className="w-16 h-8" />
//                                 ))}
//                             </div>
//                         </div>

//                         {/* Resolved Filter Skeleton */}
//                         <div className="">
//                             <SkeletonLoader className="w-32 h-4 mb-2" />
//                             <div className="flex flex-wrap gap-2">
//                                 {[1, 2, 3].map(i => (
//                                     <SkeletonLoader key={`skeleton-resolved-${i}`} className="w-20 h-8" />
//                                 ))}
//                             </div>
//                         </div>
//                     </div>

//                     <div className='flex flex-row items-end gap-5'>
//                         {/* Search Skeleton */}
//                         <div className='w-full'>
//                             <SkeletonLoader className="w-32 h-4 mb-2" />
//                             <div className="flex gap-2">
//                                 <SkeletonLoader className="lg:w-48 w-full h-9" />
//                                 <SkeletonLoader className="w-10 h-9" />
//                             </div>
//                         </div>

//                         {/* Reset Button */}
//                         <div>
//                             <div></div>
//                             <SkeletonLoader className="w-10 h-9" />
//                         </div>
//                     </div>
//                 </div>

//                 {/* Table Skeleton */}
//                 <div className="overflow-hidden border border-gray-200 rounded-xl bg-white shadow-sm">
//                     <div className="max-h-[56vh] md:max-h-[60vh] lg:max-h-[68vh] overflow-x-auto">
//                         <table className="min-w-full text-sm whitespace-nowrap">
//                             <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-bold tracking-wider uppercase sticky top-0 z-10">
//                                 <tr>
//                                     <th className="px-4 py-3.5"> SL </th>
//                                     <th className="px-4 py-3.5"> Student ID </th>
//                                     <th className="px-4 py-3.5"> Student Name </th>
//                                     <th className="px-4 py-3.5"> Student Email </th>
//                                     <th className="px-4 py-3.5"> Priority </th>
//                                     <th className="px-4 py-3.5"> Category </th>
//                                     <th className="px-4 py-3.5"> Status </th>
//                                     <th className="px-4 py-3.5"> Title </th>
//                                     <th className="px-4 py-3.5"> Recommendation </th>
//                                 </tr>
//                             </thead>
//                             <tbody>
//                                 {[1, 2, 3, 4, 5, 6, 7, 8].map((row, i) => (
//                                     <tr key={`skeleton-row-${i}`} className="border-b">
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-6 h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-[5.8rem] h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-[7.5rem] h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-[7.8rem] h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-[4.5rem] h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-[5rem] h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-[4rem] h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5 max-w-[180px]">
//                                             <SkeletonLoader className="w-full h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5 max-w-[220px]">
//                                             <SkeletonLoader className="w-full h-6" />
//                                         </td>
//                                     </tr>
//                                 ))}
//                             </tbody>
//                         </table>
//                     </div>
//                 </div>
//             </div>
//         );
//     }

//     // Error state
//     if (isError) {
//         return (
//             <div className="p-8 bg-red-50 border border-red-200 rounded-xl text-center text-red-700">
//                 <h3 className="text-lg font-semibold mb-2"> Failed to load recommendations </h3>
//                 <p> {error?.message || 'Unknown error occurred'} </p>
//                 <button
//                     onClick={() => window.location.reload()}
//                     className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
//                 >
//                     Retry
//                 </button>
//             </div>
//         );
//     }

//     // Check if data exists and has recommendations
//     if (!recommendationsData?.data?.recommendations?.length && !isFetching) {
//         const hasActiveFilters = filters.category !== 'all' || filters.priority !== 'all' || filters.search !== '' || filters.is_resolved !== 'all';

//         return (
//             <div className="space-y-5 bg-white p-4 rounded-xl customized-shadow">
//                 <Helmet>
//                     <title>AI Recommendations | Advisor Access | Smart Mentoring System </title>
//                 </Helmet>

//                 {/* Filters */}
//                 <div className="flex flex-col lg:flex-row justify-between lg:items-start gap-5">
//                     <div className="flex flex-col md:flex-row gap-5 lg:gap-12 flex-1 lg:max-w-5xl">
//                         {/* Category Filters */}
//                         <div className="">
//                             <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <Filter size={14} /> Filter by Category </h4>
//                             <div className="flex flex-wrap gap-2">
//                                 {categories.map(c => (
//                                     <button
//                                         key={`category-${c}`}
//                                         onClick={() => updateFilter('category', c)}
//                                         className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-all ${filters.category === c
//                                             ? 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
//                                             : 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow'
//                                             }`}
//                                     >
//                                         {c === 'all' ? 'All' : c.charAt(0).toUpperCase() + c.slice(1)}
//                                     </button>
//                                 ))}
//                             </div>
//                         </div>

//                         {/* Priority Filters */}
//                         <div className="">
//                             <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <FunnelPlus size={14} /> Filter by Priority </h4>
//                             <div className="flex flex-wrap gap-2">
//                                 {priorities.map(p => (
//                                     <PriorityFilterBadge
//                                         key={`priority-${p}`}
//                                         priority={p}
//                                         count={priorityCounts[p] || 0}
//                                         isSelected={filters.priority === p}
//                                         onClick={() => updateFilter('priority', p)}
//                                     />
//                                 ))}
//                             </div>
//                         </div>

//                         {/* Resolved Status Filters */}
//                         <div className="">
//                             <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <FunnelX size={14} /> Filter by Status </h4>
//                             <div className="flex flex-wrap gap-2">
//                                 {resolvedOptions.map(status => (
//                                     <ResolvedFilterBadge
//                                         key={`resolved-${status}`}
//                                         status={status}
//                                         isSelected={filters.is_resolved === status}
//                                         onClick={() => updateFilter('is_resolved', status)}
//                                     />
//                                 ))}
//                             </div>
//                         </div>
//                     </div>

//                     <div className="flex flex-row items-end gap-5">
//                         {/* Search */}
//                         <div className='w-full'>
//                             <h4 className="text-sm font-semibold mb-2"> Search by Student ID </h4>
//                             <div className="flex gap-2">
//                                 <div className="relative lg:w-52 w-full">
//                                     <input
//                                         type="text"
//                                         placeholder="Searching..."
//                                         value={searchInput}
//                                         onChange={e => handleSearchChange(e.target.value)}
//                                         onKeyPress={handleSearchKeyPress}
//                                         className="px-3 py-1.5 border border-gray-500 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-600 placeholder:text-gray-500 w-full"
//                                     />
//                                 </div>
//                                 <button
//                                     onClick={handleSearchSubmit}
//                                     disabled={!searchInput.trim()}
//                                     className={`flex items-center gap-1 px-2.5 py-1.5 text-sm font-semibold rounded-lg border transition-all ${!searchInput.trim()
//                                         ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
//                                         : 'bg-gradient-to-b from-teal-700 to-teal-950 text-white border-teal-700 hover:bg-gradient-to-br customized-shadow'
//                                         }`}
//                                 >
//                                     <Search size={20} />
//                                 </button>
//                                 {filters.search && (
//                                     <button
//                                         onClick={handleClearSearch}
//                                         className="flex items-center gap-1 px-2.5 py-1.5 text-sm font-semibold text-red-600 bg-white border-2 border-red-600 rounded-lg hover:bg-red-50 transition-all customized-shadow"
//                                         title='Clear'
//                                     >
//                                         <X size={20} />
//                                     </button>
//                                 )}
//                             </div>
//                         </div>

//                         {/* Reset Button */}
//                         <div>
//                             <button
//                                 onClick={handleResetFilters}
//                                 disabled={filters.category === 'all' && filters.priority === 'all' && !filters.search && !searchInput && filters.is_resolved === 'all'}
//                                 className={`flex items-center gap-2 px-2.5 py-[0.41rem] text-sm font-semibold rounded-lg border transition-all ${filters.category === 'all' && filters.priority === 'all' && !filters.search && !searchInput && filters.is_resolved === 'all'
//                                     ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
//                                     : 'bg-white font-semibold text-red-600 border-2 border-red-500 hover:bg-red-50 customized-shadow'
//                                     }`}
//                                 title='Reset All'
//                             >
//                                 <RotateCcw size={20} />
//                             </button>
//                         </div>
//                     </div>
//                 </div>

//                 {/* Empty State */}
//                 <div className="p-5 md:p-32 w-full flex flex-col justify-center items-center text-center bg-white border border-gray-400 rounded-xl">
//                     <Bot size={40} className="animate-bounce" />
//                     <h3 className="text-lg font-semibold mb-2">
//                         {hasActiveFilters ? 'No Matching Recommendations' : 'No AI Recommendations'}
//                     </h3>
//                     <p className="mb-4">
//                         {hasActiveFilters
//                             ? 'No recommendations found matching your current filters. Try adjusting your search or filters.'
//                             : 'No recommendations found for your students.'
//                         }
//                     </p>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <>
//             <div className="space-y-5 bg-white p-4 rounded-lg customized-shadow">
//                 <Helmet>
//                     <title>AI Recommendations | Advisor Access | Smart Mentoring System </title>
//                 </Helmet>

//                 {/* Filters */}
//                 <div className="flex flex-col lg:flex-row justify-between lg:items-start gap-5">
//                     <div className="flex flex-col md:flex-row gap-5 lg:gap-12 flex-1 lg:max-w-5xl">
//                         {/* Category Filters */}
//                         <div className="">
//                             <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <Filter size={14} /> Filter by Category </h4>
//                             <div className="flex flex-wrap gap-2">
//                                 {categories.map(c => (
//                                     <button
//                                         key={`category-${c}`}
//                                         onClick={() => updateFilter('category', c)}
//                                         className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-all ${filters.category === c
//                                             ? 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
//                                             : 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow'
//                                             }`}
//                                     >
//                                         {c === 'all' ? 'All' : c.charAt(0).toUpperCase() + c.slice(1)}
//                                     </button>
//                                 ))}
//                             </div>
//                         </div>

//                         {/* Priority Filters */}
//                         <div className="">
//                             <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <FunnelPlus size={14} /> Filter by Priority </h4>
//                             <div className="flex flex-wrap gap-2">
//                                 {priorities.map(p => (
//                                     <PriorityFilterBadge
//                                         key={`priority-${p}`}
//                                         priority={p}
//                                         count={priorityCounts[p] || 0}
//                                         isSelected={filters.priority === p}
//                                         onClick={() => updateFilter('priority', p)}
//                                     />
//                                 ))}
//                             </div>
//                         </div>

//                         {/* Resolved Status Filters */}
//                         <div className="">
//                             <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"> <FunnelX size={14} /> Filter by Status </h4>
//                             <div className="flex flex-wrap gap-2">
//                                 {resolvedOptions.map(status => (
//                                     <ResolvedFilterBadge
//                                         key={`resolved-${status}`}
//                                         status={status}
//                                         isSelected={filters.is_resolved === status}
//                                         onClick={() => updateFilter('is_resolved', status)}
//                                     />
//                                 ))}
//                             </div>
//                         </div>
//                     </div>

//                     <div className="flex flex-row items-end gap-5">
//                         {/* Search */}
//                         <div className='w-full'>
//                             <h4 className="text-sm font-semibold mb-2"> Search by Student ID </h4>
//                             <div className="flex gap-2">
//                                 <div className="relative lg:w-52 w-full">
//                                     <input
//                                         type="text"
//                                         placeholder="Searching..."
//                                         value={searchInput}
//                                         onChange={e => handleSearchChange(e.target.value)}
//                                         onKeyPress={handleSearchKeyPress}
//                                         className="px-3 py-1.5 border border-gray-500 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-600 placeholder:text-gray-500 w-full"
//                                     />
//                                 </div>
//                                 <button
//                                     onClick={handleSearchSubmit}
//                                     disabled={!searchInput.trim()}
//                                     className={`flex items-center gap-1 px-2.5 py-1.5 text-sm font-semibold rounded-lg border transition-all ${!searchInput.trim()
//                                         ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
//                                         : 'bg-gradient-to-b from-teal-700 to-teal-950 text-white border-teal-700 hover:bg-gradient-to-br customized-shadow'
//                                         }`}
//                                 >
//                                     <Search size={20} />
//                                 </button>
//                                 {filters.search && (
//                                     <button
//                                         onClick={handleClearSearch}
//                                         className="flex items-center gap-1 px-2.5 py-1.5 text-sm font-semibold text-red-600 bg-white border-2 border-red-600 rounded-lg hover:bg-red-50 transition-all customized-shadow"
//                                         title='Clear'
//                                     >
//                                         <X size={20} />
//                                     </button>
//                                 )}
//                             </div>
//                         </div>

//                         {/* Reset Button */}
//                         <div>
//                             <button
//                                 onClick={handleResetFilters}
//                                 disabled={filters.category === 'all' && filters.priority === 'all' && !filters.search && !searchInput && filters.is_resolved === 'all'}
//                                 className={`flex items-center gap-2 px-2.5 py-[0.41rem] disabled:py-2 text-sm font-semibold rounded-lg border transition-all ${filters.category === 'all' && filters.priority === 'all' && !filters.search && !searchInput && filters.is_resolved === 'all'
//                                     ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
//                                     : 'bg-white font-semibold text-red-600 border-2 border-red-600 hover:bg-red-50 customized-shadow'
//                                     }`}
//                                 title='Reset'
//                             >
//                                 <RotateCcw size={20} />
//                             </button>
//                         </div>
//                     </div>
//                 </div>

//                 {/* Table */}
//                 <div className="overflow-hidden border border-gray-200 rounded-xl bg-white shadow-sm">
//                     <div className="max-h-[56vh] md:max-h-[60vh] lg:max-h-[63vh] overflow-x-auto">
//                         <table className="min-w-full text-sm whitespace-nowrap">
//                             <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-bold tracking-wider uppercase sticky top-0 z-10">
//                                 <tr>
//                                     <th className="px-4 py-3.5"> SL </th>
//                                     <th className="px-4 py-3.5"> Student ID </th>
//                                     <th className="px-4 py-3.5"> Student Name </th>
//                                     <th className="px-4 py-3.5"> Student Email </th>
//                                     <th className="px-4 py-3.5"> Priority </th>
//                                     <th className="px-4 py-3.5"> Category </th>
//                                     <th className="px-4 py-3.5"> Title </th>
//                                     <th className="px-4 py-3.5"> Recommendation </th>
//                                     <th className="px-4 py-3.5 text-center"> Status </th>
//                                 </tr>
//                             </thead>
//                             <tbody>
//                                 {processedData.map((r, i) => (
//                                     <tr
//                                         key={`${r.id}-${i}-${filters.page}`}
//                                         className={`border-b hover:bg-teal-50 transition-colors cursor-pointer ${r.is_resolved ? 'bg-gray-50 opacity-75' : ''
//                                             }`}
//                                         onClick={() => handleViewDetails(r)}
//                                     >
//                                         <td className="px-4 py-3.5"> {(filters.page - 1) * filters.limit + i + 1}</td>
//                                         <td className="px-4 py-3.5 text-teal-800 font-bold"> {r.studentId} </td>
//                                         <td className="px-4 py-3.5"> {r.studentName} </td>
//                                         <td className="px-4 py-3.5"> {r.studentEmail} </td>
//                                         <td className="px-4 py-3.5 font-semibold"> <PriorityBadge priority={r.priority} /></td>
//                                         <td className="px-4 py-3.5 font-semibold"> <CategoryBadge category={r.category} /></td>
//                                         <td className="px-4 py-3.5 max-w-[180px]">
//                                             <p className="truncate" title={r.title}> {r.title} </p>
//                                         </td>
//                                         <td className="px-4 py-3.5 max-w-[220px]">
//                                             <p className="truncate" title={r.message}> {r.message} </p>
//                                         </td>
//                                         <td className="px-4 py-3.5 text-center">
//                                             <span className={`px-2.5 py-1 text-xs rounded-full font-bold ${r.is_resolved
//                                                 ? 'bg-blue-100 text-blue-700 border border-blue-200'
//                                                 : 'bg-teal-100 text-teal-700 border border-teal-200'
//                                                 }`}>
//                                                 {r.is_resolved ? 'Resolved' : 'New'}
//                                             </span>
//                                         </td>
//                                     </tr>
//                                 ))}
//                             </tbody>
//                         </table>
//                     </div>

//                     {/* Pagination */}
//                     {recommendationsData?.data?.pagination && recommendationsData.data.pagination.totalPages > 1 && (
//                         <div className="flex flex-col sm:flex-row justify-between items-center p-3 border-t border-gray-200 bg-gray-50 gap-3">
//                             <div className="text-sm">
//                                 Showing <strong>{processedData.length}</strong> of <strong>{recommendationsData.data.totalCount}</strong> results
//                                 {filters.search && (
//                                     <span className="ml-2">for "<strong>{filters.search}</strong>" </span>
//                                 )}
//                             </div>
//                             <div className="flex items-center gap-2">
//                                 <button
//                                     onClick={handlePrevPage}
//                                     disabled={!recommendationsData.data.pagination.hasPrev || isFetching}
//                                     className={`flex items-center gap-1 px-2 py-1.5 text-sm rounded-lg border transition-all ${!recommendationsData.data.pagination.hasPrev || isFetching
//                                         ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
//                                         : 'bg-teal-100 text-gray-700 font-semibold hover:border-gray-400'
//                                         }`}
//                                 >
//                                     <ChevronLeft size={16} />
//                                     Previous
//                                 </button>

//                                 <div className="flex items-center gap-1">
//                                     <span className="px-2 py-1 text-sm font-semibold bg-gradient-to-b from-teal-900 to-gray-950 text-white rounded">
//                                         {filters.page}
//                                     </span>
//                                     <span className="text-sm"> of {recommendationsData.data.pagination.totalPages} </span>
//                                 </div>

//                                 <button
//                                     onClick={handleNextPage}
//                                     disabled={!recommendationsData.data.pagination.hasNext || isFetching}
//                                     className={`flex items-center gap-1 px-2 py-1.5 text-sm rounded-lg border transition-all ${!recommendationsData.data.pagination.hasNext || isFetching
//                                         ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
//                                         : 'bg-teal-100 text-gray-700 font-semibold hover:border-gray-400'
//                                         }`}
//                                 >
//                                     Next
//                                     <ChevronRight size={16} />
//                                 </button>
//                             </div>
//                         </div>
//                     )}
//                 </div>
//             </div>

//             {/* Details Modal */}
//             {showModal && (
//                 <div className={`fixed inset-0 flex items-center justify-center z-50 p-3 transition-all duration-300 ease-in-out ${isModalVisible ? 'bg-black bg-opacity-50' : 'bg-black bg-opacity-0'}`}>
//                     <div className={`bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[95vh] md:max-h-screen overflow-hidden overflow-y-auto mx-auto transform transition-all duration-300 ease-in-out ${isModalVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
//                         {/* Modal Header */}
//                         <div className="flex justify-between items-center px-4 py-2 border-b border-gray-200 shadow">
//                             <h3 className="text-lg font-semibold"> AI Recommendation Details </h3>
//                             <button
//                                 onClick={handleCloseModal}
//                                 className="p-2 hover:bg-gray-200 rounded-full transition-colors flex-shrink-0"
//                             >
//                                 <X size={20} />
//                             </button>
//                         </div>

//                         {/* Modal Content */}
//                         <div className="p-4 overflow-y-auto">
//                             {/* Student Info */}
//                             <h4 className="font-semibold mb-2"> Student Information </h4>
//                             <div className="bg-gray-100 rounded-lg p-3 mb-4">
//                                 <div className="flex flex-col md:grid md:grid-cols-2 gap-2 md:gap-3 text-sm">
//                                     <div className="flex gap-2">
//                                         <span>Name: </span>
//                                         <span className="font-medium truncate"> {selectedRecommendation?.studentName} </span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>ID: </span>
//                                         <span className="font-medium"> {selectedRecommendation?.studentId} </span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>Email: </span>
//                                         <span className="font-medium truncate"> {selectedRecommendation?.studentEmail} </span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>Semester: </span>
//                                         <span className="font-medium"> {selectedRecommendation?.studentSemester} </span>
//                                     </div>
//                                     <div className="md:col-span-2 space-x-2">
//                                         <span>Department: </span>
//                                         <span className="font-medium"> {selectedRecommendation?.studentDepartment} </span>
//                                     </div>
//                                 </div>
//                             </div>

//                             {/* Recommendation Details */}
//                             <h4 className="font-semibold mb-2"> Recommendation Details </h4>
//                             <div className='bg-gray-100 rounded-lg p-3 mb-4'>
//                                 <div className="flex flex-col md:grid md:grid-cols-2 gap-2 md:gap-3 text-sm capitalize">
//                                     <div className="flex gap-2">
//                                         <span>Title: </span>
//                                         <span className="font-medium">
//                                             {selectedRecommendation?.title}
//                                         </span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>Priority: </span>
//                                         <span className={`w-16 rounded-full text-xs text-center font-semibold ${getPriorityBadge(selectedRecommendation?.priority)}`}>
//                                             {selectedRecommendation?.priority || 'medium'}
//                                         </span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>Category: </span>
//                                         <span className="font-medium"> {selectedRecommendation?.category || 'other'}</span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>Type: </span>
//                                         <span className="font-medium"> {(selectedRecommendation?.type || '').replace('_', ' ')}</span>
//                                     </div>
//                                     {/* Show resolved status */}
//                                     <div className="md:col-span-2 flex gap-2">
//                                         <span>Status: </span>
//                                         <span className={`font-medium ${selectedRecommendation?.is_resolved ? 'text-blue-600' : 'text-teal-700'}`}>
//                                             {selectedRecommendation?.is_resolved ? 'Resolved' : 'New'}
//                                         </span>
//                                     </div>
//                                 </div>
//                             </div>

//                             {/* AI Analysis */}
//                             <div className="mb-4">
//                                 <h4 className="font-semibold mb-2"> AI Analysis </h4>
//                                 <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
//                                     <p className="text-sm font-medium leading-relaxed">
//                                         {selectedRecommendation?.message}
//                                     </p>
//                                 </div>
//                             </div>

//                             {/* Suggested Actions */}
//                             <div>
//                                 <h4 className="font-semibold mb-2"> Suggested Actions </h4>
//                                 <div className="flex items-start gap-2 text-sm">
//                                     <span className="text-red-600 flex-shrink-0">•</span>
//                                     <span className="font-medium"> {selectedRecommendation?.suggestion} </span>
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Modal Footer */}
//                         <div className="flex flex-col md:flex-row justify-between items-stretch sm:items-center gap-5 px-4 py-3 border-t border-gray-200 bg-gray-50">
//                             <div className="hidden md:block text-sm text-center">
//                                 AI - generated recommendation
//                             </div>
//                             <div className="flex flex-row justify-between gap-3 w-full md:w-auto">
//                                 <button
//                                     onClick={handleCloseModal}
//                                     className="bg-[#ffffff] hover:bg-gray-100 px-4 py-2 text-sm font-semibold rounded-lg shadow-md border-2 transition-colors duration-200"
//                                 >
//                                     Close
//                                 </button>
//                                 <button
//                                     onClick={() => handleViewStudent(selectedRecommendation?.studentId)}
//                                     className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-b from-teal-700 to-teal-950 rounded-lg hover:bg-gradient-to-br transition-all duration-200 transform"
//                                 >
//                                     Student Details
//                                 </button>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             )}
//         </>
//     );
// };

// export default AIRecommendationsTable;