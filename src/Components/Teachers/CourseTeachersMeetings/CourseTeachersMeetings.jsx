import { Helmet } from "react-helmet-async";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState, useEffect } from "react";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { FaSearch, FaDownload, FaTimes } from "react-icons/fa";
import { showAlert } from "../../../Utilities/alertConfig";

const CourseTeachersMeetings = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);
    const [isSmallScreen, setIsSmallScreen] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(new Set());
    const [animatingRows, setAnimatingRows] = useState(new Set());

    // Check screen size
    useEffect(() => {
        const checkScreenSize = () => {
            setIsSmallScreen(window.innerWidth < 768);
        };

        checkScreenSize();
        window.addEventListener('resize', checkScreenSize);

        return () => window.removeEventListener('resize', checkScreenSize);
    }, []);

    // Fetch course teacher meetings for the current user (teacher)
    const { data: meetings = [], isLoading: meetingsLoading, isError } = useQuery({
        queryKey: ['courseTeacherMeetings', user?.user_id],
        queryFn: async () => {
            const response = await axiosSecure.get(`/course-teacher-meetings/teacher/${user?.user_id}`);
            return response.data;
        },
        enabled: !!user?.user_id,
        refetchOnWindowFocus: true,
    });

    // Update meeting status
    const updateMeetingStatus = async (meetingId, newStatus) => {
        // Add to updating set to prevent multiple updates
        setUpdatingStatus(prev => new Set(prev).add(meetingId));

        try {
            const result = await axiosSecure.patch(`/course-teacher-meetings/${meetingId}/status`, {
                status: newStatus
            });

            if (result.data) {
                // Invalidate and refetch queries
                queryClient.invalidateQueries(['courseTeacherMeetings', user?.user_id]);
            }
        } catch (error) {
            console.error("Error updating meeting status:", error);

            // Use for patch operation errors
            showAlert.error(
                "Update Failed",
                error.response?.data?.message || "Failed to update meeting status. Please try again."
            );
        } finally {
            // Remove from updating set
            setUpdatingStatus(prev => {
                const newSet = new Set(prev);
                newSet.delete(meetingId);
                return newSet;
            });
        }
    };

    // Handle row expansion with status update during animation
    const toggleRowExpansion = async (meetingId, e) => {
        const meeting = meetings.find(m => m.id === meetingId);

        if (expandedRow === meetingId) {
            // Collapse row
            setExpandedRow(null);
            setAnimatingRows(prev => {
                const newSet = new Set(prev);
                newSet.delete(meetingId);
                return newSet;
            });
        } else {
            // Expand row first
            setExpandedRow(meetingId);
            setAnimatingRows(prev => new Set(prev).add(meetingId));

            // Auto-update status to "accepted" if it's "pending" after a short delay
            // This happens during the expansion animation
            if (meeting && meeting.status === 'pending') {
                setTimeout(async () => {
                    await updateMeetingStatus(meetingId, 'accepted');
                    // Remove from animating set after update completes
                    setAnimatingRows(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(meetingId);
                        return newSet;
                    });
                }, 300); // Delay to match animation start
            } else {
                // Remove from animating set immediately if no status update needed
                setTimeout(() => {
                    setAnimatingRows(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(meetingId);
                        return newSet;
                    });
                }, 300);
            }
        }
    };

    // Handle file download
    const handleDownloadFile = async (meetingId, fileName) => {
        try {
            const response = await axiosSecure.get(
                `/course-teacher-meetings/${meetingId}/file`,
                {
                    responseType: 'blob'
                }
            );

            const blob = new Blob([response.data], {
                type: response.headers['content-type']
            });

            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName || 'meeting_attachment';
            document.body.appendChild(a);
            a.click();

            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Error downloading file:', error);
            // Use for download errors
            showAlert.error(
                "Download Failed",
                error.response?.data?.message || "Failed to download the file. Please try again."
            );
        }
    };

    // Format file size
    const formatFileSize = (bytes) => {
        if (!bytes || bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        const size = (bytes / Math.pow(k, i)).toFixed(1);
        return `${size} ${sizes[i]}`;
    };

    // Enhanced search function
    const filterMeetings = (meetings, searchTerm) => {
        if (!searchTerm.trim()) return meetings;

        const searchLower = searchTerm.toLowerCase();

        return meetings.filter(meeting => {
            // Search in course code
            if (meeting.course_code?.toLowerCase().includes(searchLower)) return true;

            // Search in course title
            if (meeting.course_title?.toLowerCase().includes(searchLower)) return true;

            // Search in student ID
            if (meeting.student_id?.toLowerCase().includes(searchLower)) return true;

            // Search in student name
            if (meeting.student_name?.toLowerCase().includes(searchLower)) return true;

            // Search in semester
            if (meeting.student_semester?.toLowerCase().includes(searchLower)) return true;

            return false;
        });
    };

    const filteredMeetings = filterMeetings(meetings, searchTerm);

    // Get status badge configuration
    const getStatusBadgeConfig = (status) => {
        const statusConfig = {
            pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-300', text: 'Pending' },
            accepted: { color: 'bg-green-100 text-green-800 border-green-300', text: 'Accepted' },
            rejected: { color: 'bg-red-100 text-red-800 border-red-300', text: 'Rejected' },
            completed: { color: 'bg-blue-100 text-blue-800 border-blue-300', text: 'Completed' }
        };
        return statusConfig[status] || statusConfig.pending;
    };

    // Get status badge component
    const getStatusBadge = (status) => {
        const config = getStatusBadgeConfig(status);
        return (
            <span className={`px-2 py-1 rounded-full text-xs font-bold border border-green-300 ${config.color}`}>
                {config.text}
            </span>
        );
    };

    return (
        <div className="pt-16 pb-8 min-h-screen">
            <Helmet>
                <title>Course Teachers Meetings | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Mentor Meetings with Me
            </h2>

            <div className="px-3 lg:px-4">
                <div className="bg-white rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30 p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                            <h3 className="text-xl font-bold text-teal-800">
                                Meeting Requests
                            </h3>
                        </div>

                        {/* Enhanced Search Box */}
                        <div className="w-full md:max-w-md lg:max-w-lg">
                            <div className="relative w-full">
                                <div className="absolute left-3 top-3 flex items-center cursor-pointer">
                                    <FaSearch className="text-gray-500" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search by course code, title, id, name or semester..."
                                    className="w-full pl-10 pr-3 py-2 border border-gray-500 rounded-lg bg-gray-50 placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                                {searchTerm && (
                                    <button
                                        onClick={() => setSearchTerm("")}
                                        className="absolute right-3 top-3 text-gray-500 hover:text-gray-700"
                                    >
                                        <FaTimes />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {meetingsLoading ? (
                        <div className="flex justify-center items-center h-96">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                        </div>
                    ) : isError ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium">Failed to load meetings</h4>
                            <p className="mt-1">Please try again later</p>
                        </div>
                    ) : filteredMeetings.length === 0 ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-teal-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium">
                                {searchTerm
                                    ? "No meetings match your search"
                                    : "No meeting requests yet"}
                            </h4>
                            <p className="mt-1">
                                {searchTerm
                                    ? "Try adjusting your search criteria"
                                    : "Students will appear here when they request meetings with you"}
                            </p>
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm("")}
                                    className="mt-4 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br focus:ring-1 focus:outline-none focus:ring-teal-300 dark:focus:ring-teal-800 font-medium rounded-lg text-sm px-4 py-2 text-center"
                                >
                                    Clear Search
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-y-auto">
                            <div className="max-h-[630px] overflow-y-auto">
                                <table className="min-w-full text-sm border border-gray-200">
                                    <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
                                        <tr>
                                            <th className="px-6 py-3">SL</th>
                                            <th className="px-6 py-3">Student ID</th>
                                            <th className="px-6 py-3">Student Name</th>
                                            <th className="px-6 py-3">Course Code</th>
                                            <th className="px-6 py-3">Course Title</th>
                                            <th className="px-6 py-3">Reason</th>
                                            <th className="px-6 py-3">Status</th>
                                            <th className="px-6 py-3">Attachment</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {filteredMeetings.map((meeting, index) => {
                                            const statusBadgeConfig = getStatusBadgeConfig(meeting.status);
                                            const isUpdating = updatingStatus.has(meeting.id);
                                            const isAnimating = animatingRows.has(meeting.id);

                                            return (
                                                <React.Fragment key={meeting.id}>
                                                    <tr
                                                        className={`cursor-pointer transition-colors duration-200 ${expandedRow === meeting.id
                                                            ? 'bg-teal-50'
                                                            : 'bg-white hover:bg-teal-50'
                                                            }`}
                                                        onClick={(e) => toggleRowExpansion(meeting.id, e)}
                                                    >
                                                        <td className={`px-6 py-3 whitespace-nowrap ${expandedRow === meeting.id ? 'border-l-4 border-teal-600' : ''
                                                            } ${meeting.status === 'pending' ? 'border-l-4 border-red-600' : ''}`}>
                                                            {index + 1}
                                                        </td>
                                                        <td className="px-6 py-3 whitespace-nowrap">
                                                            <div className="text-teal-700 font-semibold">{meeting.student_id}</div>
                                                        </td>
                                                        <td className="px-6 py-3 whitespace-nowrap">
                                                            <div className="font-medium">{meeting.student_name}</div>
                                                        </td>
                                                        <td className="px-6 py-3 whitespace-nowrap">{meeting.course_code || 'N/A'}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap">{meeting.course_title || 'N/A'}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap">{meeting.reason || 'N/A'}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap">
                                                            {getStatusBadge(meeting.status)}
                                                        </td>
                                                        <td className="px-6 py-3">
                                                            {meeting.file_name ? (
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDownloadFile(meeting.id, meeting.file_name);
                                                                    }}
                                                                    className="text-teal-700 hover:text-teal-800 flex items-center gap-1"
                                                                >
                                                                    <FaDownload />
                                                                    <span className="font-semibold">Download</span>
                                                                </button>
                                                            ) : 'N/A'}
                                                        </td>
                                                    </tr>

                                                    {expandedRow === meeting.id && (
                                                        <tr className="bg-teal-50">
                                                            <td
                                                                colSpan={isSmallScreen ? "3" : "8"}
                                                                className="px-3 py-3 border"
                                                            >
                                                                <motion.div
                                                                    initial={{ opacity: 0, height: 0 }}
                                                                    animate={{ opacity: 1, height: 'auto' }}
                                                                    exit={{ opacity: 0, height: 0 }}
                                                                    transition={{ duration: 0.3 }}
                                                                    className="overflow-hidden"
                                                                >
                                                                    <div className="p-4 bg-white rounded-lg shadow-inner border border-indigo-100">
                                                                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                                                            <div className="space-y-2">
                                                                                <h4 className="font-bold text-teal-800">Student Information:</h4>
                                                                                <div>
                                                                                    <span className="font-semibold">ID:</span> {meeting.student_id || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Name:</span> {meeting.student_name || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Email:</span> {meeting.student_email}
                                                                                </div>
                                                                                {meeting.student_phone && (
                                                                                    <div>
                                                                                        <span className="font-semibold">Phone:</span> {meeting.student_phone}
                                                                                    </div>
                                                                                )}
                                                                                <div>
                                                                                    <span className="font-semibold">Semester:</span> {meeting.student_semester}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Department:</span> {meeting.student_department}
                                                                                </div>
                                                                            </div>
                                                                            {/* <div className="space-y-2">
                                                                                <h4 className="font-bold text-teal-800">Teacher & Course Information:</h4>
                                                                                <div>
                                                                                    <span className="font-semibold">Teacher Name:</span> {meeting.teacher_name || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Designation:</span> {meeting.teacher_designation || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Email:</span> {meeting.teacher_email}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Department:</span> {meeting.teacher_department || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Course:</span> {meeting.course_code} - {meeting.course_title}
                                                                                </div>
                                                                            </div> */}
                                                                            <div className="space-y-2">
                                                                                <h4 className="font-bold text-teal-800">Mentor Information:</h4>
                                                                                <div>
                                                                                    <span className="font-semibold">ID:</span> {meeting.mentor_id || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Name:</span> {meeting.mentor_name || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Designation:</span> {meeting.mentor_designation || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Email:</span> {meeting.mentor_email}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Phone:</span> {meeting.mentor_phone}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Department:</span> {meeting.mentor_department || 'N/A'}
                                                                                </div>
                                                                            </div>
                                                                            <div className="space-y-2">
                                                                                <h4 className="font-bold text-teal-800">Meeting Details:</h4>
                                                                                <div>
                                                                                    <span className="font-semibold">Title:</span> {meeting.title}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Reason:</span> {meeting.reason}
                                                                                </div>
                                                                                {meeting.remarks && (
                                                                                    <div>
                                                                                        <span className="font-semibold">Remarks:</span> {meeting.remarks}
                                                                                    </div>
                                                                                )}
                                                                                <div className="flex items-center gap-2">
                                                                                    <span className="font-semibold">Status:</span>
                                                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${statusBadgeConfig.color}`}>
                                                                                        {statusBadgeConfig.text}
                                                                                    </span>
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Course:</span> {meeting.course_code} - {meeting.course_title}
                                                                                </div>
                                                                                {meeting.file_name && (
                                                                                    <div className="flex items-center justify-between">
                                                                                        <div>
                                                                                            <span className="font-semibold">Attachment:</span>
                                                                                            <span className="ml-1 text-sm truncate flex-1">{meeting.file_name}</span>
                                                                                            <span className="ml-1 text-xs">({formatFileSize(meeting.file_size)})</span>
                                                                                        </div>
                                                                                        <button
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                handleDownloadFile(meeting.id, meeting.file_name);
                                                                                            }}
                                                                                            className="px-3 py-2 text-white bg-gradient-to-b from-teal-700 to-teal-950  hover:bg-gradient-to-br rounded-lg text-sm"
                                                                                        >
                                                                                            <FaDownload />
                                                                                        </button>
                                                                                    </div>
                                                                                )}
                                                                                <div>
                                                                                    <span className="font-semibold">Requested on:</span> {format(new Date(meeting.created_at), "MMMM d, yyyy 'at' h:mm a")}
                                                                                </div>
                                                                                {/* {meeting.updated_at && meeting.updated_at !== meeting.created_at && (
                                                                                    <div>
                                                                                        <span className="font-semibold">Last updated:</span> {format(new Date(meeting.updated_at), "MMMM d, yyyy 'at' h:mm a")}
                                                                                    </div>
                                                                                )} */}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </motion.div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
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

export default CourseTeachersMeetings;










// import { Helmet } from "react-helmet-async";
// import { FaSearch, FaDownload } from "react-icons/fa";
// import React, { useState, useEffect } from "react";
// import { useQuery, useQueryClient } from "@tanstack/react-query";
// import { motion } from "framer-motion";
// import { format } from "date-fns";
// import useAuth from "../../../../Hooks/useAuth";
// import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
// import Swal from "sweetalert2";

// const CourseTeacherM = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const [searchTerm, setSearchTerm] = useState("");
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [isSmallScreen, setIsSmallScreen] = useState(false);
//     const [updatingStatus, setUpdatingStatus] = useState(null);

//     // SWAL Alert Configurations
//     const showAlert = {
//         warning: (title, text) => {
//             Swal.fire({
//                 title: title,
//                 text: text,
//                 icon: 'warning',
//                 color: '#78350f',
//                 iconColor: '#d97706',
//                 confirmButtonText: 'Got it!',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-amber-500 to-amber-600
//                         text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
//                         transition-all duration-300 focus:outline-none focus:ring-2
//                         focus:ring-red-600 focus:ring-opacity-50
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-[#d97706]',
//                     htmlContainer: 'text-base',
//                 },
//                 backdrop: `
//                     rgba(251,191,36,0.1)
//                     center top
//                     no-repeat
//                 `,
//                 buttonsStyling: false
//             });
//         },
//         error: (title, text) => {
//             Swal.fire({
//                 title: title,
//                 text: text,
//                 icon: 'error',
//                 color: '#9f1d24',
//                 iconColor: '#dc2626',
//                 confirmButtonText: 'Try again',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-red-500 to-red-600 text-sm md:text-base
//                         text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
//                         transition-all duration-300 focus:outline-none focus:ring-2
//                         focus:ring-red-600 focus:ring-opacity-50
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-[#dc2626]',
//                     htmlContainer: 'text-base',
//                 },
//                 backdrop: `
//                     rgba(226, 55, 68, 0.1)
//                     center top
//                     no-repeat
//                 `,
//                 buttonsStyling: false
//             });
//         },
//         success: (title, text) => {
//             Swal.fire({
//                 title: title,
//                 text: text,
//                 icon: 'success',
//                 color: '#065f46',
//                 iconColor: '#10b981',
//                 confirmButtonText: 'OK',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-green-500 to-green-600 text-sm md:text-base
//                         text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
//                         transition-all duration-300 focus:outline-none focus:ring-2
//                         focus:ring-green-600 focus:ring-opacity-50
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-[#10b981]',
//                     htmlContainer: 'text-base',
//                 },
//                 backdrop: `
//                     rgba(16, 185, 129, 0.1)
//                     center top
//                     no-repeat
//                 `,
//                 buttonsStyling: false
//             });
//         }
//     };

//     // Check screen size on mount and resize
//     useEffect(() => {
//         const checkScreenSize = () => {
//             setIsSmallScreen(window.innerWidth < 768);
//         };

//         checkScreenSize();
//         window.addEventListener('resize', checkScreenSize);
//         return () => window.removeEventListener('resize', checkScreenSize);
//     }, []);

//     // Update status only when expanding row
//     const updateStatus = async (meetingId) => {
//         setUpdatingStatus(meetingId);
//         try {
//             await axiosSecure.patch(`/course-teacher-meetings/${meetingId}/status`, {
//                 status: 'accepted'
//             });

//             // Invalidate and refetch the query to update the UI
//             await queryClient.invalidateQueries(['courseTeacherMeetings', user?.user_id]);

//         } catch (error) {
//             console.error('Error updating status:', error);
//             showAlert.error(
//                 'Update Failed!',
//                 'Could not update the meeting status. Please try again later.'
//             );
//         } finally {
//             setUpdatingStatus(null);
//         }
//     };

//     // Download file function
//     const downloadFile = async (meeting) => {
//         if (!meeting.file_name) {
//             showAlert.warning('No File', 'There is no file attached to this meeting.');
//             return;
//         }

//         try {
//             // Show loading state
//             Swal.fire({
//                 title: 'Downloading File...',
//                 text: 'Please wait while we prepare your download.',
//                 allowOutsideClick: false,
//                 didOpen: () => {
//                     Swal.showLoading();
//                 }
//             });

//             // Fetch the file from server
//             const response = await axiosSecure.get(`/course-teacher-meetings/${meeting.id}/download`, {
//                 responseType: 'blob'
//             });

//             // Create blob and download link
//             const blob = new Blob([response.data]);
//             const url = window.URL.createObjectURL(blob);
//             const link = document.createElement('a');
//             link.href = url;

//             // Set the filename for download
//             const fileName = meeting.file_name || `meeting-file-${meeting.id}`;
//             link.setAttribute('download', fileName);

//             document.body.appendChild(link);
//             link.click();
//             link.remove();
//             window.URL.revokeObjectURL(url);

//             Swal.close();
//             showAlert.success('Download Started!', 'Your file download has started successfully.');

//         } catch (error) {
//             console.error('Error downloading file:', error);
//             Swal.close();
//             showAlert.error(
//                 'Download Failed!',
//                 'Could not download the file. Please try again later.'
//             );
//         }
//     };

//     // Fetch course teacher meetings data for the student
//     const { data: meetings = [], isLoading, isError } = useQuery({
//         queryKey: ['courseTeacherMeetings', user?.user_id],
//         queryFn: async () => {
//             try {
//                 const response = await axiosSecure.get(`/course-teacher-meetings/student/${user?.user_id}`);
//                 return response.data;
//             } catch (error) {
//                 console.error('Error fetching course teacher meetings:', error);
//                 showAlert.error(
//                     'Load Failed!',
//                     'Could not load your course teacher meetings. Please try again later.'
//                 );
//                 throw error;
//             }
//         },
//         refetchOnWindowFocus: false,
//         enabled: !!user?.user_id
//     });

//     // Filter meetings based on search term
//     const filteredMeetings = meetings.filter(meeting => {
//         return searchTerm === "" ||
//             meeting.student_semester?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.teacher_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.course_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.status?.toLowerCase().includes(searchTerm.toLowerCase());
//     });

//     const toggleRowExpansion = async (id) => {
//         if (expandedRow === id) {
//             // Collapse the row
//             setExpandedRow(null);
//         } else {
//             // Expand the row first
//             setExpandedRow(id);

//             // Then update status if still pending (only update when expanding, not before)
//             const meeting = meetings.find(m => m.id === id);
//             if (meeting && meeting.status === 'pending' && updatingStatus !== id) {
//                 await updateStatus(id);
//             }
//         }
//     };

//     // Get status badge color and text
//     const getStatusBadge = (status) => {
//         switch (status) {
//             case 'accepted':
//                 return { color: 'bg-green-100 text-green-800 font-semibold', text: 'Accepted' };
//             case 'pending':
//                 return { color: 'bg-orange-100 text-orange-800 font-semibold', text: 'Pending' };
//             case 'completed':
//                 return { color: 'bg-blue-100 text-blue-800 font-semibold', text: 'Completed' };
//             case 'rejected':
//                 return { color: 'bg-red-100 text-red-800 font-semibold', text: 'Rejected' };
//             default:
//                 return { color: 'bg-gray-100 text-gray-800', text: status || 'Pending' };
//         }
//     };

//     // Format file size to human readable format
//     const formatFileSize = (bytes) => {
//         if (!bytes) return 'N/A';
//         if (bytes === 0) return '0 Bytes';
//         const k = 1024;
//         const sizes = ['Bytes', 'KB', 'MB', 'GB'];
//         const i = Math.floor(Math.log(bytes) / Math.log(k));
//         return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
//     };

//     return (
//         <div className='pt-20 pb-8 min-h-screen'>
//             <Helmet>
//                 <title>Course Teacher Meetings | Smart Mentoring System</title>
//             </Helmet>

//             <div className="px-3">
//                 {/* Table Section */}
//                 <div className="bg-white rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30 p-4">
//                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                         <div className="flex items-center gap-3">
//                             <div className="h-7 w-1 bg-indigo-700 rounded-full"></div>
//                             <h3 className="text-xl font-bold text-indigo-800">
//                                 Course Teacher Meetings
//                             </h3>
//                         </div>

//                         {/* Search Box */}
//                         <div className="w-full md:w-5/12 lg:w-3/12">
//                             <div className="relative w-full">
//                                 <div className="absolute left-3 top-3 flex items-center cursor-pointer">
//                                     <FaSearch className="text-gray-500" />
//                                 </div>
//                                 <input
//                                     type="text"
//                                     placeholder="Search by course, teacher, or reason..."
//                                     className="w-full pl-10 pr-3 py-2 border border-gray-500 rounded-lg bg-gray-50 placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:border-indigo-600"
//                                     value={searchTerm}
//                                     onChange={(e) => setSearchTerm(e.target.value)}
//                                 />
//                             </div>
//                         </div>
//                     </div>

//                     {isLoading ? (
//                         <div className="flex justify-center items-center h-96">
//                             <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-700"></div>
//                         </div>
//                     ) : isError ? (
//                         <div className="text-center py-12">
//                             <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
//                             </svg>
//                             <h4 className="mt-2 text-lg font-medium">Failed to load meetings</h4>
//                             <p className="mt-1">Please try again later</p>
//                         </div>
//                     ) : filteredMeetings.length === 0 ? (
//                         <div className="text-center py-12">
//                             <svg className="mx-auto h-12 w-12 text-indigo-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
//                             </svg>
//                             <h4 className="mt-2 text-lg font-medium">
//                                 {searchTerm
//                                     ? "No meetings match your search"
//                                     : "No course teacher meetings"}
//                             </h4>
//                             <p className="mt-1">
//                                 {searchTerm
//                                     ? "Try adjusting your search"
//                                     : "You don't have any course teacher meetings scheduled"}
//                             </p>
//                             {searchTerm && (
//                                 <button
//                                     onClick={() => setSearchTerm("")}
//                                     className="mt-4 text-white bg-gradient-to-b from-indigo-700 to-indigo-950 hover:bg-gradient-to-br focus:ring-1 focus:outline-none focus:ring-indigo-300 dark:focus:ring-indigo-800 font-medium rounded-lg text-sm px-4 py-2 text-center"
//                                 >
//                                     Clear Search
//                                 </button>
//                             )}
//                         </div>
//                     ) : (
//                         <div className="overflow-y-auto">
//                             <div className="max-h-[700px] overflow-y-auto">
//                                 <table className="min-w-full text-sm border border-gray-200">
//                                     <thead className="bg-gradient-to-b from-indigo-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider sticky top-0 z-10">
//                                         <tr>
//                                             <th className="px-6 py-3">SL</th>
//                                             <th className="px-6 py-3">Teacher Name</th>
//                                             <th className="px-6 py-3">Teacher Email</th>
//                                             <th className="px-6 py-3">Course</th>
//                                             <th className="px-6 py-3">Title</th>
//                                             <th className="px-6 py-3">Reason</th>
//                                             <th className="px-6 py-3">Request Date</th>
//                                             <th className="px-6 py-3 text-center">Status</th>
//                                         </tr>
//                                     </thead>
//                                     <tbody className="divide-y divide-gray-200">
//                                         {filteredMeetings.map((meeting, index) => {
//                                             const statusBadge = getStatusBadge(meeting.status);
//                                             const isUpdating = updatingStatus === meeting.id;

//                                             return (
//                                                 <React.Fragment key={meeting.id}>
//                                                     <tr
//                                                         className={`cursor-pointer transition-colors duration-200 ${expandedRow === meeting.id
//                                                             ? 'bg-indigo-50'
//                                                             : 'bg-white hover:bg-indigo-50'
//                                                             } ${meeting.status === 'pending' ? 'border-l-4 border-orange-500' : ''}`}
//                                                         onClick={() => toggleRowExpansion(meeting.id)}
//                                                     >
//                                                         <td className={`px-6 py-3 whitespace-nowrap font-semibold ${expandedRow === meeting.id ? 'border-l-4 border-indigo-700' : ''
//                                                             }`}>
//                                                             {index + 1}
//                                                         </td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">
//                                                             {meeting.teacher_name || 'N/A'}
//                                                             {isUpdating && (
//                                                                 <span className="ml-2 inline-flex items-center">
//                                                                     <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-indigo-700"></div>
//                                                                 </span>
//                                                             )}
//                                                         </td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">{meeting.teacher_email}</td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">
//                                                             {meeting.course_code} - {meeting.course_title}
//                                                         </td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">{meeting.title}</td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">{meeting.reason}</td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">
//                                                             {format(new Date(meeting.created_at), 'MMMM d, yyyy')}
//                                                         </td>
//                                                         <td className="px-6 py-3 text-center">
//                                                             <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${statusBadge.color}`}>
//                                                                 {statusBadge.text}
//                                                                 {isUpdating && (
//                                                                     <div className="ml-1 animate-spin rounded-full h-2 w-2 border-b-2 border-current"></div>
//                                                                 )}
//                                                             </span>
//                                                         </td>
//                                                     </tr>

//                                                     {expandedRow === meeting.id && (
//                                                         <tr className="bg-indigo-50">
//                                                             <td
//                                                                 colSpan={isSmallScreen ? "3" : "8"}
//                                                                 className="px-3 py-3 border"
//                                                             >
//                                                                 <motion.div
//                                                                     initial={{ opacity: 0, height: 0 }}
//                                                                     animate={{ opacity: 1, height: 'auto' }}
//                                                                     exit={{ opacity: 0, height: 0 }}
//                                                                     transition={{ duration: 0.2 }}
//                                                                     className="overflow-hidden"
//                                                                 >
//                                                                     <div className="p-4 bg-white rounded-lg shadow-inner border border-indigo-100">
//                                                                         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
//                                                                             <div className="space-y-2">
//                                                                                 <h4 className="font-bold text-indigo-800">Student Information:</h4>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Name:</span> {meeting.student_name || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">ID:</span> {meeting.student_id || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Semester:</span> {meeting.student_semester}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Department:</span> {meeting.student_department}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Email:</span> {meeting.student_email}
//                                                                                 </div>
//                                                                                 {meeting.student_phone && (
//                                                                                     <div>
//                                                                                         <span className="font-semibold">Phone:</span> {meeting.student_phone}
//                                                                                     </div>
//                                                                                 )}
//                                                                             </div>
//                                                                             <div className="space-y-2">
//                                                                                 <h4 className="font-bold text-indigo-800">Teacher & Course Information:</h4>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Teacher Name:</span> {meeting.teacher_name || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Designation:</span> {meeting.teacher_designation || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Department:</span> {meeting.teacher_department || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Email:</span> {meeting.teacher_email}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Course:</span> {meeting.course_code} - {meeting.course_title}
//                                                                                 </div>
//                                                                             </div>
//                                                                             <div className="space-y-2">
//                                                                                 <h4 className="font-bold text-indigo-800">Meeting Details:</h4>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Title:</span> {meeting.title}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Reason:</span> {meeting.reason}
//                                                                                 </div>
//                                                                                 {meeting.remarks && (
//                                                                                     <div>
//                                                                                         <span className="font-semibold">Remarks:</span> {meeting.remarks}
//                                                                                     </div>
//                                                                                 )}
//                                                                                 <div className="flex items-center justify-between">
//                                                                                     <span className="font-semibold">Status:</span>
//                                                                                     <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${statusBadge.color}`}>
//                                                                                         {statusBadge.text}
//                                                                                         {isUpdating && (
//                                                                                             <div className="ml-1 animate-spin rounded-full h-2 w-2 border-b-2 border-current"></div>
//                                                                                         )}
//                                                                                     </span>
//                                                                                 </div>
//                                                                                 {meeting.file_name && (
//                                                                                     <div className="flex items-center justify-between">
//                                                                                         <div>
//                                                                                             <span className="font-semibold">Attachment:</span>
//                                                                                             <span className="ml-1 text-sm">{meeting.file_name}</span>
//                                                                                             <span className="ml-1 text-xs text-gray-500">({formatFileSize(meeting.file_size)})</span>
//                                                                                         </div>
//                                                                                         <button
//                                                                                             onClick={(e) => {
//                                                                                                 e.stopPropagation();
//                                                                                                 downloadFile(meeting);
//                                                                                             }}
//                                                                                             className="flex items-center gap-1 px-3 py-1 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 text-sm"
//                                                                                         >
//                                                                                             <FaDownload className="text-xs" />
//                                                                                             Download
//                                                                                         </button>
//                                                                                     </div>
//                                                                                 )}
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Requested on:</span> {format(new Date(meeting.created_at), "MMMM d, yyyy 'at' h:mm a")}
//                                                                                 </div>
//                                                                                 {meeting.updated_at && meeting.updated_at !== meeting.created_at && (
//                                                                                     <div>
//                                                                                         <span className="font-semibold">Last updated:</span> {format(new Date(meeting.updated_at), "MMMM d, yyyy 'at' h:mm a")}
//                                                                                     </div>
//                                                                                 )}
//                                                                             </div>
//                                                                         </div>
//                                                                     </div>
//                                                                 </motion.div>
//                                                             </td>
//                                                         </tr>
//                                                     )}
//                                                 </React.Fragment>
//                                             );
//                                         })}
//                                     </tbody>
//                                 </table>
//                             </div>
//                         </div>
//                     )}
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default CourseTeacherM;