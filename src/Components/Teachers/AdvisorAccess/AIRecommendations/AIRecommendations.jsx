import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../../../../Hooks/useAuth';
import aiRecommendationsData from '../../../../data/ai-recommendations.json';
import { Helmet } from 'react-helmet-async';

const AIRecommendationsTable = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    // State management
    const [aiRecommendations, setAiRecommendations] = useState([]);
    const [selectedRecommendation, setSelectedRecommendation] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [loading, setLoading] = useState(true);
    const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });

    // Fetch AI recommendations data
    useEffect(() => {
        const fetchAIRecommendations = async () => {
            try {
                setLoading(true);
                // Using imported JSON data
                const allRecommendations = aiRecommendationsData.recommendations || [];

                // Filter recommendations to show only those where user_id matches mentorId
                const filteredRecommendations = allRecommendations.filter(
                    recommendation => recommendation.mentorId === user?.user_id
                );

                setAiRecommendations(filteredRecommendations);
            } catch (error) {
                console.error('Error fetching AI recommendations:', error);
                setAiRecommendations([]);
            } finally {
                setLoading(false);
            }
        };

        fetchAIRecommendations();
    }, [user?.user_id]); // Add user_id as dependency

    // Handle modal open with smooth transition
    const handleViewDetails = (recommendation) => {
        setSelectedRecommendation(recommendation);
        setShowModal(true);

        // Use setTimeout to ensure the modal element is in DOM before adding visible class
        setTimeout(() => {
            setIsModalVisible(true);
        }, 10);

        // Mark as read when viewed
        if (!recommendation.isRead) {
            setAiRecommendations(prev =>
                prev.map(rec =>
                    rec.id === recommendation.id ? { ...rec, isRead: true } : rec
                )
            );
        }
    };

    // Handle modal close with smooth transition
    const handleCloseModal = () => {
        setIsModalVisible(false);
        setTimeout(() => {
            setShowModal(false);
            setSelectedRecommendation(null);
        }, 300);
    };

    // Sort recommendations - High to Low priority and Read to bottom
    const sortedRecommendations = [...aiRecommendations].sort((a, b) => {
        // First sort by read status - unread first, read last
        if (a.isRead !== b.isRead) {
            return a.isRead ? 1 : -1;
        }

        // Then sort by priority - high to low
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const aPriority = priorityOrder[a.priority] || 0;
        const bPriority = priorityOrder[b.priority] || 0;

        if (aPriority > bPriority) return -1;
        if (aPriority < bPriority) return 1;

        // If same priority, sort by date (most recent first)
        if (sortConfig.key === 'date') {
            if (a.date < b.date) return sortConfig.direction === 'asc' ? -1 : 1;
            if (a.date > b.date) return sortConfig.direction === 'asc' ? 1 : -1;
        }

        return 0;
    });

    // Handle sort
    const handleSort = (key) => {
        setSortConfig({
            key,
            direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc'
        });
    };

    // Navigate to student page
    const handleViewStudent = (studentId) => {
        handleCloseModal();
        setTimeout(() => {
            navigate(`/advisorAccess/student-monitoring/${studentId}`);
        }, 300);
    };

    // Get priority badge styles
    const getPriorityBadge = (priority) => {
        const styles = {
            high: 'bg-red-100 text-red-800 border border-red-200',
            medium: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
            low: 'bg-green-200 text-green-800 border border-green-300'
        };
        return styles[priority] || styles.medium;
    };

    // Get status badge
    const getStatusBadge = (isRead) => {
        return isRead
            ? 'bg-green-200 text-green-800 border border-green-300'
            : 'bg-blue-200 text-blue-800 border border-blue-300';
    };

    if (loading) {
        return (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto"></div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-lg shadow-lg border border-gray-200 pb-2">
            <Helmet>
                <title>AI Recommendations | Advisor Access | Smart Mentoring System</title>
            </Helmet>

            {/* Header */}
            <div className="p-4 md:p-6 border-b border-gray-200">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-semibold">AI Recommendations</h2>
                        <p className="mt-1 text-sm">
                            AI-powered student monitoring and intervention suggestions
                        </p>
                    </div>
                    <div className="text-sm">
                        Total: <strong>{aiRecommendations.length}</strong> recommendations
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto max-h-[67vh]">
                <table className="w-full">
                    <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-left text-white font-medium uppercase tracking-wider sticky top-0 z-10">
                        <tr>
                            <th className="px-6 py-3">SL</th>
                            <th className="px-6 py-3 cursor-pointer">Student ID</th>
                            <th
                                className="px-6 py-3 cursor-pointer"
                                onClick={() => handleSort('studentName')}
                            >
                                <div className="flex items-center gap-1">
                                    Name
                                    {sortConfig.key === 'studentName' && (
                                        <span>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                                    )}
                                </div>
                            </th>
                            <th
                                className="px-6 py-3 cursor-pointer"
                                onClick={() => handleSort('priority')}
                            >
                                <div className="flex justify-center items-center gap-1">
                                    Priority
                                    {sortConfig.key === 'priority' && (
                                        <span>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                                    )}
                                </div>
                            </th>
                            <th className="px-6 py-3">
                                Message Preview
                            </th>
                            <th
                                className="px-6 py-3 cursor-pointer"
                                onClick={() => handleSort('date')}
                            >
                                <div className="flex items-center gap-1">
                                    Date
                                    {sortConfig.key === 'date' && (
                                        <span>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                                    )}
                                </div>
                            </th>
                            <th className="px-6 py-3 text-center">
                                Status
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {sortedRecommendations.length === 0 ? (
                            <tr>
                                <td colSpan="8" className="px-6 py-8 text-center">
                                    No AI recommendations found
                                </td>
                            </tr>
                        ) : (
                            sortedRecommendations.map((recommendation, index) => (
                                <tr
                                    key={recommendation.id}
                                    className={`hover:bg-white cursor-pointer transition-colors text-sm whitespace-nowrap ${!recommendation.isRead ? 'bg-teal-50' : ''
                                        }`}
                                    onClick={() => handleViewDetails(recommendation)}
                                >
                                    <td className="px-6 py-3">{index + 1}</td>
                                    <td className="px-6 py-3 font-semibold text-teal-800">
                                        {recommendation.studentId}
                                    </td>
                                    <td className="px-6 py-3 font-medium">
                                        {recommendation.studentName}
                                    </td>
                                    <td className="px-6 py-3 capitalize text-center">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getPriorityBadge(recommendation.priority)}`}>
                                            {recommendation.priority}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3">
                                        <div className="line-clamp-1 max-w-md truncate">
                                            {recommendation.fullMessage}
                                        </div>
                                    </td>
                                    <td className="px-6 py-3">
                                        {recommendation.date}
                                    </td>
                                    <td className="px-6 py-3 text-center">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusBadge(recommendation.isRead)}`}>
                                            {recommendation.isRead ? 'Read' : 'New'}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Details Modal with Smooth Transitions */}
            {showModal && (
                <div className={`fixed inset-0 flex items-center justify-center z-50 p-3 transition-all duration-300 ease-in-out ${isModalVisible ? 'bg-black bg-opacity-50' : 'bg-black bg-opacity-0'}`}>
                    <div className={`bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[95vh] md:max-h-screen overflow-hidden overflow-y-auto mx-auto transform transition-all duration-300 ease-in-out ${isModalVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
                        {/* Modal Header */}
                        <div className="flex justify-between items-start p-4 md:p-6 border-b border-gray-200">
                            <div className="flex-1 min-w-0 break-all">
                                <h3 className="text-lg font-semibold">
                                    AI Recommendation Details
                                </h3>
                                <p className="mt-1 text-sm">
                                    Complete analysis and suggested actions
                                </p>
                            </div>
                            <button
                                onClick={handleCloseModal}
                                className="p-2 hover:bg-gray-200 rounded-full transition-colors flex-shrink-0 ml-2"
                            >
                                <X size={20} className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="p-4 md:p-6 overflow-y-auto">
                            {/* Student Info */}
                            <h4 className="font-medium mb-2">Student Information</h4>
                            <div className="bg-gray-50 rounded-lg p-4 mb-4">
                                <div className="grid grid-cols-2 gap-3 text-sm">
                                    <div className="flex flex-col md:flex-row gap-1 md:gap-2">
                                        <span>Name:</span>
                                        <span className="font-medium truncate">{selectedRecommendation?.studentName}</span>
                                    </div>
                                    <div className="flex flex-col md:flex-row gap-1 md:gap-2">
                                        <span>ID:</span>
                                        <span className="font-medium">{selectedRecommendation?.studentId}</span>
                                    </div>
                                    <div className="flex flex-col md:flex-row gap-1 md:gap-2">
                                        <span>Priority:</span>
                                        <span className={`w-16 rounded-full text-xs text-center font-semibold capitalize ${getPriorityBadge(selectedRecommendation?.priority)}`}>
                                            {selectedRecommendation?.priority}
                                        </span>
                                    </div>
                                    <div className="flex flex-col md:flex-row gap-1 md:gap-2">
                                        <span>Date:</span>
                                        <span className="font-medium">{selectedRecommendation?.date}</span>
                                    </div>
                                </div>
                            </div>

                            {/* AI Analysis */}
                            <div className="mb-4 md:mb-6">
                                <h4 className="font-semibold mb-3">AI Analysis</h4>
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                                    <p className="text-sm font-medium leading-relaxed text-justify">
                                        {selectedRecommendation?.fullMessage}
                                    </p>
                                </div>
                            </div>

                            {/* Suggested Actions */}
                            <div>
                                <h4 className="font-semibold mb-3">Suggested Actions</h4>
                                <div className="space-y-2">
                                    {selectedRecommendation?.priority === 'high' && (
                                        <>
                                            <div className="flex items-start gap-2 text-sm">
                                                <span className="text-red-600 mt-0.5 flex-shrink-0">•</span>
                                                <span>Immediate intervention required</span>
                                            </div>
                                            <div className="flex items-start gap-2 text-sm">
                                                <span className="text-red-600 mt-0.5 flex-shrink-0">•</span>
                                                <span>Schedule urgent meeting with student</span>
                                            </div>
                                        </>
                                    )}
                                    {selectedRecommendation?.priority === 'medium' && (
                                        <>
                                            <div className="flex items-start gap-2 text-sm">
                                                <span className="text-yellow-600 mt-0.5 flex-shrink-0">•</span>
                                                <span>Monitor student progress closely</span>
                                            </div>
                                            <div className="flex items-start gap-2 text-sm">
                                                <span className="text-yellow-600 mt-0.5 flex-shrink-0">•</span>
                                                <span>Schedule advising session within 1 week</span>
                                            </div>
                                        </>
                                    )}
                                    {selectedRecommendation?.priority === 'low' && (
                                        <>
                                            <div className="flex items-start gap-2 text-sm">
                                                <span className="text-green-600 mt-0.5 flex-shrink-0">•</span>
                                                <span>Positive reinforcement and encouragement</span>
                                            </div>
                                            <div className="flex items-start gap-2 text-sm">
                                                <span className="text-green-600 mt-0.5 flex-shrink-0">•</span>
                                                <span>Discuss advanced opportunities</span>
                                            </div>
                                        </>
                                    )}
                                    <div className="flex items-start gap-2 text-sm">
                                        <span className="mt-0.5 flex-shrink-0">•</span>
                                        <span>Update student progress tracking system</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex flex-col md:flex-row justify-between items-stretch sm:items-center gap-5 p-4 md:p-6 border-t border-gray-200 bg-gray-50">
                            <div className="text-sm text-center">
                                AI-generated recommendation • {selectedRecommendation?.date}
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
        </div>
    );
};

export default AIRecommendationsTable;
