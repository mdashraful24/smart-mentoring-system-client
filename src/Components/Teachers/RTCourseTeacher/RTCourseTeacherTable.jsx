import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { FaSearch, FaTimes } from "react-icons/fa";
import { Helmet } from "react-helmet-async";
import { format } from "date-fns";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { FiMessageSquare } from "react-icons/fi";
import { showAlert } from "../../../Utilities/alertConfig";

const RTCourseTeacherTable = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();

    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);

    // React Query for fetching requests
    const { data: requestsData = [], isLoading: requestsLoading, error: requestsError } = useQuery({
        queryKey: ['courseTeacherRequests', user?.user_id],
        queryFn: async () => {
            if (!user?.user_id) return [];
            const response = await axiosSecure.get(`/requests-from-course-teacher/course-teacher/${user.user_id}`);
            return response.data;
        },
        enabled: !!user?.user_id,
    });

    // React Query Mutation for updating request status on expand
    const expandRequestMutation = useMutation({
        mutationFn: async (requestData) => {
            const response = await axiosSecure.patch(`/requests-from-course-teacher/${requestData.requestId}/expand`, {
                status: requestData.status
            });
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['courseTeacherRequests', user?.email]);
        },
        onError: (error) => {
            console.error("Error updating request on expand:", error);

            // Use showAlert.error for patch operation errors
            showAlert.error(
                "Update Failed",
                error.response?.data?.message || "Failed to update request status. Please try again."
            );
        }
    });

    // Filter requests based on search term
    const filteredRequests = requestsData.filter(request =>
        request.student_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.request_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.teacher_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.course_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.request_reason?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Get status badge color
    const getStatusBadge = (status) => {
        const statusConfig = {
            pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Pending' },
            accepted: { color: 'bg-green-100 text-green-800 border-green-200', label: 'Accepted & Responded' },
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

    const toggleRowExpansion = (id) => {
        if (expandedRow !== id) {
            const requestToExpand = requestsData.find(request => request.id === id);

            if (requestToExpand) {
                // Only update status if current status is 'accepted' and not already 'completed'
                if (requestToExpand.status === 'accepted' && requestToExpand.status !== 'completed') {
                    expandRequestMutation.mutate({
                        requestId: id,
                        status: 'completed'
                    });
                }
                // For rejected status, send status as 'rejected' to indicate we only want to update received_date
                else if (requestToExpand.status === 'rejected' && !requestToExpand.received_date) {
                    expandRequestMutation.mutate({
                        requestId: id,
                        status: 'rejected'
                    });
                }
            }
        }
        setExpandedRow(expandedRow === id ? null : id);
    };

    return (
        <div className="pt-20 pb-8 min-h-screen">
            <Helmet>
                <title>List of Requests to Mentor | Course Teacher Request to Mentor | Smart Mentoring System</title>
            </Helmet>

            <div className="px-3 lg:px-4">
                <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4 self-start">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                            <h3 className="text-lg md:text-xl text-teal-800 font-bold">
                                List of Requests to Mentor
                            </h3>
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
                                    placeholder="Search by ID or request title"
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

                    {requestsLoading ? (
                        <div className="flex justify-center items-center py-40">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                        </div>
                    ) : requestsError ? (
                        <div className="text-center py-10 text-red-600">
                            <p>Error loading requests: {requestsError.message}</p>
                        </div>
                    ) : filteredRequests.length === 0 ? (
                        <div className="text-center py-5">
                            <svg className="mx-auto h-12 w-12 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium">
                                {searchTerm
                                    ? "No requests match your search"
                                    : "No requests submitted yet"}
                            </h4>
                            <p className="mt-1">
                                {searchTerm
                                    ? "Try adjusting your search"
                                    : "Submit a new request to get started"}
                            </p>
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm("")}
                                    className="mt-4 px-4 py-2 bg-teal-800 text-white rounded-lg hover:bg-teal-700"
                                >
                                    Clear Search
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <div className="max-h-[700px] overflow-y-auto">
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
                                            <React.Fragment key={request.id}>
                                                <tr
                                                    className={`cursor-pointer transition-colors duration-200 ${expandedRow === request.id
                                                        ? 'bg-teal-50'
                                                        : 'bg-white hover:bg-teal-50'
                                                        } ${(request.status === 'accepted' || (request.status === 'rejected' && request.received_date === null)) && expandedRow !== request.id ? 'border-l-4 border-red-600' : ''}`}
                                                    onClick={() => toggleRowExpansion(request.id)}
                                                >
                                                    <td
                                                        className={`px-6 py-3 whitespace-nowrap ${expandedRow === request.id
                                                            ? 'border-l-4 border-teal-700'
                                                            : (request.status === 'accepted' || (request.status === 'rejected' && request.received_date === null))
                                                                ? 'border-l-4 border-red-600'
                                                                : ''
                                                            }`}
                                                    >
                                                        {index + 1}
                                                    </td>
                                                    <td className="px-6 py-3 text-teal-800 font-semibold whitespace-nowrap">{request.student_id}</td>
                                                    <td className="px-6 py-3 whitespace-nowrap">
                                                        <span className="w-40 line-clamp-1">{request.teacher_name}</span>
                                                    </td>
                                                    <td className="px-6 py-3 whitespace-nowrap">
                                                        <span className="w-40 line-clamp-1">{request.course_code}</span>
                                                    </td>
                                                    <td className="px-6 py-3">
                                                        <span className="w-40 line-clamp-1">{request.request_title}</span>
                                                    </td>
                                                    <td className="px-6 py-3 whitespace-nowrap">
                                                        {getStatusBadge(request.status)}
                                                    </td>
                                                    <td className="px-6 py-3 whitespace-nowrap">
                                                        {format(new Date(request.created_at), 'MMMM d, yyyy')}
                                                    </td>
                                                </tr>

                                                {expandedRow === request.id && (
                                                    <tr className="bg-teal-50">
                                                        {/* Content for large screens */}
                                                        <td colSpan="7" className="px-3 py-3 border hidden md:table-cell">
                                                            <motion.div
                                                                initial={{ opacity: 0, height: 0 }}
                                                                animate={{ opacity: 1, height: 'auto' }}
                                                                exit={{ opacity: 0, height: 0 }}
                                                                transition={{ duration: 0.2 }}
                                                                className="overflow-hidden"
                                                            >
                                                                <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
                                                                            <p><span className="font-semibold">ID:</span> {request.student_id}</p>
                                                                            <p><span className="font-semibold">Name:</span> {request.student_name}</p>
                                                                            <p><span className="font-semibold">Email:</span> {request.student_email}</p>
                                                                            <p><span className="font-semibold">Semester:</span> {request.semester}</p>
                                                                            <p><span className="font-semibold">Department:</span> {request.student_department}</p>
                                                                        </div>
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Mentor Details:</h4>
                                                                            <p><span className="font-semibold">ID:</span> {request.submitted_by_user_id}</p>
                                                                            <p><span className="font-semibold">Name:</span> {request.submitted_by_name}</p>
                                                                            <p><span className="font-semibold">Email:</span> {request.submitted_by_email}</p>
                                                                            <p><span className="font-semibold">Designation:</span> {request.submitted_by_designation}</p>
                                                                            <p><span className="font-semibold">Department:</span> {request.submitted_by_department}</p>
                                                                        </div>
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
                                                                            <p><span className="font-semibold">Request Title:</span> {request.request_title}</p>
                                                                            <p><span className="font-semibold">Request Reason:</span> {request.request_reason}</p>
                                                                            <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(request.status)}</p>
                                                                            <p><span className="font-semibold">Submitted Date:</span> {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}</p>
                                                                            {request.received_date && (
                                                                                <p><span className="font-semibold">Received Date:</span> {format(new Date(request.received_date), 'MMMM d, yyyy, h:mm a')}</p>
                                                                            )}
                                                                            <p><span className="font-semibold">Submitted By:</span> {request.submitted_by_name} ({request.submitted_by_designation})</p>
                                                                            <p className="mt-2"><span className="font-semibold">Request Details:</span></p>
                                                                            <p className="bg-teal-100 shadow p-2 rounded">{request.request_details}</p>
                                                                        </div>
                                                                    </div>

                                                                    {/* Mentor Response */}
                                                                    {request?.teacher_response &&
                                                                        <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
                                                                            <div className="flex items-center justify-between mb-3">
                                                                                <h4 className="font-bold text-teal-800">Mentor's Response:</h4>
                                                                                <div className="flex items-center gap-2">
                                                                                    {["accepted", "rejected"].includes(request?.status) && (
                                                                                        <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
                                                                                            New
                                                                                        </span>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                            <div className="flex items-start space-x-2">
                                                                                <div className="flex-shrink-0">
                                                                                    <FiMessageSquare className="h-5 w-5 text-teal-600" />
                                                                                </div>
                                                                                <div className="flex-1 min-w-0">
                                                                                    <p className="whitespace-pre-wrap font-medium">
                                                                                        {request?.teacher_response}
                                                                                    </p>
                                                                                    <p className="text-xs mt-2">
                                                                                        Responded on: {format(new Date(request.response_date), 'MMMM d, yyyy - h:mm a')}
                                                                                    </p>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    }
                                                                </div>
                                                            </motion.div>
                                                        </td>

                                                        {/* Content for small screens */}
                                                        <td colSpan="3" className="px-3 py-3 border table-cell sm:hidden">
                                                            <motion.div
                                                                initial={{ opacity: 0, height: 0 }}
                                                                animate={{ opacity: 1, height: 'auto' }}
                                                                exit={{ opacity: 0, height: 0 }}
                                                                transition={{ duration: 0.2 }}
                                                                className="overflow-hidden"
                                                            >
                                                                <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                    <div className="grid grid-cols-1 gap-4">
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
                                                                            <p><span className="font-semibold">ID:</span> {request.student_id}</p>
                                                                            <p><span className="font-semibold">Name:</span> {request.student_name}</p>
                                                                            <p><span className="font-semibold">Email:</span> {request.student_email}</p>
                                                                            <p><span className="font-semibold">Semester:</span> {request.semester}</p>
                                                                        </div>
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Teacher Details:</h4>
                                                                            <p><span className="font-semibold">Name:</span> {request.teacher_name}</p>
                                                                            <p><span className="font-semibold">Email:</span> {request.teacher_email}</p>
                                                                            <p><span className="font-semibold">Course:</span> {request.course_code}</p>
                                                                        </div>
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
                                                                            <p><span className="font-semibold">Request Title:</span> {request.request_title}</p>
                                                                            <p><span className="font-semibold">Request Reason:</span> {request.request_reason}</p>
                                                                            <p><span className="font-semibold">Status:</span> {getStatusBadge(request.status)}</p>
                                                                            <p><span className="font-semibold">Submitted Date:</span> {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}</p>
                                                                            {request.received_date && (
                                                                                <p><span className="font-semibold">Received Date:</span> {format(new Date(request.received_date), 'MMMM d, yyyy, h:mm a')}</p>
                                                                            )}
                                                                            <p className="mt-2"><span className="font-semibold">Details:</span></p>
                                                                            <p className="bg-teal-100 shadow p-2 rounded">{request.request_details}</p>
                                                                        </div>
                                                                    </div>

                                                                    {/* Mentor Response */}
                                                                    {request?.teacher_response &&
                                                                        <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
                                                                            <div className="flex items-center justify-between mb-3">
                                                                                <h4 className="font-bold text-teal-800">Mentor's Response:</h4>
                                                                                <div className="flex items-center gap-2">
                                                                                    {(request?.status === "accepted" || request?.status === "rejected") && (
                                                                                        <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
                                                                                            New
                                                                                        </span>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                            <div className="flex items-start space-x-2">
                                                                                <div className="flex-shrink-0">
                                                                                    <FiMessageSquare className="h-5 w-5 text-teal-600" />
                                                                                </div>
                                                                                <div className="flex-1 min-w-0">
                                                                                    <p className="whitespace-pre-wrap font-medium">
                                                                                        {request?.teacher_response}
                                                                                    </p>
                                                                                    <p className="text-xs mt-2">
                                                                                        Responded on: {format(new Date(request.response_date), 'MMMM d, yyyy - h:mm a')}
                                                                                    </p>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    }
                                                                </div>
                                                            </motion.div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default RTCourseTeacherTable;
