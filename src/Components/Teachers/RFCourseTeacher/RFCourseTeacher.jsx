import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { FaSearch, FaTimes, FaPlus, FaTimesCircle } from "react-icons/fa";
import { FiUser, FiBook, FiMessageSquare, FiAlertTriangle, FiSend } from "react-icons/fi";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { format } from "date-fns";
import { Helmet } from "react-helmet-async";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { X } from "react-feather";
import { UserPen } from "lucide-react";

// Custom SweetAlert2 configuration
const showAlert = {
    loading: () => {
        return Swal.fire({
            title: '<span class="text-xl md:text-2xl font-bold text-[#0d9488]">Processing<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
            html: 'Please wait while we submit your response.',
            icon: 'info',
            iconColor: '#0d9488',
            allowOutsideClick: false,
            showConfirmButton: false,
            backdrop: `
                rgba(16,185,129,0.1)
                center top
                no-repeat
            `,
            customClass: {
                popup: 'rounded-xl shadow-xl border border-white/30',
                icon: 'scale-90 md:scale-100',
                htmlContainer: 'text-base',
            },
        });
    },
    success: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: "success",
            iconColor: '#0d9488',
            showConfirmButton: false,
            timer: 2000,
            backdrop: `
                rgba(16,185,129,0.1)
                center top
                no-repeat
            `,
            customClass: {
                popup: 'rounded-xl shadow-xl border border-white/30',
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
                htmlContainer: 'text-base',
            }
        });
    },
    warning: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: 'warning',
            color: '#78350f',
            iconColor: '#d97706',
            confirmButtonText: 'Got it!',
            width: '32rem',
            padding: '2rem',
            customClass: {
                confirmButton: `
                    bg-gradient-to-r from-amber-500 to-amber-600
                    text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
                    transition-all duration-300 focus:outline-none focus:ring-2
                    focus:ring-red-600 focus:ring-opacity-50
                `,
                popup: 'rounded-2xl shadow-xl border border-white/30',
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#d97706]',
                htmlContainer: 'text-base',
            },
            backdrop: `
                rgba(251,191,36,0.1)
                center top
                no-repeat
            `,
            buttonsStyling: false
        });
    },
    error: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: 'error',
            color: '#9f1d24',
            iconColor: '#dc2626',
            confirmButtonText: 'Try again',
            width: '32rem',
            padding: '2rem',
            customClass: {
                confirmButton: `
                    bg-gradient-to-r from-red-500 to-red-600 text-sm md:text-base
                    text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
                    transition-all duration-300 focus:outline-none focus:ring-2
                    focus:ring-red-600 focus:ring-opacity-50
                `,
                popup: 'rounded-2xl shadow-xl border border-white/30',
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#dc2626]',
                htmlContainer: 'text-base',
            },
            backdrop: `
                rgba(226, 55, 68, 0.1)
                center top
                no-repeat
            `,
            buttonsStyling: false
        });
    }
};

const RFCourseTeacher = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);
    const [showResponseForm, setShowResponseForm] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [teacherResponse, setTeacherResponse] = useState("");
    const [submitting, setSubmitting] = useState(false);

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

    // Mutation for submitting teacher response
    const submitResponseMutation = useMutation({
        mutationFn: async (responseData) => {
            const response = await axiosSecure.patch(`/requests-from-course-teacher/${responseData.requestId}/response`, {
                teacher_response: responseData.teacherResponse,
                status: responseData.status
            });
            return response.data;
        },
        onSuccess: () => {
            // Invalidate and refetch requests data
            queryClient.invalidateQueries(['courseTeacherRequests', user?.user_id]);
            showAlert.success("Success!", "Response submitted successfully!");
            handleCancelResponse();
        },
        onError: (error) => {
            console.error("Error submitting response:", error);
            showAlert.error("Error", "Failed to submit response. Please try again.");
        },
        onSettled: () => {
            setSubmitting(false);
        }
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

    // Open response form
    const handleOpenResponseForm = (request) => {
        setSelectedRequest(request);
        setTeacherResponse(request.teacher_response || "");
        setShowResponseForm(true);
    };

    // Close response form
    const handleCancelResponse = () => {
        setShowResponseForm(false);
        setSelectedRequest(null);
        setTeacherResponse("");
        setSubmitting(false);
    };

    // Submit teacher response
    const handleSubmitResponse = async (e, status) => {
        e.preventDefault();

        if (!teacherResponse.trim()) {
            showAlert.warning("Response Required", "Please provide a response before submitting.");
            return;
        }

        try {
            setSubmitting(true);
            showAlert.loading();

            const responseData = {
                requestId: selectedRequest.id,
                teacherResponse: teacherResponse,
                status: status
            };

            submitResponseMutation.mutate(responseData);

        } catch (err) {
            console.error("Error submitting response:", err);
            showAlert.error("Error", "Failed to submit response. Please try again.");
            setSubmitting(false);
        }
    };

    // Get status badge color
    const getStatusBadge = (status) => {
        const statusConfig = {
            pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Pending' },
            accepted: { color: 'bg-green-100 text-green-800 border-green-200', label: 'Accepted' },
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
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-semibold">Total Requests</p>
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
                                <p className="font-semibold">Pending</p>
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
                                <p className="font-semibold">Accepted</p>
                                <p className="text-2xl font-bold text-green-600">
                                    {requests.filter(req => req.status === 'accepted').length}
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
                                <p className="font-semibold">Completed</p>
                                <p className="text-2xl font-bold text-blue-600">
                                    {requests.filter(req => req.status === 'completed').length}
                                </p>
                            </div>
                            <div className="bg-blue-100 p-3 rounded-full">
                                <FiMessageSquare className="h-6 w-6 text-blue-600" />
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-semibold">Rejected</p>
                                <p className="text-2xl font-bold text-red-600">
                                    {requests.filter(req => req.status === 'rejected').length}
                                </p>
                            </div>
                            <div className="bg-red-100 p-3 rounded-full">
                                <FiMessageSquare className="h-6 w-6 text-red-600" />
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
                                            <th className="px-6 py-3 text-center">Action</th>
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
                                                onClick={() => toggleRowExpansion(request.id)}
                                            >
                                                <td className="px-6 py-2.5 whitespace-nowrap">
                                                    {index + 1}
                                                </td>
                                                <td className="px-6 py-2.5 text-teal-800 font-semibold whitespace-nowrap">
                                                    {request.student_id}
                                                </td>
                                                <td className="px-6 py-2.5 whitespace-nowrap">
                                                    <span className="w-40 line-clamp-1">{request.teacher_name}</span>
                                                </td>
                                                <td className="px-6 py-2.5 whitespace-nowrap">
                                                    <span className="w-40 line-clamp-1">{request.course_code}</span>
                                                </td>
                                                <td className="px-6 py-2.5">
                                                    <span className="w-40 line-clamp-1">{request.request_title}</span>
                                                </td>
                                                <td className="px-6 py-2.5 whitespace-nowrap">
                                                    {getStatusBadge(request.status)}
                                                </td>
                                                <td className="px-6 py-2.5 whitespace-nowrap">
                                                    {format(new Date(request.created_at), 'MMM d, yyyy')}
                                                </td>
                                                <td className="px-6 py-2.5 whitespace-nowrap text-center">
                                                    {request.status === 'pending' && (
                                                        <motion.button
                                                            whileTap={{ scale: 0.95 }}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleOpenResponseForm(request);
                                                            }}
                                                            className="px-3 py-1.5 bg-gradient-to-r from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-br text-white rounded-lg transition-colors"
                                                        >
                                                            <UserPen size={20} />
                                                        </motion.button>
                                                    )}
                                                    {request.status !== 'pending' && (
                                                        <span className="font-medium italic">
                                                            Responded
                                                        </span>
                                                    )}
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

                                        {/* Teacher Response */}
                                        {request.teacher_response && (
                                            <div className="mt-4 text-sm">
                                                <h5 className="font-semibold text-teal-800 mb-2">Your Response:</h5>
                                                <div className="bg-white p-4 rounded-lg border border-teal-100 shadow-sm">
                                                    <p className="leading-relaxed">{request.teacher_response}</p>
                                                    {request.responded_at && (
                                                        <p className="text-xs text-gray-500 mt-2">
                                                            Responded on: {format(new Date(request.responded_at), 'MMMM d, yyyy, h:mm a')}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                        </motion.div>
                    )}
                </div>

                {/* Teacher Response Form */}
                <AnimatePresence>
                    {showResponseForm && selectedRequest && (
                        <motion.div
                            initial={{ opacity: 0, }}
                            animate={{ opacity: 1, }}
                            exit={{ opacity: 0, }}
                            // transition={{ duration: 0.3 }}
                            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 z-50"
                        >
                            <motion.div
                                initial={{ scale: 0.9 }}
                                animate={{ scale: 1 }}
                                // exit={{ scale: 0.9 }}
                                className="bg-white rounded-xl shadow-2xl p-5 w-full max-w-2xl max-h-[90vh] md:max-h-[100vh] overflow-y-auto"
                            >
                                {/* Form Header */}
                                <div className="flex items-center justify-between pb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-teal-100 p-2 rounded-lg">
                                            <FiMessageSquare className="h-5 w-5 text-teal-600" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-bold text-teal-800">Submit Response</h3>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleCancelResponse}
                                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                {/* Request Information */}
                                <div className="mb-5 p-3 bg-teal-50 rounded-lg border border-teal-200">
                                    <h4 className="font-semibold text-teal-800 mb-2">Request Information</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                        <div>
                                            <span className="font-medium">Student:</span> {selectedRequest.student_name} ({selectedRequest.student_id})
                                        </div>
                                        <div>
                                            <span className="font-medium">Course:</span> {selectedRequest.course_code} - {selectedRequest.course_title}
                                        </div>
                                        <div>
                                            <span className="font-medium">Request Title:</span> {selectedRequest.request_title}
                                        </div>
                                        <div>
                                            <span className="font-medium">Request Reason:</span> {selectedRequest.request_reason}
                                        </div>
                                    </div>
                                </div>

                                {/* Teacher Information (Auto-filled) */}
                                <div className="mb-5 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                    <h4 className="font-semibold text-blue-800 mb-2">Your Information</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                        <div>
                                            <span className="font-medium">Teacher ID:</span> {user?.user_id}
                                        </div>
                                        <div>
                                            <span className="font-medium">Name:</span> {user?.first_name} {user?.last_name}
                                        </div>
                                        <div>
                                            <span className="font-medium">Email:</span> {user?.email}
                                        </div>
                                        <div>
                                            <span className="font-medium">Designation:</span> {user?.designation}
                                        </div>
                                        <div className="md:col-span-2">
                                            <span className="font-medium">Department:</span> {user?.department}
                                        </div>
                                    </div>
                                </div>

                                {/* Response Form */}
                                <form className="space-y-4">
                                    <div>
                                        <label className="block font-medium mb-2">
                                            Your Response <span className="text-red-500">*</span>
                                        </label>
                                        <textarea
                                            value={teacherResponse}
                                            onChange={(e) => setTeacherResponse(e.target.value)}
                                            rows="6"
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-700 focus:border-teal-700 resize-none"
                                            placeholder="Enter your detailed response to the request..."
                                            required
                                        />
                                        <p className="text-xs">
                                            Please provide a clear and helpful response to the student's request.
                                        </p>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex flex-col sm:flex-row justify-between gap-3">
                                        <button
                                            type="button"
                                            onClick={handleCancelResponse}
                                            className="px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded-lg hover:bg-gray-300 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <FaTimesCircle className="h-4 w-4" />
                                            Cancel
                                        </button>
                                        <div className="flex gap-3">
                                            <button
                                                type="button"
                                                onClick={(e) => handleSubmitResponse(e, 'accepted')}
                                                disabled={submitting || !teacherResponse.trim()}
                                                className="flex-1 md:flex-none px-4 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                            >
                                                {submitting ? (
                                                    <>
                                                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                        Processing...
                                                    </>
                                                ) : (
                                                    <>
                                                        <FiSend className="h-4 w-4" />
                                                        Approve & Send
                                                    </>
                                                )}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={(e) => handleSubmitResponse(e, 'rejected')}
                                                disabled={submitting || !teacherResponse.trim()}
                                                className="flex-1 md:flex-none px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                            >
                                                {submitting ? (
                                                    <>
                                                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                        Processing...
                                                    </>
                                                ) : (
                                                    <>
                                                        <FiSend className="h-4 w-4" />
                                                        Reject & Send
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default RFCourseTeacher;
