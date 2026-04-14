import { Helmet } from "react-helmet-async";
import { FaSearch, FaTimes, FaPaperclip, FaDownload } from "react-icons/fa";
import React, { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Download, Search } from "lucide-react";
import useAuth from "../../../../Hooks/useAuth";
import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
import Swal from "sweetalert2";
import SearchBar from "../../../../Shared/SearchBar/SearchBar";

const WithMentor = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState("");
    // const [searchFocused, setSearchFocused] = useState(false);
    const [previewFile, setPreviewFile] = useState(null);
    const [expandedRow, setExpandedRow] = useState(null);
    const [isSmallScreen, setIsSmallScreen] = useState(false);

    // SWAL Alert Configurations
    const showAlert = {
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

    // Check screen size on mount and resize
    useEffect(() => {
        const checkScreenSize = () => {
            setIsSmallScreen(window.innerWidth < 768);
        };

        checkScreenSize();
        window.addEventListener('resize', checkScreenSize);
        return () => window.removeEventListener('resize', checkScreenSize);
    }, []);

    // Format file size
    const formatFileSize = (bytes) => {
        if (!bytes || bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        const size = (bytes / Math.pow(k, i)).toFixed(1);
        return `${size} ${sizes[i]}`;
    };

    // Handle file download
    const handleDownloadFile = async (meetingId, fileName) => {
        try {
            const response = await axiosSecure.get(
                `/student-meetings/${meetingId}/file`,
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
            showAlert.error(
                'Download Failed!',
                'Could not download the file. Please try again later.'
            );
        }
    };

    // Update status when row is expanded
    const updateStatus = async (meetingId) => {
        try {
            await axiosSecure.patch(`/student-meetings/${meetingId}/status`, {
                status: 'read'
            });

            // Invalidate and refetch the query to update the UI
            queryClient.invalidateQueries(['mentorMeetings', user?.user_id]);
        } catch (error) {
            console.error('Error updating status:', error);
            showAlert.error(
                'Update Failed!',
                'Could not update the meeting status. Please try again later.'
            );
        }
    };

    // Fetch meetings data for the mentor using the same API
    const { data: meetings = [], isLoading, isError } = useQuery({
        queryKey: ['mentorMeetings', user?.user_id],
        queryFn: async () => {
            try {
                const response = await axiosSecure.get(`/student-meetings/${user?.user_id}`);
                return response.data;
            } catch (error) {
                console.error('Error fetching meetings:', error);
                showAlert.error(
                    'Load Failed!',
                    'Could not load your meetings. Please try again later.'
                );
                throw error;
            }
        },
        refetchOnWindowFocus: false,
        enabled: !!user?.user_id
    });

    // Filter meetings based on search term
    const filteredMeetings = meetings.filter(meeting => {
        return searchTerm === "" ||
            meeting.semester?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.student_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.status?.toLowerCase().includes(searchTerm.toLowerCase());
    });

    const toggleRowExpansion = async (id) => {
        if (expandedRow === id) {
            // Collapse the row
            setExpandedRow(null);
        } else {
            // Expand the row and update status if still pending
            const meeting = meetings.find(m => m.id === id);
            if (meeting && meeting.status === 'pending') {
                await updateStatus(id);
            }
            setExpandedRow(id);
        }
    };

    // Get status badge color and text
    const getStatusBadge = (status) => {
        switch (status) {
            case 'read':
                return { color: 'bg-green-100 text-green-800 font-semibold', text: 'Accepted' };
            case 'pending':
                return { color: 'bg-orange-100 text-orange-800 font-semibold', text: 'Pending' };
            case 'completed':
                return { color: 'bg-blue-100 text-blue-800', text: 'Completed' };
            case 'cancelled':
                return { color: 'bg-red-100 text-red-800', text: 'Cancelled' };
            default:
                return { color: 'bg-gray-100 text-gray-800', text: status || 'Pending' };
        }
    };

    return (
        <div className='pt-20 pb-8 min-h-screen'>
            <Helmet>
                <title>Meetings With Mentor | Smart Mentoring System</title>
            </Helmet>

            <div className="px-3">
                {/* Table Section */}
                <div className="bg-white rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                            <h3 className="text-xl font-bold text-teal-800">
                                List of Meetings with Mentor
                            </h3>
                        </div>

                        {/* Search Box */}
                        <SearchBar
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search by semester, reason or student"
                            width="w-full md:w-64"
                            focusWidth="w-full md:w-[21rem]"
                        />

                        {/* <div className={`relative transition-all duration-300 ${searchFocused ? 'w-full md:w-[21.5rem]' : 'w-full md:w-64'}`}>
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                            <input
                                type="text"
                                placeholder="Search by semester, reason or student"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onFocus={() => setSearchFocused(true)}
                                onBlur={() => setSearchFocused(false)}
                                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-500 rounded-xl placeholder:text-gray-600 focus:outline-none focus:border-teal-600"
                            />
                        </div> */}

                        {/* <div className="w-full md:w-5/12 lg:w-3/12">
                            <div className="relative w-full">
                                <div className="absolute left-3 top-3 flex items-center cursor-pointer">
                                    <FaSearch className="text-gray-600" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search by semester, reason, or student..."
                                    className="w-full pl-10 pr-3 py-2 border border-gray-500 rounded-lg bg-gray-50 placeholder:text-gray-700 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div> */}
                    </div>

                    {isLoading ? (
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
                                    : "No meetings scheduled"}
                            </h4>
                            <p className="mt-1">
                                {searchTerm
                                    ? "Try adjusting your search"
                                    : "No meetings have been scheduled with students yet"}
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
                            <div className="max-h-[700px] overflow-y-auto">
                                <table className="min-w-full text-sm border border-gray-200">
                                    <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider sticky top-0 z-10">
                                        <tr>
                                            <th className="px-6 py-3">SL</th>
                                            <th className="px-6 py-3">Mentor ID</th>
                                            <th className="px-6 py-3">Mentor Name</th>
                                            <th className="px-6 py-3">Mentor Email</th>
                                            <th className="px-6 py-3">Title</th>
                                            <th className="px-6 py-3">Reason</th>
                                            <th className="px-6 py-3">Remarks</th>
                                            <th className="px-6 py-3 text-center">Status</th>
                                            <th className="px-6 py-3">Attachment</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {filteredMeetings.map((meeting, index) => {
                                            const statusBadge = getStatusBadge(meeting.status);
                                            return (
                                                <React.Fragment key={meeting.id}>
                                                    <tr
                                                        className={`cursor-pointer transition-colors duration-200 ${expandedRow === meeting.id
                                                            ? 'bg-teal-50'
                                                            : 'bg-white hover:bg-teal-50'
                                                            } ${meeting.status === 'pending' ? 'border-l-4 border-orange-500' : ''}`}
                                                        onClick={() => toggleRowExpansion(meeting.id)}
                                                    >
                                                        <td className={`px-6 py-3 whitespace-nowrap font-semibold ${expandedRow === meeting.id ? 'border-l-4 border-teal-700' : ''
                                                            }`}>{index + 1}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap text-teal-800 font-semibold">{meeting.mentor_id}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap">{meeting.mentor_name || 'N/A'}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap">{meeting.mentor_email}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap">{meeting.title}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap">{meeting.reason}</td>
                                                        <td className="px-6 py-3">
                                                            {meeting.remarks ? (
                                                                <span className="line-clamp-1">{meeting.remarks}</span>
                                                            ) : '-'}
                                                        </td>
                                                        <td className="px-6 py-3 text-center">
                                                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${statusBadge.color}`}>
                                                                {statusBadge.text}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-3">
                                                            {meeting.file_name ? (
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDownloadFile(meeting.id, meeting.file_name);
                                                                    }}
                                                                    className="text-teal-800 flex items-center gap-1 transform transition duration-150 active:scale-95"
                                                                    title={meeting.file_name}
                                                                >
                                                                    <Download className="w-4 h-4" />
                                                                    <span className="font-semibold">Download</span>
                                                                </button>
                                                            ) : 'N/A'}
                                                        </td>
                                                    </tr>

                                                    {expandedRow === meeting.id && (
                                                        <tr className="bg-teal-50">
                                                            <td
                                                                colSpan={isSmallScreen ? "3" : "9"}
                                                                className="px-3 py-3 border"
                                                            >
                                                                <motion.div
                                                                    initial={{ opacity: 0, height: 0 }}
                                                                    animate={{ opacity: 1, height: 'auto' }}
                                                                    exit={{ opacity: 0, height: 0 }}
                                                                    transition={{ duration: 0.2 }}
                                                                    className="overflow-hidden"
                                                                >
                                                                    <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                                                                            <div className="space-y-2">
                                                                                <h4 className="font-bold text-teal-800">Student Information:</h4>
                                                                                <div>
                                                                                    <span className="font-semibold">Name:</span> {meeting.student_name || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">ID:</span> {meeting.student_id || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Semester:</span> {meeting.semester}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Email:</span> {meeting.student_email}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Department:</span> {user.department}
                                                                                </div>
                                                                            </div>
                                                                            <div className="space-y-2">
                                                                                <h4 className="font-bold text-teal-800">Mentor Information:</h4>
                                                                                <div>
                                                                                    <span className="font-semibold">Name:</span> {meeting.mentor_name || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">ID:</span> {meeting.mentor_id || 'N/A'}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Email:</span> {meeting.mentor_email}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Phone:</span> {meeting.mentor_phone}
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
                                                                                <div>
                                                                                    <span className="font-semibold">Status:</span>
                                                                                    <span className={`ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${statusBadge.color}`}>
                                                                                        {statusBadge.text}
                                                                                    </span>
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-semibold">Created at:</span> {format(new Date(meeting.created_at), "MMMM d, yyyy 'at' h:mm a")}
                                                                                </div>
                                                                            </div>
                                                                            <div className="space-y-2">
                                                                                {meeting.file_name && (
                                                                                    <div>
                                                                                        <h5 className="font-semibold text-teal-800 mb-1">Attachment:</h5>
                                                                                        <button
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                handleDownloadFile(meeting.id, meeting.file_name);
                                                                                            }}
                                                                                            className="relative inline-flex items-center gap-1 p-2 rounded-lg bg-black/10 backdrop-blur-md text-sm font-semibold shadow-md hover:bg-teal-500/20 hover:shadow-lg transform transition duration-150 active:scale-95"
                                                                                            title={meeting.file_name}
                                                                                        >
                                                                                            <Download className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
                                                                                            <span>Download</span>
                                                                                        </button>
                                                                                    </div>
                                                                                )}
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

            {/* File Preview Modal */}
            {previewFile && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
                    <div className="bg-white p-4 rounded-lg max-w-xl max-h-[90vh] overflow-auto">
                        <div className="flex justify-end items-center gap-5 mb-2">
                            <button
                                onClick={() => setPreviewFile(null)}
                                className="text-gray-500 hover:text-gray-700"
                            >
                                <FaTimes className="w-5 h-5" />
                            </button>
                        </div>
                        {previewFile.type.startsWith('image/') ? (
                            <img
                                src={URL.createObjectURL(previewFile)}
                                alt="Preview"
                                className="max-w-full max-h-[70vh]"
                            />
                        ) : (
                            <div className="p-4 text-center">
                                <FaPaperclip className="mx-auto text-4xl text-gray-400 mb-5" />
                                <p className="text- font-bold px-3 mt-2">
                                    {previewFile.name} ({formatFileSize(previewFile.size)})
                                </p>
                                <button
                                    onClick={() => {
                                        const url = URL.createObjectURL(previewFile);
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = previewFile.name;
                                        document.body.appendChild(a);
                                        a.click();
                                        URL.revokeObjectURL(url);
                                        document.body.removeChild(a);
                                    }}
                                    className="mt-4 inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
                                >
                                    <FaDownload className="mr-2" />
                                    Download File
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default WithMentor;
