import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { X, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../../../../Hooks/useAuth';
import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
import { Helmet } from 'react-helmet-async';

const AIRecommendationsTable = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();

    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedPriority, setSelectedPriority] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedRecommendation, setSelectedRecommendation] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false);

    // Fetch data
    const { data: recommendationsData, isLoading, isError, error, isFetching } = useQuery({
        queryKey: ['aiRecommendations', user?.user_id],
        queryFn: async () => {
            if (!user?.user_id) throw new Error('User not authenticated');
            const res = await axiosSecure.get(`/ai-recommendations/stored/mentor/${user.user_id}`);
            return res.data;
        },
        enabled: !!user?.user_id,
        retry: 2,
        // staleTime: 5 * 60 * 1000,
    });

    // Reset all filters
    const handleResetFilters = () => {
        setSelectedCategory('all');
        setSelectedPriority('all');
        setSearchTerm('');
    };

    // Categories
    const categories = useMemo(() => {
        if (!recommendationsData?.data?.recommendations) return [];
        const setCat = new Set();
        recommendationsData.data.recommendations.forEach(recommendation => {
            setCat.add(recommendation.category || 'other');
        });
        return ['all', ...Array.from(setCat).sort()];
    }, [recommendationsData]);

    // Priorities
    const priorities = ['all', 'high', 'medium', 'low'];

    // Processed data (sort by priority, search by studentId)
    const processedData = useMemo(() => {
        if (!recommendationsData?.data?.recommendations) return [];
        let all = [];

        recommendationsData.data.recommendations.forEach(r => {
            all.push({
                ...r,
                studentName: r.student_name || 'Student Name',
                studentEmail: r.student_email || 'Student Email',
                studentDepartment: r.student_department || 'Student Department',
                studentSemester: r.student_semester || 'Student Semester',
                studentId: r.student_id || 'Student ID',
                category: r.category || 'Category',
                priority: r.priority || 'Priority',
                title: r.title || 'No Title',
                message: r.message || 'No message available',
                suggestion: r.suggestion || 'No suggestion provided',
                type: r.recommendation_type || 'general'
            });
        });

        // Filter by category
        if (selectedCategory !== 'all')
            all = all.filter(r => (r.category || 'other') === selectedCategory);

        // Filter by priority
        if (selectedPriority !== 'all')
            all = all.filter(r => (r.priority || 'medium') === selectedPriority);

        // Filter by student ID
        if (searchTerm) {
            const t = searchTerm.toLowerCase();
            all = all.filter(r => r.studentId?.toLowerCase().includes(t));
        }

        // Sort strictly by priority
        const priorityOrder = { high: 1, medium: 2, low: 3 };
        all.sort((a, b) => {
            const priorityA = a.priority || 'medium';
            const priorityB = b.priority || 'medium';
            return priorityOrder[priorityA] - priorityOrder[priorityB];
        });

        return all;
    }, [recommendationsData, selectedCategory, selectedPriority, searchTerm]);

    // Handle modal open with smooth transition
    const handleViewDetails = (recommendation) => {
        setSelectedRecommendation(recommendation);
        setShowModal(true);
        setTimeout(() => {
            setIsModalVisible(true);
        }, 10);
    };

    // Handle modal close with smooth transition
    const handleCloseModal = () => {
        setIsModalVisible(false);
        setTimeout(() => {
            setShowModal(false);
            setSelectedRecommendation(null);
        }, 300);
    };

    // Navigate to student page
    const handleViewStudent = (studentId) => {
        handleCloseModal();
        setTimeout(() => {
            navigate(`/advisorAccess/student-monitoring/${studentId}`);
        }, 300);
    };

    // Skeleton Loader Component
    const SkeletonLoader = ({ className = "" }) => (
        <div className={`animate-pulse bg-gray-300 rounded ${className}`}></div>
    );

    // Priority Badge - Fixed to handle undefined priority
    const PriorityBadge = ({ priority }) => {
        const safePriority = priority || 'medium';
        const styles = {
            high: 'bg-red-100 text-red-700 border border-red-200',
            medium: 'bg-amber-100 text-amber-700 border border-amber-200',
            low: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
        };
        const style = styles[safePriority] || styles.medium;

        return (
            <span className={`px-2.5 py-1 text-xs rounded-full ${style}`}>
                {safePriority.charAt(0).toUpperCase() + safePriority.slice(1)}
            </span>
        );
    };

    // Category Badge - Fixed to handle undefined category
    const CategoryBadge = ({ category }) => {
        const safeCategory = category || 'other';
        const styles = {
            academic: 'bg-blue-100 text-blue-700 border border-blue-200',
            financial: 'bg-purple-100 text-purple-700 border border-purple-200',
            attendance: 'bg-orange-100 text-orange-700 border border-orange-200',
            risk: 'bg-rose-100 text-rose-700 border border-rose-200',
            other: 'bg-gray-100 text-gray-700 border border-gray-200',
        };
        return (
            <span className={`px-2.5 py-1 text-xs rounded-full ${styles[safeCategory] || styles.other}`}>
                {safeCategory.charAt(0).toUpperCase() + safeCategory.slice(1)}
            </span>
        );
    };

    // Get priority badge styles for modal
    const getPriorityBadge = (priority) => {
        const safePriority = priority || 'medium';
        const styles = {
            high: 'bg-red-100 text-red-800 border border-red-200',
            medium: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
            low: 'bg-green-200 text-green-800 border border-green-300'
        };
        return styles[safePriority] || styles.medium;
    };

    // Show loading skeleton for entire table when data is loading
    if (isLoading || isFetching) {
        return (
            <div className="space-y-5">
                <Helmet>
                    <title>AI Recommendations | Advisor Access | Smart Mentoring System</title>
                </Helmet>

                {/* Filters Skeleton */}
                <div className="flex flex-col md:flex-row justify-between lg:items-center gap-5">
                    {/* Category Filters Skeleton */}
                    <div>
                        <SkeletonLoader className="w-32 h-4 mb-2" />
                        <div className="flex flex-wrap gap-2">
                            {[1, 2, 3, 4].map(i => (
                                <SkeletonLoader key={i} className="w-20 h-8" />
                            ))}
                        </div>
                    </div>

                    {/* Priority Filters Skeleton */}
                    <div>
                        <SkeletonLoader className="w-32 h-4 mb-2" />
                        <div className="flex flex-wrap gap-2">
                            {[1, 2, 3, 4].map(i => (
                                <SkeletonLoader key={i} className="w-16 h-8" />
                            ))}
                        </div>
                    </div>

                    <div className='flex flex-col md:flex-row lg:items-end gap-3'>
                        {/* Search Skeleton */}
                        <div>
                            <SkeletonLoader className="w-32 h-4 mb-2" />
                            <SkeletonLoader className="md:w-60 w-full h-9" />
                        </div>

                        {/* Reset Button */}
                        <div className='hidden lg:block'>
                            <div></div>
                            <SkeletonLoader className="w-20 h-9" />
                        </div>
                    </div>
                </div>

                {/* Table Skeleton */}
                <div className="overflow-hidden border border-gray-200 rounded-xl bg-white shadow-sm pb-2">
                    <div className="max-h-[56vh] md:max-h-[60vh] lg:max-h-[68vh] overflow-x-auto">
                        <table className="min-w-full text-sm whitespace-nowrap">
                            <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-bold tracking-wider uppercase sticky top-0 z-10">
                                <tr>
                                    <th className="px-4 py-3.5">SL</th>
                                    <th className="px-4 py-3.5">Student ID</th>
                                    <th className="px-4 py-3.5">Student Name</th>
                                    <th className="px-4 py-3.5">Student Email</th>
                                    <th className="px-4 py-3.5">Priority</th>
                                    <th className="px-4 py-3.5">Category</th>
                                    <th className="px-4 py-3.5">Title</th>
                                    <th className="px-4 py-3.5">Recommendation</th>
                                </tr>
                            </thead>
                            <tbody>
                                {[1, 2, 3, 4, 5, 6].map((row, i) => (
                                    <tr key={i} className="border-b">
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-6 h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-20 h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-24 h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-32 h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-16 h-6" />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <SkeletonLoader className="w-20 h-6" />
                                        </td>
                                        <td className="px-4 py-3.5 max-w-[180px]">
                                            <SkeletonLoader className="w-32 h-6" />
                                        </td>
                                        <td className="px-4 py-3.5 max-w-[220px]">
                                            <SkeletonLoader className="w-40 h-6" />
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
                <h3 className="text-lg font-semibold mb-2">Failed to load recommendations</h3>
                <p>{error?.message || 'Unknown error occurred'}</p>
            </div>
        );
    }

    // Check if data exists and has recommendations
    if (!recommendationsData?.data?.recommendations?.length) {
        return (
            <div className="p-32 text-center bg-white border border-gray-200 rounded-xl">
                <h3 className="text-lg font-semibold mb-2">No AI Recommendations</h3>
                <p className="text-gray-600">No recommendations found for your students.</p>
            </div>
        );
    }

    return (
        <>
            <div className="space-y-5">
                <Helmet>
                    <title>AI Recommendations | Advisor Access | Smart Mentoring System</title>
                </Helmet>

                {/* Filters */}
                <div className="flex flex-col md:flex-row justify-between lg:items-center gap-5">
                    <div className="flex flex-col md:flex-row gap-5 flex-1">
                        {/* Category Filters */}
                        <div className="flex-1">
                            <h4 className="text-sm font-semibold mb-2">Filter by Category</h4>
                            <div className="flex flex-wrap gap-2">
                                {categories.map(c => (
                                    <button
                                        key={c}
                                        onClick={() => setSelectedCategory(c)}
                                        className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-all ${selectedCategory === c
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
                        <div className="flex-1">
                            <h4 className="text-sm font-semibold mb-2">Filter by Priority</h4>
                            <div className="flex flex-wrap gap-2">
                                {priorities.map(p => (
                                    <button
                                        key={p}
                                        onClick={() => setSelectedPriority(p)}
                                        className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-all ${selectedPriority === p
                                            ? 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
                                            : 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow'
                                            }`}
                                    >
                                        {p === 'all' ? 'All' : p.charAt(0).toUpperCase() + p.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col md:flex-row lg:items-end gap-3">
                        {/* Search */}
                        <div>
                            <h4 className="text-sm font-semibold mb-2">Search by Student ID</h4>
                            <div className="md:w-60 w-full">
                                <input
                                    type="text"
                                    placeholder="Search by Student ID..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    className="px-3 py-1.5 border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-gray-500 w-full"
                                />
                            </div>
                        </div>

                        {/* Reset Button */}
                        <div className="hidden lg:block mt-2 md:mt-0">
                            <button
                                onClick={handleResetFilters}
                                disabled={selectedCategory === 'all' && selectedPriority === 'all' && !searchTerm}
                                className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border transition-all ${selectedCategory === 'all' && selectedPriority === 'all' && !searchTerm
                                    ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                                    : 'bg-white font-semibold text-red-600 border-red-600 hover:bg-red-50 hover:border-red-700 customized-shadow'
                                    }`}
                            >
                                <RotateCcw size={16} />
                                Reset
                            </button>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-hidden border border-gray-200 rounded-xl bg-white shadow-sm pb-2">
                    <div className="max-h-[56vh] md:max-h-[60vh] lg:max-h-[68vh] overflow-x-auto">
                        <table className="min-w-full text-sm whitespace-nowrap">
                            <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-bold tracking-wider uppercase sticky top-0 z-10">
                                <tr>
                                    <th className="px-4 py-3.5">SL</th>
                                    <th className="px-4 py-3.5">Student ID</th>
                                    <th className="px-4 py-3.5">Student Name</th>
                                    <th className="px-4 py-3.5">Student Email</th>
                                    <th className="px-4 py-3.5">Priority</th>
                                    <th className="px-4 py-3.5">Category</th>
                                    <th className="px-4 py-3.5">Title</th>
                                    <th className="px-4 py-3.5">Recommendation</th>
                                </tr>
                            </thead>
                            <tbody>
                                {processedData.length === 0 ? (
                                    // Show message when no data matches filters/search
                                    <tr>
                                        <td colSpan="8" className="px-3 py-24 text-center">
                                            <div className="flex flex-col items-center justify-center">
                                                <svg className="w-14 h-14 mb-2 text-teal-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <h3 className="text-lg font-semibold mb-2">No Matching Recommendations</h3>
                                                <p className="hidden md:block max-w-md mx-auto">
                                                    No recommendations found matching your current filters or search term. <br />
                                                    Try changing your filters or search term.
                                                </p>
                                                {/* <button
                                                    onClick={handleResetFilters}
                                                    className="mt-4 px-4 py-2 text-sm font-medium text-white bg-gradient-to-b from-teal-700 to-teal-950 rounded-lg hover:bg-gradient-to-br transition-all duration-200"
                                                >
                                                    Reset All Filters
                                                </button> */}
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    // Show data when there are matching results
                                    processedData.map((r, i) => (
                                        <tr
                                            key={i}
                                            className="border-b hover:bg-teal-50 transition-colors cursor-pointer"
                                            onClick={() => handleViewDetails(r)}
                                        >
                                            <td className="px-4 py-3.5">{i + 1}</td>
                                            <td className="px-4 py-3.5 text-teal-800 font-bold">{r.studentId}</td>
                                            <td className="px-4 py-3.5">{r.studentName}</td>
                                            <td className="px-4 py-3.5">{r.studentEmail}</td>
                                            <td className="px-4 py-3.5 font-semibold"><PriorityBadge priority={r.priority} /></td>
                                            <td className="px-4 py-3.5 font-semibold"><CategoryBadge category={r.category} /></td>
                                            <td className="px-4 py-3.5 max-w-[180px]">
                                                <p className="truncate" title={r.title}>{r.title}</p>
                                            </td>
                                            <td className="px-4 py-3.5 max-w-[220px]">
                                                <p className="truncate" title={r.message}>{r.message}</p>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Details Modal with Smooth Transitions */}
            {showModal && (
                <div className={`fixed inset-0 flex items-center justify-center z-50 p-3 transition-all duration-300 ease-in-out ${isModalVisible ? 'bg-black bg-opacity-50' : 'bg-black bg-opacity-0'}`}>
                    <div className={`bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[95vh] md:max-h-screen overflow-hidden overflow-y-auto mx-auto transform transition-all duration-300 ease-in-out ${isModalVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
                        {/* Modal Header */}
                        <div className="flex justify-between items-center px-4 py-2 border-b border-gray-200 drop-shadow">
                            <h3 className="text-lg font-semibold">AI Recommendation Details</h3>
                            <button
                                onClick={handleCloseModal}
                                className="p-2 hover:bg-gray-200 rounded-full transition-colors flex-shrink-0 ml-2"
                            >
                                <X size={20} className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="p-4 overflow-y-auto">
                            {/* Student Info */}
                            <h4 className="font-medium mb-2">Student Information</h4>
                            <div className="bg-gray-100 rounded-lg p-3 mb-4">
                                <div className="flex flex-col md:grid md:grid-cols-2 gap-2 md:gap-3 text-sm">
                                    <div className="flex gap-2">
                                        <span>Name:</span>
                                        <span className="font-medium truncate">{selectedRecommendation?.studentName}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>ID:</span>
                                        <span className="font-medium">{selectedRecommendation?.studentId}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>Email:</span>
                                        <span className="font-medium truncate">{selectedRecommendation?.studentEmail}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>Semester:</span>
                                        <span className="font-medium">{selectedRecommendation?.studentSemester}</span>
                                    </div>
                                    <div className="md:col-span-2 space-x-2">
                                        <span>Department:</span>
                                        <span className="font-medium">{selectedRecommendation?.studentDepartment}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Recommendation Details */}
                            <h4 className="font-semibold mb-2">Recommendation Details</h4>
                            <div className='bg-gray-100 rounded-lg p-3 mb-4'>
                                <div className="flex flex-col md:grid md:grid-cols-2 gap-2 md:gap-3 text-sm capitalize">
                                    <div className="flex gap-2">
                                        <span>Title:</span>
                                        <span className="font-medium">
                                            {selectedRecommendation?.title}
                                        </span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>Priority:</span>
                                        <span className={`w-16 rounded-full text-xs text-center font-semibold ${getPriorityBadge(selectedRecommendation?.priority)}`}>
                                            {selectedRecommendation?.priority || 'medium'}
                                        </span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>Category:</span>
                                        <span className="font-medium">{selectedRecommendation?.category || 'other'}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span>Type:</span>
                                        <span className="font-medium">{(selectedRecommendation?.type || '').replace('_', ' ')}</span>
                                    </div>
                                </div>
                            </div>

                            {/* AI Analysis */}
                            <div className="mb-4">
                                <h4 className="font-semibold mb-2">AI Analysis</h4>
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                    <p className="text-sm font-medium leading-relaxed">
                                        {selectedRecommendation?.message}
                                    </p>
                                </div>
                            </div>

                            {/* Suggested Actions */}
                            <div>
                                <h4 className="font-semibold mb-2">Suggested Actions</h4>
                                <div className="flex items-start gap-2 text-sm">
                                    <span className="text-red-600 flex-shrink-0">•</span>
                                    <span className="font-medium">{selectedRecommendation?.suggestion}</span>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex flex-col md:flex-row justify-between items-stretch sm:items-center gap-5 p-4 border-t border-gray-200 bg-gray-50">
                            <div className="hidden md:block text-sm text-center">
                                AI-generated recommendation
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
                                    className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-b from-teal-700 to-teal-950 rounded-lg hover:bg-gradient-to-br transition-all duration-200 transform"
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









// // 🔴 Fully Responsive Another Design Reserve Code (Don't Remove)
// import { useQuery } from '@tanstack/react-query';
// import { useState, useMemo } from 'react';
// import { X } from 'lucide-react';
// import { useNavigate } from 'react-router-dom';
// import useAuth from '../../../../Hooks/useAuth';
// import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
// import { Helmet } from 'react-helmet-async';

// const AIRecommendationsTable = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const navigate = useNavigate();

//     const [selectedCategory, setSelectedCategory] = useState('all');
//     const [selectedPriority, setSelectedPriority] = useState('all');
//     const [searchTerm, setSearchTerm] = useState('');
//     const [selectedRecommendation, setSelectedRecommendation] = useState(null);
//     const [showModal, setShowModal] = useState(false);
//     const [isModalVisible, setIsModalVisible] = useState(false);

//     // Fetch data
//     const { data: recommendationsData, isLoading, isError, error, isFetching } = useQuery({
//         queryKey: ['aiRecommendations', user?.user_id],
//         queryFn: async () => {
//             if (!user?.user_id) throw new Error('User not authenticated');
//             const res = await axiosSecure.get(`/ai-recommendations/stored/mentor/${user.user_id}`);
//             return res.data;
//         },
//         enabled: !!user?.user_id,
//         retry: 2,
//         // staleTime: 5 * 60 * 1000,
//     });

//     // Categories
//     const categories = useMemo(() => {
//         if (!recommendationsData?.data?.recommendations) return [];
//         const setCat = new Set();
//         recommendationsData.data.recommendations.forEach(recommendation => {
//             setCat.add(recommendation.category || 'other');
//         });
//         return ['all', ...Array.from(setCat).sort()];
//     }, [recommendationsData]);

//     // Priorities
//     const priorities = ['all', 'high', 'medium', 'low'];

//     // Processed data (sort by priority, search by studentId)
//     const processedData = useMemo(() => {
//         if (!recommendationsData?.data?.recommendations) return [];
//         let all = [];

//         recommendationsData.data.recommendations.forEach(r => {
//             all.push({
//                 ...r,
//                 studentName: r.student_name,
//                 studentEmail: r.student_email,
//                 studentDepartment: r.student_department,
//                 studentSemester: r.student_semester,
//                 studentId: r.student_id,
//                 category: r.category || 'other',
//                 priority: r.priority || 'medium',
//                 title: r.title || 'No Title',
//                 message: r.message || 'No message available',
//                 suggestion: r.suggestion || 'No suggestion provided',
//                 type: r.recommendation_type || 'general'
//             });
//         });

//         // Filter by category
//         if (selectedCategory !== 'all')
//             all = all.filter(r => (r.category || 'other') === selectedCategory);

//         // Filter by priority
//         if (selectedPriority !== 'all')
//             all = all.filter(r => (r.priority || 'medium') === selectedPriority);

//         // Filter by student ID
//         if (searchTerm) {
//             const t = searchTerm.toLowerCase();
//             all = all.filter(r => r.studentId?.toLowerCase().includes(t));
//         }

//         // Sort strictly by priority
//         const priorityOrder = { high: 1, medium: 2, low: 3 };
//         all.sort((a, b) => {
//             const priorityA = a.priority || 'medium';
//             const priorityB = b.priority || 'medium';
//             return priorityOrder[priorityA] - priorityOrder[priorityB];
//         });

//         return all;
//     }, [recommendationsData, selectedCategory, selectedPriority, searchTerm]);

//     // Handle modal open with smooth transition
//     const handleViewDetails = (recommendation) => {
//         setSelectedRecommendation(recommendation);
//         setShowModal(true);
//         setTimeout(() => {
//             setIsModalVisible(true);
//         }, 10);
//     };

//     // Handle modal close with smooth transition
//     const handleCloseModal = () => {
//         setIsModalVisible(false);
//         setTimeout(() => {
//             setShowModal(false);
//             setSelectedRecommendation(null);
//         }, 300);
//     };

//     // Navigate to student page
//     const handleViewStudent = (studentId) => {
//         handleCloseModal();
//         setTimeout(() => {
//             navigate(`/advisorAccess/student-monitoring/${studentId}`);
//         }, 300);
//     };

//     // Skeleton Loader Component
//     const SkeletonLoader = ({ className = "" }) => (
//         <div className={`animate-pulse bg-gray-300 rounded ${className}`}></div>
//     );

//     // Priority Badge - Fixed to handle undefined priority
//     const PriorityBadge = ({ priority }) => {
//         const safePriority = priority || 'medium';
//         const styles = {
//             high: 'bg-red-100 text-red-700 border border-red-200',
//             medium: 'bg-amber-100 text-amber-700 border border-amber-200',
//             low: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
//         };
//         const style = styles[safePriority] || styles.medium;

//         return (
//             <span className={`px-2.5 py-1 text-xs rounded-full ${style}`}>
//                 {safePriority.charAt(0).toUpperCase() + safePriority.slice(1)}
//             </span>
//         );
//     };

//     // Category Badge - Fixed to handle undefined category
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
//     if (isLoading || isFetching) {
//         return (
//             <div className="space-y-5">
//                 <Helmet>
//                     <title>AI Recommendations | Advisor Access | Smart Mentoring System</title>
//                 </Helmet>

//                 {/* Filters Skeleton */}
//                 <div className="flex flex-col md:flex-row justify-between lg:items-center gap-5">
//                     {/* Category Filters Skeleton */}
//                     <div>
//                         <SkeletonLoader className="w-32 h-4 mb-2" />
//                         <div className="flex flex-wrap gap-2">
//                             {[1, 2, 3, 4].map(i => (
//                                 <SkeletonLoader key={i} className="w-20 h-8" />
//                             ))}
//                         </div>
//                     </div>

//                     {/* Priority Filters Skeleton */}
//                     <div>
//                         <SkeletonLoader className="w-32 h-4 mb-2" />
//                         <div className="flex flex-wrap gap-2">
//                             {[1, 2, 3, 4].map(i => (
//                                 <SkeletonLoader key={i} className="w-16 h-8" />
//                             ))}
//                         </div>
//                     </div>

//                     {/* Search Skeleton */}
//                     <div>
//                         <SkeletonLoader className="w-32 h-4 mb-2" />
//                         <SkeletonLoader className="md:w-60 w-full h-9" />
//                     </div>
//                 </div>

//                 {/* Table Skeleton */}
//                 <div className="overflow-hidden border border-gray-200 rounded-xl bg-white shadow-sm pb-2">
//                     <div className="max-h-[56vh] md:max-h-[60vh] lg:max-h-[68vh] overflow-x-auto">
//                         <table className="min-w-full text-sm whitespace-nowrap">
//                             <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-bold tracking-wider uppercase sticky top-0 z-10">
//                                 <tr>
//                                     <th className="px-4 py-3.5">#</th>
//                                     <th className="px-4 py-3.5">Student ID</th>
//                                     <th className="px-4 py-3.5">Student Name</th>
//                                     <th className="px-4 py-3.5">Student Email</th>
//                                     <th className="px-4 py-3.5">Priority</th>
//                                     <th className="px-4 py-3.5">Category</th>
//                                     <th className="px-4 py-3.5">Title</th>
//                                     <th className="px-4 py-3.5">Recommendation</th>
//                                 </tr>
//                             </thead>
//                             <tbody>
//                                 {[1, 2, 3, 4, 5, 6].map((row, i) => (
//                                     <tr key={i} className="border-b">
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-6 h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-20 h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-24 h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-32 h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-16 h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5">
//                                             <SkeletonLoader className="w-20 h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5 max-w-[180px]">
//                                             <SkeletonLoader className="w-32 h-6" />
//                                         </td>
//                                         <td className="px-4 py-3.5 max-w-[220px]">
//                                             <SkeletonLoader className="w-40 h-6" />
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
//                 <h3 className="text-lg font-semibold mb-2">Failed to load recommendations</h3>
//                 <p>{error?.message || 'Unknown error occurred'}</p>
//             </div>
//         );
//     }

//     // Check if data exists and has recommendations
//     if (!recommendationsData?.data?.recommendations?.length) {
//         return (
//             <div className="p-32 text-center bg-white border border-gray-200 rounded-xl">
//                 <h3 className="text-lg font-semibold mb-2">No AI Recommendations</h3>
//                 <p className="text-gray-600">No recommendations found for your students.</p>
//             </div>
//         );
//     }

//     return (
//         <>
//             <div className="space-y-5">
//                 <Helmet>
//                     <title>AI Recommendations | Advisor Access | Smart Mentoring System</title>
//                 </Helmet>

//                 {/* Filters */}
//                 <div className="flex flex-col md:flex-row justify-between lg:items-center gap-5">
//                     <div className="flex flex-col md:flex-row lg:items-center gap-5 lg:gap-16">
//                         {/* Category Filters */}
//                         <div>
//                             <h4 className="text-sm font-semibold mb-2">Filter by Category</h4>
//                             <div className="flex flex-wrap gap-2">
//                                 {categories.map(c => (
//                                     <button
//                                         key={c}
//                                         onClick={() => setSelectedCategory(c)}
//                                         className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-all ${selectedCategory === c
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
//                         <div>
//                             <h4 className="text-sm font-semibold mb-2">Filter by Priority</h4>
//                             <div className="flex flex-wrap gap-2">
//                                 {priorities.map(p => (
//                                     <button
//                                         key={p}
//                                         onClick={() => setSelectedPriority(p)}
//                                         className={`px-3 py-1.5 text-sm font-semibold rounded-md border transition-all ${selectedPriority === p
//                                             ? 'bg-gradient-to-b from-teal-900 to-gray-950 text-white border-teal-700'
//                                             : 'bg-white border-gray-300 hover:bg-teal-100 customized-shadow'
//                                             }`}
//                                     >
//                                         {p === 'all' ? 'All' : p.charAt(0).toUpperCase() + p.slice(1)}
//                                     </button>
//                                 ))}
//                             </div>
//                         </div>
//                     </div>

//                     {/* Search */}
//                     <div>
//                         <h4 className="text-sm font-semibold mb-2">Search by Student ID</h4>
//                         <div className="md:w-60 w-full">
//                             <input
//                                 type="text"
//                                 placeholder="Search by Student ID..."
//                                 value={searchTerm}
//                                 onChange={e => setSearchTerm(e.target.value)}
//                                 className="px-3 py-1.5 border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-gray-500 w-full"
//                             />
//                         </div>
//                     </div>
//                 </div>

//                 {/* Table */}
//                 <div className="overflow-hidden border border-gray-200 rounded-xl bg-white shadow-sm pb-2">
//                     <div className="max-h-[56vh] md:max-h-[60vh] lg:max-h-[68vh] overflow-x-auto">
//                         <table className="min-w-full text-sm whitespace-nowrap">
//                             <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-bold tracking-wider uppercase sticky top-0 z-10">
//                                 <tr>
//                                     <th className="px-4 py-3.5">#</th>
//                                     <th className="px-4 py-3.5">Student ID</th>
//                                     <th className="px-4 py-3.5">Student Name</th>
//                                     <th className="px-4 py-3.5">Student Email</th>
//                                     <th className="px-4 py-3.5">Priority</th>
//                                     <th className="px-4 py-3.5">Category</th>
//                                     <th className="px-4 py-3.5">Title</th>
//                                     <th className="px-4 py-3.5">Recommendation</th>
//                                 </tr>
//                             </thead>
//                             <tbody>
//                                 {processedData.length === 0 ? (
//                                     // Show message when no data matches filters/search
//                                     <tr>
//                                         <td colSpan="8" className="px-3 py-24 text-center">
//                                             <div className="flex flex-col items-center justify-center">
//                                                 <svg className="w-14 h-14 mb-2 text-teal-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
//                                                 </svg>
//                                                 <h3 className="text-lg font-semibold mb-2">No Matching Recommendations</h3>
//                                                 <p className="hidden md:block max-w-md mx-auto">
//                                                     No recommendations found matching your current filters or search term. <br />
//                                                     Try changing your filters or search term.
//                                                 </p>
//                                             </div>
//                                         </td>
//                                     </tr>
//                                 ) : (
//                                     // Show data when there are matching results
//                                     processedData.map((r, i) => (
//                                         <tr
//                                             key={i}
//                                             className="border-b hover:bg-teal-50 transition-colors cursor-pointer"
//                                             onClick={() => handleViewDetails(r)}
//                                         >
//                                             <td className="px-4 py-3.5">{i + 1}</td>
//                                             <td className="px-4 py-3.5 text-teal-800 font-bold">{r.studentId}</td>
//                                             <td className="px-4 py-3.5">{r.studentName}</td>
//                                             <td className="px-4 py-3.5">{r.studentEmail}</td>
//                                             <td className="px-4 py-3.5 font-semibold"><PriorityBadge priority={r.priority} /></td>
//                                             <td className="px-4 py-3.5 font-semibold"><CategoryBadge category={r.category} /></td>
//                                             <td className="px-4 py-3.5 max-w-[180px]">
//                                                 <p className="truncate" title={r.title}>{r.title}</p>
//                                             </td>
//                                             <td className="px-4 py-3.5 max-w-[220px]">
//                                                 <p className="truncate" title={r.message}>{r.message}</p>
//                                             </td>
//                                         </tr>
//                                     ))
//                                 )}
//                             </tbody>
//                         </table>
//                     </div>
//                 </div>
//             </div>

//             {/* Details Modal with Smooth Transitions */}
//             {showModal && (
//                 <div className={`fixed inset-0 flex items-center justify-center z-50 p-3 transition-all duration-300 ease-in-out ${isModalVisible ? 'bg-black bg-opacity-50' : 'bg-black bg-opacity-0'}`}>
//                     <div className={`bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[95vh] md:max-h-screen overflow-hidden overflow-y-auto mx-auto transform transition-all duration-300 ease-in-out ${isModalVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
//                         {/* Modal Header */}
//                         <div className="flex justify-between items-center px-4 py-2 border-b border-gray-200 drop-shadow">
//                             <h3 className="text-lg font-semibold">AI Recommendation Details</h3>
//                             <button
//                                 onClick={handleCloseModal}
//                                 className="p-2 hover:bg-gray-200 rounded-full transition-colors flex-shrink-0 ml-2"
//                             >
//                                 <X size={20} className="w-6 h-6" />
//                             </button>
//                         </div>

//                         {/* Modal Content */}
//                         <div className="p-4 overflow-y-auto">
//                             {/* Student Info */}
//                             <h4 className="font-medium mb-2">Student Information</h4>
//                             <div className="bg-gray-100 rounded-lg p-3 mb-4">
//                                 <div className="flex flex-col md:grid md:grid-cols-2 gap-2 md:gap-3 text-sm">
//                                     <div className="flex gap-2">
//                                         <span>Name:</span>
//                                         <span className="font-medium truncate">{selectedRecommendation?.studentName}</span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>ID:</span>
//                                         <span className="font-medium">{selectedRecommendation?.studentId}</span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>Email:</span>
//                                         <span className="font-medium truncate">{selectedRecommendation?.studentEmail}</span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>Semester:</span>
//                                         <span className="font-medium">{selectedRecommendation?.studentSemester}</span>
//                                     </div>
//                                     <div className="md:col-span-2 space-x-2">
//                                         <span>Department:</span>
//                                         <span className="font-medium">{selectedRecommendation?.studentDepartment}</span>
//                                     </div>
//                                 </div>
//                             </div>

//                             {/* Recommendation Details */}
//                             <h4 className="font-semibold mb-2">Recommendation Details</h4>
//                             <div className='bg-gray-100 rounded-lg p-3 mb-4'>
//                                 <div className="flex flex-col md:grid md:grid-cols-2 gap-2 md:gap-3 text-sm capitalize">
//                                     <div className="flex gap-2">
//                                         <span>Title:</span>
//                                         <span className="font-medium">
//                                             {selectedRecommendation?.title}
//                                         </span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>Priority:</span>
//                                         <span className={`w-16 rounded-full text-xs text-center font-semibold ${getPriorityBadge(selectedRecommendation?.priority)}`}>
//                                             {selectedRecommendation?.priority || 'medium'}
//                                         </span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>Category:</span>
//                                         <span className="font-medium">{selectedRecommendation?.category || 'other'}</span>
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <span>Type:</span>
//                                         <span className="font-medium">{(selectedRecommendation?.type || '').replace('_', ' ')}</span>
//                                     </div>
//                                 </div>
//                             </div>

//                             {/* AI Analysis */}
//                             <div className="mb-4">
//                                 <h4 className="font-semibold mb-2">AI Analysis</h4>
//                                 <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
//                                     <p className="text-sm font-medium leading-relaxed">
//                                         {selectedRecommendation?.message}
//                                     </p>
//                                 </div>
//                             </div>

//                             {/* Suggested Actions */}
//                             <div>
//                                 <h4 className="font-semibold mb-2">Suggested Actions</h4>
//                                 <div className="flex items-start gap-2 text-sm">
//                                     <span className="text-red-600 flex-shrink-0">•</span>
//                                     <span className="font-medium">{selectedRecommendation?.suggestion}</span>
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Modal Footer */}
//                         <div className="flex flex-col md:flex-row justify-between items-stretch sm:items-center gap-5 p-4 border-t border-gray-200 bg-gray-50">
//                             <div className="hidden md:block text-sm text-center">
//                                 AI-generated recommendation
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
//                                     className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-b from-teal-700 to-teal-950 rounded-lg hover:bg-gradient-to-br transition-all duration-200 transform"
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