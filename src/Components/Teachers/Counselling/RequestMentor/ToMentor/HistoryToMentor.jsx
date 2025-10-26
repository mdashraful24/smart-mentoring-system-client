import React, { useState, useEffect, useContext, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { motion, AnimatePresence } from "framer-motion";
import { AuthContext } from "../../../../../Providers/AuthProviders";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import Swal from "sweetalert2";
import { FaCheck, FaEdit, FaSearch, FaTimesCircle } from "react-icons/fa";
import { FiChevronDown, FiMessageSquare, FiX } from "react-icons/fi";
import { format } from "date-fns";
import toast from "react-hot-toast";

// Utility function to convert UTC to Bangladesh time (UTC+6)
const convertToBangladeshTime = (utcDate) => {
    const date = new Date(utcDate);
    date.setHours(date.getHours() + 6);
    return date;
};

// Format date in Bangladesh time
const formatBangladeshDate = (dateString) => {
    return convertToBangladeshTime(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
};

// Format time in Bangladesh time
const formatBangladeshTime = (dateString) => {
    return convertToBangladeshTime(dateString).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
};

const HistoryToMentor = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [searchText, setSearchText] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [expandedRow, setExpandedRow] = useState(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingRequest, setEditingRequest] = useState(null);
    const [originalRequest, setOriginalRequest] = useState(null);
    const [localIsUpdating, setLocalIsUpdating] = useState(false);
    const [isReasonOpen, setIsReasonOpen] = useState(false);
    const tableRef = useRef(null);

    const reasons = [
        "Academic Performance",
        "Registration",
        "Extracurricular Activities",
        "Personal Issues",
        "Career Guidance",
        "Other"
    ];

    // // Prevent body scrolling when modal is open
    // useEffect(() => {
    //     const handleTouchMove = (e) => {
    //         if (isEditModalOpen) {
    //             e.preventDefault();
    //         }
    //     };

    //     if (isEditModalOpen) {
    //         document.body.style.overflow = 'hidden';
    //         document.addEventListener('touchmove', handleTouchMove, { passive: false });
    //     } else {
    //         document.body.style.overflow = 'auto';
    //         document.removeEventListener('touchmove', handleTouchMove);
    //     }

    //     return () => {
    //         document.body.style.overflow = 'auto';
    //         document.removeEventListener('touchmove', handleTouchMove);
    //     };
    // }, [isEditModalOpen]);

    // Debounce Effect
    useEffect(() => {
        if (searchText) {
            setIsTyping(true);
        }

        const timer = setTimeout(() => {
            setDebouncedSearch(searchText);
            setIsTyping(false);
        }, 400);

        return () => clearTimeout(timer);
    }, [searchText]);

    const { data: histories = [], isLoading, isError } = useQuery({
        queryKey: ['teacherCounselingHistory', user?.email, debouncedSearch],
        queryFn: async () => {
            const res = await axiosSecure.get(`/requests-to-mentor-history/${user.email}?search=${debouncedSearch}`);
            return res.data;
        },
        enabled: !!user?.email
    });

    // Fetch response data when a row is expanded
    const { data: responsesData = [] } = useQuery({
        queryKey: ['counselling-responses', expandedRow],
        queryFn: async () => {
            if (!expandedRow) return {};
            const res = await axiosSecure.get(`/requests-from-mentor/${expandedRow}`);
            return res.data.reduce((acc, response) => {
                acc[response.original_request_id] = response;
                return acc;
            }, {});
        },
        enabled: !!expandedRow
    });

    // Fetch unread counts for all histories
    const { data: unreadCounts = {} } = useQuery({
        queryKey: ['unread-counts', histories.map(h => h.id)],
        queryFn: async () => {
            if (histories.length === 0) return {};

            const counts = {};
            // Fetch unread count for each history item
            for (const history of histories) {
                try {
                    const res = await axiosSecure.get(`/requests-from-mentor/unread-count-by-request/${history.id}`);
                    counts[history.id] = res.data.unread_count;
                } catch (error) {
                    console.error(`Error fetching unread count for request ${history.id}:`, error);
                    counts[history.id] = 0;
                }
            }
            return counts;
        },
        enabled: histories.length > 0
    });

    // Mutation to mark response as read
    const { mutate: markResponseAsRead } = useMutation({
        mutationFn: async (responseId) => {
            const res = await axiosSecure.patch(`/requests-from-mentor/${responseId}/read`);
            return res.data;
        },
        onSuccess: () => {
            // Invalidate and refetch the responses data and unread counts
            queryClient.invalidateQueries(['counselling-responses']);
            queryClient.invalidateQueries(['unread-counts']);
        },
        onError: (error) => {
            console.error('Error marking response as read:', error);
        }
    });

    // Update mutation with local state handling
    const { mutate: updateRequest, isLoading: isUpdating } = useMutation({
        mutationFn: async (updatedData) => {
            setLocalIsUpdating(true);
            Swal.fire({
                title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-600">Updating<span class="dot-animate inline-block w-[2ch] text-teal-700 text-left">.</span></span>',
                html: 'Please wait while we update your request.',
                icon: 'info',
                iconColor: '#0d9488',
                allowOutsideClick: false,
                showConfirmButton: false,
                backdrop: `
                        url("/images/confetti-teal.svg")
                        rgba(16,185,129,0.1)
                        no-repeat
                        center top
                    `,
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    htmlContainer: 'text-base',
                },
                didOpen: () => {
                    const dotSpan = document.querySelector('.dot-animate');
                    if (!dotSpan) return;
                    let dots = 1;
                    setInterval(() => {
                        dots = (dots % 3) + 1;
                        dotSpan.textContent = '.'.repeat(dots);
                    }, 400);
                }
            });

            const res = await axiosSecure.patch(`/requests-to-mentor-history/${updatedData.id}`, updatedData);
            return res.data;
        },
        onSuccess: () => {
            Swal.fire({
                title: "Updated!",
                text: "Your request has been updated.",
                icon: "success",
                iconColor: '#0d9488',
                showConfirmButton: false,
                timer: 1500,
                backdrop: `
                        url("/images/confetti-teal.svg")
                        rgba(16,185,129,0.1)
                        no-repeat
                        center top
                    `,
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-teal-600',
                    htmlContainer: 'text-base',
                }
            });

            queryClient.invalidateQueries(['teacherCounselingHistory']);
            setIsEditModalOpen(false);
        },
        onError: (error) => {
            console.error('Update error:', error);
            Swal.fire({
                title: 'Update Failed!',
                text: error.response?.data?.message || 'Failed to update the request. Please try again.',
                icon: 'error',
                iconColor: '#d33',
                confirmButtonColor: '#d33',
                confirmButtonText: 'OK',
                backdrop: `
                        url("/images/confetti-teal.svg")
                        rgba(248,113,113,0.1)
                        no-repeat
                        center top
                    `,
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                                bg-red-600 text-white font-medium py-2 px-4 rounded-md
                                shadow-md hover:shadow-lg transition-all duration-300
                            `,
                }
            });
        },
        onSettled: () => {
            setLocalIsUpdating(false);
        }
    });

    // Combine both loading states
    const isSaving = localIsUpdating || isUpdating;

    const handleSearchChange = (e) => {
        setSearchText(e.target.value);
    };

    const toggleRowExpansion = (id, e) => {
        // If expanding a row and there's a response that's unread, mark it as read
        if (expandedRow !== id && responsesData[id] && !responsesData[id].is_read) {
            markResponseAsRead(responsesData[id].id);
        }
        setExpandedRow(expandedRow === id ? null : id);
    };

    // Effect to automatically mark response as read when expanded row has unread response
    useEffect(() => {
        if (expandedRow && responsesData[expandedRow] && !responsesData[expandedRow].is_read) {
            markResponseAsRead(responsesData[expandedRow].id);
        }
    }, [expandedRow, responsesData, markResponseAsRead]);

    const handleEditClick = (request) => {
        setEditingRequest({ ...request });
        setOriginalRequest({ ...request });
        setIsEditModalOpen(true);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setEditingRequest(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const hasChanges = () => {
        if (!originalRequest || !editingRequest) return false;
        return (
            originalRequest.counselling_reason !== editingRequest.counselling_reason ||
            originalRequest.counselling_title !== editingRequest.counselling_title ||
            originalRequest.counselling_details !== editingRequest.counselling_details
        );
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!hasChanges()) {
            Swal.fire({
                title: 'No Changes Made',
                text: 'You have not made any changes to the request.',
                icon: 'info',
                iconColor: '#d97706',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-amber-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                        bg-gradient-to-r from-amber-500 to-amber-700
                        text-white font-medium py-2 px-5 rounded-lg
                        shadow-md hover:shadow-lg transition-all duration-300
                    `,
                    popup: 'rounded-2xl shadow-xl border border-white/30'
                },
                backdrop: `
                    rgba(251,191,36,0.1)
                    center top
                    no-repeat
                    `,
                buttonsStyling: false
            });
            return;
        }

        Swal.fire({
            title: 'Confirm Update',
            text: 'Are you sure you want to update this counseling request?',
            icon: 'question',
            iconColor: '#0d9488',
            showCancelButton: true,
            confirmButtonColor: '#0d9488',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Yes, update it!',
            backdrop: `
                rgba(16,185,129,0.1)
                url("/images/confetti-teal.svg")
                center top
                no-repeat
            `,
            customClass: {
                popup: 'rounded-2xl shadow-xl border border-white/30',
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-teal-600',
                htmlContainer: 'text-base',
                confirmButton: `
                    bg-gradient-to-r from-teal-600 to-teal-500
                    text-white font-medium py-2 px-4 rounded-lg
                    shadow-md hover:shadow-lg transition-all duration-300
                    focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-opacity-50
                `,
                cancelButton: `
                    py-2 px-4 rounded-lg p-1 transition-colors
                `
            },
        }).then((result) => {
            if (result.isConfirmed) {
                updateRequest(editingRequest);
            }
        });
    };

    if (isError) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p className="text-red-500">Failed to load counseling history. Please try again later.</p>
            </div>
        );
    }

    return (
        <div className="pt-16 pb-8 min-h-screen">
            <Helmet>
                <title>Counseling Request History | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-4 text-center bg-teal-50 p-1 shadow-md">
                Counseling Request History
            </h2>

            <div className="px-3">
                {/* Search Box */}
                <div className="flex justify-end mb-3">
                    <div className="relative w-full md:max-w-xs">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <FaSearch className="text-gray-500" />
                        </div>
                        <input
                            type="text"
                            value={searchText}
                            onChange={handleSearchChange}
                            placeholder="Search name, ID or semesters..."
                            className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                        />
                    </div>
                </div>

                {/* Table */}
                <div className="w-full mx-auto overflow-x-auto max-h-[700px] relative" ref={tableRef}>
                    <table className="w-full text-sm text-left border border-gray-200">
                        <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white font-bold tracking-wider uppercase sticky top-0 z-10">
                            <tr>
                                <th className="px-3 py-3 border-b">ID</th>
                                <th className="px-3 py-3 border-b">Name</th>
                                <th className="px-3 py-3 border-b">Email</th>
                                <th className="px-3 py-3 border-b">Phone</th>
                                {/* <th className="px-3 py-3 border-b">Department</th> */}
                                {/* <th className="px-3 py-3 border-b">Semester</th> */}
                                <th className="px-3 py-3 border-b">Reason</th>
                                <th className="px-3 py-3 border-b">Status</th>
                                <th className="px-3 py-3 text-center border-b">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(isLoading || isTyping) ? (
                                <tr>
                                    <td colSpan="10" className="text-center py-8">
                                        <div className="flex flex-col justify-center items-center gap-3">
                                            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
                                            {/* <span className="ml-3">Searching...</span> */}
                                        </div>
                                    </td>
                                </tr>
                            ) : histories.length > 0 ? (
                                histories.map((history) => (
                                    <React.Fragment key={history.id}>
                                        <tr
                                            className={`cursor-pointer transition-colors duration-200 ${expandedRow === history.id
                                                ? 'bg-teal-50 border-l-4 border-teal-700'
                                                : 'bg-white hover:bg-teal-50'
                                                }`}
                                            onClick={(e) => toggleRowExpansion(history.id, e)}
                                        >
                                            <td className="px-3 py-3 border-b font-semibold text-teal-800">
                                                <div className="relative inline-flex items-center">
                                                    <span>{history.student_id}</span>
                                                    {/* Show unread count badge */}
                                                    {unreadCounts[history.id] > 0 && (
                                                        <span className="absolute -top-1.5 -right-2 w-3 h-3 bg-red-500 rounded-full animate-bounce">
                                                            {/* {unreadCounts[history.id]} */}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-3 py-3 border-b font-medium">{history.student_name}</td>
                                            <td className="px-3 py-3 border-b">{history.student_email}</td>
                                            <td className="px-3 py-3 border-b">{history.student_phone}</td>
                                            {/* <td className="px-3 py-3 border-b">{history.student_department}</td> */}
                                            {/* <td className="px-3 py-3 border-b">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">
                                                    {history.student_semester}
                                                </span>
                                            </td> */}
                                            <td className="px-3 py-3 border-b font-semibold">{history.counselling_reason}</td>
                                            <td className="px-3 py-3 border-b">
                                                {history.status === 'pending' && (
                                                    <span className="px-2 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800">
                                                        Pending
                                                    </span>
                                                )}
                                                {history.status === 'approved' && (
                                                    <span className="px-2 py-1 rounded-full text-xs font-bold bg-green-100 text-green-800">
                                                        Completed
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3 py-1 text-center border-b">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleEditClick(history);
                                                    }}
                                                    className={`px-3 py-2 text-white font-medium rounded-md transition-colors duration-200 ${history.status === 'approved'
                                                        ? 'bg-gray-400 cursor-not-allowed'
                                                        : 'bg-teal-800 hover:bg-teal-700'
                                                        }`}
                                                    disabled={history.status === 'approved'}
                                                >
                                                    <FaEdit />
                                                </button>
                                            </td>
                                        </tr>

                                        {expandedRow === history.id && (
                                            <tr className="bg-teal-50">
                                                <td
                                                    colSpan={10}
                                                    className="px-3 py-3 border hidden md:table-cell lg:table-cell"
                                                >
                                                    <motion.div
                                                        initial={{ opacity: 0, height: 0 }}
                                                        animate={{ opacity: 1, height: 'auto' }}
                                                        transition={{ duration: 0.2 }}
                                                        className="overflow-hidden"
                                                    >
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Student's Information:</h4>
                                                                        <p><span className="font-semibold">ID:</span> {history.student_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {history.student_name}</p>
                                                                        <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.student_email}`} className="text-blue-700 hover:underline">
                                                                            {history.student_email}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.student_email}`} className="text-blue-700 hover:underline">
                                                                            {history.student_phone}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Semester:</span> {history.student_semester}</p>
                                                                        <p><span className="font-semibold">Department:</span> {history.student_department}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Mentor's Information:</h4>
                                                                        <p><span className="font-semibold">ID:</span> {history.mentor_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {history.mentor_name}</p>
                                                                        <p><span className="font-semibold">Designation:</span> {history.mentor_designation}</p>
                                                                        <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.mentor_email}`} className="text-blue-700 hover:underline">
                                                                            {history.mentor_email}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.mentor_phone}`} className="text-blue-700 hover:underline">
                                                                            {history.mentor_phone}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Department:</span> {history.mentor_department}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
                                                                        <p><span className="font-semibold">Reason:</span> {history.counselling_reason}</p>
                                                                        <p><span className="font-semibold">Title:</span> {history.counselling_title}</p>
                                                                        <p><span className="font-semibold">Details:</span> {history.counselling_details}</p>
                                                                        {/* <p><span className="font-semibold">Request Date & Time:</span> {formatBangladeshDate(history.request_date)} at {formatBangladeshTime(history.request_date)}</p> */}
                                                                        <p><span className="font-semibold">Request Date & Time:</span> {format(new Date(history.request_date), 'MMMM d, yyyy - h:mm a')}</p>
                                                                        {history.updated_at && (
                                                                            // <p><span className="font-semibold">Last Updated:</span> {formatBangladeshDate(history.updated_at)} at {formatBangladeshTime(history.updated_at)}</p>
                                                                            <p><span className="font-semibold">Last Updated:</span> {format(new Date(history.updated_at), 'MMMM d, yyyy - h:mm a')}</p>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Display mentor's response if available */}
                                                                {responsesData[history.id] && (
                                                                    <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
                                                                        <div className="flex items-center justify-between mb-3">
                                                                            <h4 className="font-bold text-teal-800">Mentor's Response:</h4>
                                                                            <div className="flex items-center gap-2">
                                                                                {!responsesData[history.id].is_read && (
                                                                                    <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
                                                                                        New
                                                                                    </span>
                                                                                )}
                                                                                {/* {unreadCounts[history.id] > 0 && (
                                                                                    <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 font-semibold">
                                                                                        {unreadCounts[history.id]} unread
                                                                                    </span>
                                                                                )} */}
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex items-start space-x-2">
                                                                            <div className="flex-shrink-0">
                                                                                <FiMessageSquare className="h-5 w-5 text-teal-600" />
                                                                            </div>
                                                                            <div className="flex-1 min-w-0">
                                                                                <p className="whitespace-pre-wrap font-medium">
                                                                                    {responsesData[history.id].counselling_details}
                                                                                </p>
                                                                                <p className="text-xs mt-2">
                                                                                    {/* Responded on: {formatBangladeshDate(responsesData[history.id].created_at)} at {formatBangladeshTime(responsesData[history.id].created_at)} */}
                                                                                    Responded on: {format(new Date(responsesData[history.id].created_at), "MMMM d, yyyy 'at' h:mm a")}
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </motion.div>
                                                    </motion.div>
                                                </td>
                                                <td
                                                    colSpan={4}
                                                    className="px-3 py-3 border table-cell sm:hidden"
                                                >
                                                    <motion.div
                                                        initial={{ opacity: 0, height: 0 }}
                                                        animate={{ opacity: 1, height: 'auto' }}
                                                        transition={{ duration: 0.2 }}
                                                        className="overflow-hidden"
                                                    >
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                <div className="grid grid-cols-1 gap-4">
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Student Information:</h4>
                                                                        <p><span className="font-semibold">ID:</span> {history.student_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {history.student_name}</p>
                                                                        <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.student_email}`} className="text-blue-700 hover:underline">
                                                                            {history.student_email}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.student_email}`} className="text-blue-700 hover:underline">
                                                                            {history.student_phone}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Semester:</span> {history.student_semester}</p>
                                                                        <p><span className="font-semibold">Department:</span> {history.student_department}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Mentor Information:</h4>
                                                                        <p><span className="font-semibold">ID:</span> {history.mentor_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {history.mentor_name}</p>
                                                                        <p><span className="font-semibold">Designation:</span> {history.mentor_designation}</p>
                                                                        <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.mentor_email}`} className="text-blue-700 hover:underline">
                                                                            {history.mentor_email}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.mentor_phone}`} className="text-blue-700 hover:underline">
                                                                            {history.mentor_phone}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Department:</span> {history.mentor_department}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
                                                                        <p><span className="font-semibold">Reason:</span> {history.counselling_reason}</p>
                                                                        <p><span className="font-semibold">Title:</span> {history.counselling_title}</p>
                                                                        <p><span className="font-semibold">Details:</span> {history.counselling_details}</p>
                                                                        <p><span className="font-semibold">Request Date & Time:</span> {formatBangladeshDate(history.request_date)} at {formatBangladeshTime(history.request_date)}</p>
                                                                        {history.updated_at && (
                                                                            <p><span className="font-semibold">Last Updated:</span> {formatBangladeshDate(history.updated_at)} at {formatBangladeshTime(history.updated_at)}</p>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Display mentor's response if available */}
                                                                {responsesData[history.id] && (
                                                                    <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
                                                                        <div className="flex items-center justify-between mb-3">
                                                                            <h4 className="font-bold text-teal-800">Mentor's Response:</h4>
                                                                            <div className="flex items-center gap-2">
                                                                                {!responsesData[history.id].is_read && (
                                                                                    <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
                                                                                        New
                                                                                    </span>
                                                                                )}
                                                                                {/* {unreadCounts[history.id] > 0 && (
                                                                                    <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 font-semibold">
                                                                                        {unreadCounts[history.id]} unread
                                                                                    </span>
                                                                                )} */}
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex items-start space-x-3">
                                                                            <div className="flex-shrink-0">
                                                                                <FiMessageSquare className="h-5 w-5 text-teal-600" />
                                                                            </div>
                                                                            <div className="flex-1 min-w-0">
                                                                                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                                                                                    {responsesData[history.id].counselling_details}
                                                                                </p>
                                                                                <p className="text-xs mt-2">
                                                                                    Responded on: {formatBangladeshDate(responsesData[history.id].created_at)} at {formatBangladeshTime(responsesData[history.id].created_at)}
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </motion.div>
                                                    </motion.div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="10" className="text-base text-center py-8">
                                        No counseling history found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Edit Modal */}
            <AnimatePresence>
                {isEditModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-3"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="bg-white/90 backdrop-blur-lg border border-teal-100 shadow-2xl rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
                        >
                            <div className="p-4 md:p-6 overflow-hidden">
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="text-lg md:text-xl text-teal-800 font-semibold">Edit Counseling Request</h3>
                                    <button
                                        onClick={() => {
                                            setIsEditModalOpen(false);
                                            toast.success("Edit Counseling Request Canceled", {
                                                icon: <FaEdit className="text-blue-600 text-lg" />
                                            });
                                        }}
                                        className="p-0.5 md:p-1 hover:bg-gray-300 rounded-full transition"
                                    >
                                        <FiX className="h-5 w-5" />
                                    </button>
                                </div>

                                {editingRequest && (
                                    <form onSubmit={handleSubmit}>
                                        <div className="grid grid-cols-1 gap-3 md:gap-5">
                                            <div className="relative">
                                                <label className="block font-medium mb-1">Reason</label>
                                                <div className="relative">
                                                    <button
                                                        type="button"
                                                        onClick={() => setIsReasonOpen(!isReasonOpen)}
                                                        // onBlur={() => setTimeout(() => setIsReasonOpen(false), 200)}
                                                        className={` w-full flex items-center justify-between px-3 py-2 rounded-md text-left border 
                                                                ${isReasonOpen ? 'border-teal-600 ring-1 ring-teal-500'
                                                                : 'border-teal-600'} ${editingRequest ? 'bg-white'
                                                                    : 'bg-white'} transition-all duration-200 
                                                            `}
                                                    >
                                                        <span>{editingRequest.counselling_reason}</span>
                                                        <motion.div
                                                            animate={{ rotate: isReasonOpen ? 180 : 0 }}
                                                            transition={{ duration: 0.2 }}
                                                        >
                                                            <FiChevronDown className="w-6 h-6" />
                                                        </motion.div>
                                                    </button>

                                                    <AnimatePresence>
                                                        {isReasonOpen && (
                                                            <motion.ul
                                                                initial={{ opacity: 0, y: -10 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: -10 }}
                                                                transition={{ duration: 0.2 }}
                                                                className="absolute z-10 mt-1 w-full h-52 bg-white border border-teal-600 rounded-lg shadow-lg overflow-y-auto"
                                                            >
                                                                {reasons.map((reason) => (
                                                                    <li
                                                                        key={reason}
                                                                        className={`px-4 py-2 cursor-pointer hover:bg-teal-50 flex items-center justify-between ${editingRequest.counselling_reason === reason
                                                                            ? "bg-teal-50 text-teal-800"
                                                                            : "text-gray-800"
                                                                            }`}
                                                                        onClick={() => {
                                                                            setEditingRequest(prev => ({
                                                                                ...prev,
                                                                                counselling_reason: reason
                                                                            }));
                                                                            setIsReasonOpen(false);
                                                                        }}
                                                                    >
                                                                        {reason}
                                                                        {editingRequest.counselling_reason === reason && (
                                                                            <FaCheck className="h-4 w-4 text-teal-600" />
                                                                        )}
                                                                    </li>
                                                                ))}
                                                            </motion.ul>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block font-medium mb-1">Title</label>
                                                <input
                                                    type="text"
                                                    name="counselling_title"
                                                    value={editingRequest.counselling_title}
                                                    onChange={handleInputChange}
                                                    className="w-full px-4 py-2 border border-teal-600 rounded-lg focus:ring-1 focus:ring-teal-500 focus:outline-none focus:shadow-md bg-white"
                                                />
                                            </div>

                                            <div>
                                                <label className="block font-medium mb-1">Details</label>
                                                <textarea
                                                    name="counselling_details"
                                                    value={editingRequest.counselling_details}
                                                    onChange={handleInputChange}
                                                    rows="4"
                                                    className="w-full px-4 py-2 border border-teal-600 rounded-lg focus:ring-1 focus:ring-teal-500 focus:outline-none focus:shadow-md bg-white resize-none"
                                                />
                                            </div>
                                        </div>

                                        <div className="flex justify-between items-center space-x-4 mt-5 text-sm md:text-base font-medium">
                                            <motion.button
                                                type="button"
                                                onClick={() => {
                                                    setIsEditModalOpen(false);
                                                    toast.success("Counseling Request Edit Modal Closed", {
                                                        icon: <FaTimesCircle className="text-red-600 text-lg" />
                                                    });
                                                }}
                                                whileHover={{ scale: 1.03 }}
                                                whileTap={{ scale: 0.97 }}
                                                className="px-4 py-2 border border-gray-500 rounded-lg hover:bg-gray-50 transition"
                                            >
                                                Cancel
                                            </motion.button>

                                            <motion.button
                                                type="submit"
                                                whileHover={{ scale: 1.03 }}
                                                whileTap={{ scale: 0.97 }}
                                                disabled={isSaving}
                                                className="px-4 py-2 bg-teal-800 text-white rounded-lg hover:bg-teal-700 transition disabled:opacity-50"
                                            >
                                                {isSaving ? (
                                                    <>
                                                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                        </svg>
                                                        Processing...
                                                    </>
                                                ) : (
                                                    "Save Changes"
                                                )}
                                            </motion.button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default HistoryToMentor;

