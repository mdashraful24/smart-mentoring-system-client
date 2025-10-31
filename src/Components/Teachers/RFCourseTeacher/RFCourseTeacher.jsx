import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { FaSearch, FaTimes } from "react-icons/fa";
import { FiUser, FiBook, FiMessageSquare, FiAlertTriangle } from "react-icons/fi";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { format } from "date-fns";
import { Helmet } from "react-helmet-async";

const RFCourseTeacher = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);

    // Fetch requests data using React Query
    const { data: requests = [], isLoading, error } = useQuery({
        queryKey: ['courseTeacherRequests', user?.user_id],
        queryFn: async () => {
            if (!user?.user_id) return [];
            const response = await axiosSecure.get(`/requests-from-course-teacher/course-teacher/${user.user_id}`);
            return response.data;
        },
        enabled: !!user?.user_id,
    });

    // Filter requests based on search term
    const filteredRequests = requests.filter(request =>
        request.student_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.request_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.teacher_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.course_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.request_reason?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Toggle row expansion
    const toggleRowExpansion = (id) => {
        setExpandedRow(expandedRow === id ? null : id);
    };

    // Get status badge color
    const getStatusBadge = (status) => {
        const statusConfig = {
            pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Pending' },
            approved: { color: 'bg-green-100 text-green-800 border-green-200', label: 'Approved' },
            rejected: { color: 'bg-red-100 text-red-800 border-red-200', label: 'Rejected' },
            completed: { color: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Completed' }
        };

        const config = statusConfig[status] || statusConfig.pending;
        return (
            <span className={`px-2 py-1 rounded-full text-xs font-medium border ${config.color}`}>
                {config.label}
            </span>
        );
    };

    return (
        <div className="pt-16 pb-8 min-h-screen">
            <Helmet>
                <title>Request to Course Teacher | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-lg md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Course Teacher
            </h2>
            <div className="px-3">
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Total Requests</p>
                                <p className="text-2xl font-bold text-teal-800">{requests.length}</p>
                            </div>
                            <div className="bg-teal-100 p-3 rounded-full">
                                <FiBook className="h-6 w-6 text-teal-600" />
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Pending</p>
                                <p className="text-2xl font-bold text-yellow-600">
                                    {requests.filter(req => req.status === 'pending').length}
                                </p>
                            </div>
                            <div className="bg-yellow-100 p-3 rounded-full">
                                <FiAlertTriangle className="h-6 w-6 text-yellow-600" />
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Approved</p>
                                <p className="text-2xl font-bold text-green-600">
                                    {requests.filter(req => req.status === 'approved').length}
                                </p>
                            </div>
                            <div className="bg-green-100 p-3 rounded-full">
                                <FiUser className="h-6 w-6 text-green-600" />
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Completed</p>
                                <p className="text-2xl font-bold text-blue-600">
                                    {requests.filter(req => req.status === 'completed').length}
                                </p>
                            </div>
                            <div className="bg-blue-100 p-3 rounded-full">
                                <FiMessageSquare className="h-6 w-6 text-blue-600" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-6">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                            <h3 className="text-lg md:text-xl text-teal-800 font-bold">
                                All Requests
                            </h3>
                            {isLoading && (
                                <div className="flex items-center text-teal-600 text-sm">
                                    <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Loading...
                                </div>
                            )}
                        </div>

                        {/* Search Box */}
                        <div className="w-full md:w-5/12 lg:w-3/12">
                            <div className="relative w-full">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <FaSearch className="text-gray-500" />
                                </div>
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Search requests..."
                                    className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                                />
                                {searchTerm && (
                                    <motion.button
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        onClick={() => setSearchTerm("")}
                                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                    >
                                        <FaTimes className="text-gray-400 hover:text-gray-600" />
                                    </motion.button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Table Content */}
                    {error ? (
                        <div className="text-center py-10 text-red-600">
                            <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
                                <FiAlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                                <h4 className="text-lg font-semibold text-red-800 mb-2">Error Loading Data</h4>
                                <p className="text-red-600">{error.message}</p>
                                <button
                                    onClick={() => window.location.reload()}
                                    className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                                >
                                    Retry
                                </button>
                            </div>
                        </div>
                    ) : isLoading ? (
                        <div className="flex justify-center items-center py-40">
                            <div className="text-center">
                                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700 mx-auto mb-4"></div>
                                <p className="text-gray-600">Loading requests...</p>
                            </div>
                        </div>
                    ) : filteredRequests.length === 0 ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-teal-700 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium">
                                {searchTerm
                                    ? "No requests match your search"
                                    : "No requests submitted yet"}
                            </h4>
                            <p className="mt-1 text-gray-500">
                                {searchTerm
                                    ? "Try adjusting your search terms"
                                    : "Start by submitting a request to a course teacher"}
                            </p>
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm("")}
                                    className="mt-4 px-4 py-2 bg-teal-800 text-white rounded-lg hover:bg-teal-700 transition-colors"
                                >
                                    Clear Search
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <div className="max-h-[600px] overflow-y-auto">
                                <table className="min-w-full text-sm border border-gray-200">
                                    <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
                                        <tr>
                                            <th className="px-6 py-3">SL</th>
                                            <th className="px-6 py-3">Student ID</th>
                                            <th className="px-6 py-3">Teacher</th>
                                            <th className="px-6 py-3">Course</th>
                                            <th className="px-6 py-3">Request Title</th>
                                            <th className="px-6 py-3">Status</th>
                                            <th className="px-6 py-3">Date</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {filteredRequests.map((request, index) => (
                                            <tr
                                                key={request.id}
                                                className={`cursor-pointer transition-colors duration-200 ${expandedRow === request.id
                                                    ? 'bg-teal-50 border-l-4 border-teal-700'
                                                    : 'bg-white hover:bg-teal-50'
                                                    } ${request.status === 'pending' && expandedRow !== request.id ? 'border-l-4 border-red-600' : ''}`}
                                                onClick={(e) => toggleRowExpansion(request.id, e)}
                                            >
                                                <td
                                                    className="px-6 py-2.5 whitespace-nowrap"
                                                >
                                                    {index + 1}
                                                </td>
                                                <td
                                                    className="px-6 py-2.5 text-teal-800 font-semibold whitespace-nowrap"
                                                >
                                                    {request.student_id}
                                                </td>
                                                <td
                                                    className="px-6 py-2.5 whitespace-nowrap"
                                                >
                                                    <span className="w-40 line-clamp-1">{request.teacher_name}</span>
                                                </td>
                                                <td
                                                    className="px-6 py-2.5 whitespace-nowrap"
                                                >
                                                    <span className="w-40 line-clamp-1">{request.course_code}</span>
                                                </td>
                                                <td
                                                    className="px-6 py-2.5"
                                                >
                                                    <span className="w-40 line-clamp-1">{request.request_title}</span>
                                                </td>
                                                <td
                                                    className="px-6 py-2.5 whitespace-nowrap"
                                                >
                                                    {getStatusBadge(request.status)}
                                                </td>
                                                <td
                                                    className="px-6 py-2.5 whitespace-nowrap"
                                                >
                                                    {format(new Date(request.created_at), 'MMM d, yyyy')}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Expanded Row Details */}
                    {expandedRow && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3 }}
                            className="mt-4"
                        >
                            {filteredRequests
                                .filter(request => request.id === expandedRow)
                                .map((request) => (
                                    <div key={request.id} className="bg-teal-50 border border-teal-200 rounded-lg p-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                            {/* Student Details */}
                                            <div>
                                                <h4 className="font-bold text-teal-800 mb-1">
                                                    Student Information
                                                </h4>
                                                <div className="space-y-2 text-sm">
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Student ID:</span>
                                                        <span>{request.student_id}</span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Name:</span>
                                                        <span>{request.student_name}</span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Email:</span>
                                                        <span className="break-all">{request.student_email}</span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Semester:</span>
                                                        <span>{request.semester}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Teacher Details */}
                                            <div>
                                                <h4 className="font-bold text-teal-800 mb-1">
                                                    Teacher Information
                                                </h4>
                                                <div className="space-y-2 text-sm">
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Teacher ID:</span>
                                                        <span>{request.teacher_id}</span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Name:</span>
                                                        <span>{request.teacher_name}</span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Email:</span>
                                                        <span className="break-all">{request.teacher_email}</span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Course Code:</span>
                                                        <span>{request.course_code}</span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Course Title:</span>
                                                        <span>{request.course_title}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Submitted Details */}
                                            <div>
                                                <h4 className="font-bold text-teal-800 mb-1">
                                                    Submitted Details
                                                </h4>
                                                <div className="space-y-2 text-sm">
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">ID:</span>
                                                        <span>
                                                            {request.submitted_by_user_id}
                                                        </span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Name:</span>
                                                        <span>
                                                            {request.submitted_by_name}
                                                        </span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Email:</span>
                                                        <span>
                                                            {request.submitted_by_email}
                                                        </span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Department:</span>
                                                        <span>
                                                            {request.submitted_by_department}
                                                        </span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Designation:</span>
                                                        <span>
                                                            {request.submitted_by_designation}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Request Details */}
                                            <div>
                                                <h4 className="font-bold text-teal-800 mb-1">
                                                    Request Details
                                                </h4>
                                                <div className="space-y-2 text-sm">
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Title:</span>
                                                        <span>{request.request_title}</span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Reason:</span>
                                                        <span>{request.request_reason}</span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Status:</span>
                                                        <span>{getStatusBadge(request.status)}</span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className="font-semibold">Request Send:</span>
                                                        <span>
                                                            {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Request Details Text */}
                                        <div className="mt-4 text-sm">
                                            <h5 className="font-semibold text-teal-800 mb-2">Request Description:</h5>
                                            <div className="bg-white p-4 rounded-lg border border-teal-100 shadow-sm">
                                                <p className="leading-relaxed">{request.request_details}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                        </motion.div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default RFCourseTeacher;
