import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import useAuth from '../../../../Hooks/useAuth';
import useAxiosSecure from '../../../../Hooks/useAxiosSecure';

const AIRecommendationsTable = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');

    // Fetch data
    const { data: recommendationsData, isLoading, isError, error } = useQuery({
        queryKey: ['aiRecommendations', user?.user_id],
        queryFn: async () => {
            if (!user?.user_id) throw new Error('User not authenticated');
            const res = await axiosSecure.get(`/ai-recommendations/mentor/${user.user_id}`);
            return res.data;
        },
        enabled: !!user?.user_id,
        retry: 2,
    });

    // Categories
    const categories = useMemo(() => {
        if (!recommendationsData?.data?.students) return [];
        const setCat = new Set();
        recommendationsData.data.students.forEach(student => {
            student.allRecommendations?.forEach(r => setCat.add(r.category || 'other'));
        });
        return ['all', ...Array.from(setCat).sort()];
    }, [recommendationsData]);

    // Processed data (sort by priority, search by studentId)
    const processedData = useMemo(() => {
        if (!recommendationsData?.data?.students) return [];
        let all = [];

        recommendationsData.data.students.forEach(s => {
            s.allRecommendations?.forEach(r =>
                all.push({
                    ...r,
                    studentName: s.studentName,
                    studentEmail: s.studentEmail,
                    studentDepartment: s.studentDepartment,
                    studentSemester: s.studentSemester,
                    studentId: s.studentId,
                })
            );
        });

        // Filter by category
        if (selectedCategory !== 'all')
            all = all.filter(r => (r.category || 'other') === selectedCategory);

        // Filter by student ID
        if (searchTerm) {
            const t = searchTerm.toLowerCase();
            all = all.filter(r => r.studentId?.toLowerCase().includes(t));
        }

        // Sort strictly by priority
        const priorityOrder = { high: 1, medium: 2, low: 3 };
        all.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

        return all;
    }, [recommendationsData, selectedCategory, searchTerm]);

    // Priority Badge
    const PriorityBadge = ({ priority }) => {
        const styles = {
            high: 'bg-red-50 text-red-700 border border-red-200',
            medium: 'bg-amber-50 text-amber-700 border border-amber-200',
            low: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
        };
        return (
            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${styles[priority]}`}>
                {priority.charAt(0).toUpperCase() + priority.slice(1)}
            </span>
        );
    };

    // Category Badge
    const CategoryBadge = ({ category }) => {
        const styles = {
            academic: 'bg-blue-50 text-blue-700 border border-blue-200',
            financial: 'bg-purple-50 text-purple-700 border border-purple-200',
            attendance: 'bg-orange-50 text-orange-700 border border-orange-200',
            risk: 'bg-rose-50 text-rose-700 border border-rose-200',
            other: 'bg-gray-50 text-gray-700 border border-gray-200',
        };
        return (
            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${styles[category] || styles.other}`}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
            </span>
        );
    };

    // Loading & error states
    if (isLoading)
        return (
            <div className="flex flex-col justify-center items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
            </div>
        );

    if (isError)
        return (
            <div className="p-8 bg-red-50 border border-red-200 rounded-xl text-center text-red-700">
                {error.message || 'Failed to load recommendations.'}
            </div>
        );

    if (!recommendationsData?.data?.students?.length)
        return (
            <div className="p-12 text-center bg-white border border-gray-200 rounded-xl">
                No students assigned yet.
            </div>
        );

    if (processedData.length === 0)
        return (
            <div className="p-12 text-center bg-white border border-gray-200 rounded-xl">
                No matching recommendations.
            </div>
        );

    return (
        <div className="space-y-5">
            {/* Filters */}
            <div className="flex flex-wrap flex-col md:flex-row md:items-center md:justify-between gap-3">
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

                <div>
                    <input
                        type="text"
                        placeholder="Search by Student ID..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="px-3 py-2 border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm placeholder:text-gray-500 md:w-64 w-full"
                    />
                </div>
            </div>

            {/* Table */}
            <div className="overflow-hidden border border-gray-200 rounded-xl bg-white shadow-sm pb-2">
                <div className="max-h-[58vh] md:max-h-[68vh] lg:max-h-[72vh] overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-bold tracking-wider uppercase sticky top-0 z-10 whitespace-nowrap">
                            <tr>
                                <th className="px-4 py-3.5">#</th>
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
                            {processedData.map((r, i) => (
                                <tr key={i} className="border-b hover:bg-teal-50 transition-colors whitespace-nowrap">
                                    <td className="px-4 py-3.5 text-teal-700 font-semibold">{i + 1}</td>
                                    <td className="px-4 py-3.5 text-teal-700 font-semibold">{r.studentId}</td>
                                    <td className="px-4 py-3.5">{r.studentName}</td>
                                    <td className="px-4 py-3.5">{r.studentEmail}</td>
                                    <td className="px-4 py-3.5"><PriorityBadge priority={r.priority} /></td>
                                    <td className="px-4 py-3.5"><CategoryBadge category={r.category || 'other'} /></td>

                                    {/* ✅ Working Truncate with Tooltip */}
                                    <td className="px-4 py-3.5 max-w-[180px]">
                                        <p className="truncate" title={r.title}>{r.title}</p>
                                    </td>
                                    <td className="px-4 py-3.5 max-w-[220px]">
                                        <p className="truncate" title={r.message}>{r.message}</p>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AIRecommendationsTable;
