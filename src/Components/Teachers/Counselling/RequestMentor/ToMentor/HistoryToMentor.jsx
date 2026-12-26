import React, { useState, useEffect, useContext, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { motion, AnimatePresence } from "framer-motion";
import { AuthContext } from "../../../../../Providers/AuthProviders";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import Swal from "sweetalert2";
import { FaEdit, FaSearch, FaTimesCircle } from "react-icons/fa";
import { FiChevronDown, FiMessageSquare, FiX } from "react-icons/fi";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { GiCheckMark } from "react-icons/gi";
import { ArrowUpDown, ChevronLeft, ChevronRight, ChevronsUpDown, MoreHorizontal, X } from "lucide-react";
import SearchBar from "../../../../../Shared/SearchBar/SearchBar";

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
    const [isSmallScreen, setIsSmallScreen] = useState(false);
    const [isMediumScreen, setIsMediumScreen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingRequest, setEditingRequest] = useState(null);
    const [originalRequest, setOriginalRequest] = useState(null);
    const [localIsUpdating, setLocalIsUpdating] = useState(false);
    const [isReasonOpen, setIsReasonOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(12);
    const [showDropdown, setShowDropdown] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedHistory, setSelectedHistory] = useState(null);
    const [statusFilter, setStatusFilter] = useState('all');
    const tableContainerRef = useRef(null);
    const rowRefs = useRef({});
    const dropdownRef = useRef(null);

    const reasons = [
        "Result",
        "Registration",
        "Attendance",
        "Class Monitoring",
        "Academic Discussion",
        "Personal Dialogue",
        "Motivational Talk",
        "Career Building",
        "Payment Due",
        "Extracurricular Activities",
        "Others"
    ];

    // Check screen size on mount and resize
    useEffect(() => {
        const checkScreenSize = () => {
            const width = window.innerWidth;
            setIsSmallScreen(width < 768);
            setIsMediumScreen(width >= 768 && width < 1024);
        };

        checkScreenSize();
        window.addEventListener('resize', checkScreenSize);

        return () => window.removeEventListener('resize', checkScreenSize);
    }, []);

    // Disable background scroll when any modal is open
    useEffect(() => {
        const isModalOpen = detailModalOpen || isEditModalOpen;

        if (isModalOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [detailModalOpen, isEditModalOpen]);

    // Scroll to expanded row within table container
    useEffect(() => {
        if (expandedRow && rowRefs.current[expandedRow] && tableContainerRef.current) {
            const rowElement = rowRefs.current[expandedRow];
            const container = tableContainerRef.current;

            setTimeout(() => {
                const rowTop = rowElement.offsetTop;
                const rowHeight = rowElement.offsetHeight;
                const containerHeight = container.clientHeight;

                // Calculate the position to ensure the entire expanded row is visible
                const targetScroll = rowTop - 20;

                // Check if we need to scroll further to show the expanded content
                const expandedContentHeight = 300;
                const totalRowHeight = rowHeight + expandedContentHeight;

                // If the expanded content would extend beyond the container, adjust scroll position
                if (rowTop + totalRowHeight > container.scrollTop + containerHeight) {
                    // Scroll so that the bottom of expanded content is visible
                    const adjustedScroll = rowTop + totalRowHeight - containerHeight + 20;
                    container.scrollTo({
                        top: adjustedScroll,
                        behavior: 'smooth'
                    });
                } else {
                    // Use normal scroll position
                    container.scrollTo({
                        top: targetScroll,
                        behavior: 'smooth'
                    });
                }
            }, 150);
        }
    }, [expandedRow]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Reset to first page when items per page changes
    useEffect(() => {
        setCurrentPage(1);
    }, [itemsPerPage]);

    // Reset to first page when status filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [statusFilter]);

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

    // Filter histories based on status filter
    const filteredHistories = React.useMemo(() => {
        if (statusFilter === 'all') {
            return histories;
        }

        return histories.filter(history => history.status === statusFilter);
    }, [histories, statusFilter]);

    // Fetch response data for ALL histories to ensure modal has access to responses
    const { data: responsesData = {} } = useQuery({
        queryKey: ['counselling-responses-all', histories.map(h => h.id)],
        queryFn: async () => {
            if (histories.length === 0) return {};

            const responses = await Promise.all(
                histories.map(async (history) => {
                    try {
                        const res = await axiosSecure.get(`/requests-from-mentor/${history.id}`);
                        // Return the first response for this request_id
                        return [history.id, res.data[0] || null];
                    } catch (error) {
                        console.error(`Error fetching response for request ${history.id}:`, error);
                        return [history.id, null];
                    }
                })
            );

            return Object.fromEntries(responses);
        },
        enabled: histories.length > 0
    });

    // Fetch unread counts for all histories
    const { data: unreadCounts = {} } = useQuery({
        queryKey: ['unread-counts', histories.map(h => h.id)],
        queryFn: async () => {
            if (histories.length === 0) return {};

            const responses = await Promise.all(
                histories.map(h =>
                    axiosSecure
                        .get(`/requests-from-mentor/unread-count-by-request/${h.id}`)
                        .then(res => [h.id, res.data.unread_count])
                        .catch(() => [h.id, 0])
                )
            );

            return Object.fromEntries(responses);
        },
        enabled: histories.length > 0,
        refetchInterval: 5000,
    });

    // Mutation to mark response as read
    const { mutate: markResponseAsRead } = useMutation({
        mutationFn: async (responseId) => {
            const res = await axiosSecure.patch(`/requests-from-mentor/${responseId}/read`);
            return res.data;
        },
        onSuccess: () => {
            // Invalidate and refetch the responses data and unread counts
            queryClient.invalidateQueries(['counselling-responses-all']);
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

    // Row expansion function - same as RTCourseTeacherTable
    const toggleRowExpansion = (history, e) => {
        if (e.target.closest('.no-expand')) {
            return;
        }

        // On small and medium screens, open modal instead of expanding row
        if (isSmallScreen || isMediumScreen) {
            setSelectedHistory(history);
            setDetailModalOpen(true);

            // Mark as read if there's an unread response
            const response = responsesData[history.id];
            if (response && !response.is_read) {
                markResponseAsRead(response.id);
            }
            return;
        }

        // On larger screens, use the normal expand behavior
        const newExpandedRow = expandedRow === history.id ? null : history.id;
        setExpandedRow(newExpandedRow);

        if (newExpandedRow === history.id && responsesData[history.id] && !responsesData[history.id].is_read) {
            markResponseAsRead(responsesData[history.id].id);
        }
    };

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

    // Handle status header click
    const handleStatusHeaderClick = () => {
        if (statusFilter === 'all') {
            setStatusFilter('pending');
            // toast.success("Showing only pending requests", { icon: "⏳" });
        } else if (statusFilter === 'pending') {
            setStatusFilter('approved');
            // toast.success("Showing only approved requests", { icon: "✅" });
        } else {
            setStatusFilter('all');
            // toast.success("Showing all requests", { icon: "📋" });
        }
    };

    // Pagination calculations - using filteredHistories
    const totalItems = filteredHistories.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    // Get current page items from filteredHistories
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredHistories.slice(indexOfFirstItem, indexOfLastItem);

    // Generate page numbers with ellipsis
    const getPageNumbers = () => {
        const pageNumbers = [];
        const maxVisiblePages = isSmallScreen ? 3 : 3;

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pageNumbers.push(i);
            }
        } else {
            const startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
            const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

            if (startPage > 1) {
                pageNumbers.push(1);
                if (startPage > 2) pageNumbers.push('...');
            }

            for (let i = startPage; i <= endPage; i++) {
                pageNumbers.push(i);
            }

            if (endPage < totalPages) {
                if (endPage < totalPages - 1) pageNumbers.push('...');
                pageNumbers.push(totalPages);
            }
        }

        return pageNumbers;
    };

    const handlePageChange = (pageNumber) => {
        if (pageNumber !== '...' && pageNumber >= 1 && pageNumber <= totalPages) {
            setCurrentPage(pageNumber);
            setExpandedRow(null);
        }
    };

    const handleItemsPerPageChange = (value) => {
        setItemsPerPage(value);
        setShowDropdown(false);
    };

    // Status style map
    const statusStyles = {
        all: { text: "", bar: "" },
        pending: { text: "text-yellow-400", bar: "bg-yellow-400" },
        approved: { text: "text-green-400", bar: "bg-green-400" }
    };

    // Custom dropdown options with responsive labels
    const dropdownOptions = [
        { value: 10, label: '10 rows', shortLabel: '10' },
        { value: 20, label: '20 rows', shortLabel: '20' },
        { value: 30, label: '30 rows', shortLabel: '30' },
        { value: 50, label: '50 rows', shortLabel: '50' }
    ];

    if (isError) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p className="text-red-500">Failed to load counseling history. Please try again later.</p>
            </div>
        );
    }

    return (
        <div className="pt-20 pb-8 min-h-screen">
            <Helmet>
                <title>List of Counseling Request To Mentor | Counselling Request To Mentor | Smart Mentoring System</title>
            </Helmet>

            <div className="px-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                    <div className="flex items-center gap-3">
                        <div className="h-7 w-1 bg-teal-800 rounded-full"></div>
                        <h3 className="text-lg md:text-xl font-bold text-teal-800">
                            List of Counseling Request To Mentor
                        </h3>
                    </div>

                    {/* Search Box */}
                    <SearchBar
                        value={searchText}
                        onChange={handleSearchChange}
                        placeholder="Search by ID, name or semester"
                        width="w-full md:w-64"
                        focusWidth="w-full md:w-[18.5rem]"
                    />

                    {/* <div className="w-full md:max-w-xs">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FaSearch className="text-gray-700" />
                            </div>
                            <input
                                type="text"
                                value={searchText}
                                onChange={handleSearchChange}
                                placeholder="Search by name, ID or semesters..."
                                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-500 rounded-lg placeholder:text-black focus:outline-none focus:ring-1 focus:ring-teal-700 focus:border-teal-700"
                            />
                        </div>
                    </div> */}
                </div>

                {/* Table */}
                <div className="w-full mx-auto overflow-x-auto max-h-[75vh] lg:max-h-[74vh] relative" ref={tableContainerRef}>
                    <table className="w-full text-sm text-left border border-gray-200">
                        <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white font-bold tracking-wider uppercase whitespace-nowrap sticky -top-[1px] z-10">
                            <tr>
                                <th className="px-4 py-3 border-b">SL</th>
                                <th className="px-4 py-3 border-b">Student ID</th>
                                <th className="px-4 py-3 border-b">Student Name</th>
                                <th className="px-4 py-3 border-b">Student Email</th>
                                <th className="px-4 py-3 border-b">Student Phone</th>
                                <th className="px-4 py-3 border-b">Reason Title</th>
                                <th className="px-4 py-3 border-b">Date</th>
                                <th
                                    className="relative px-4 py-3 border-b cursor-pointer hover:bg-teal-900 transition-colors duration-200 text-center"
                                    onClick={handleStatusHeaderClick}
                                    title="Click to filter by status"
                                >
                                    <div
                                        className={`flex items-center justify-center gap-1 transition-all duration-200 ${statusStyles[statusFilter].text}`}
                                    >
                                        <span>Status</span>
                                        <ArrowUpDown size={16} />
                                    </div>

                                    {statusFilter !== "all" && (
                                        <div
                                            className={`absolute bottom-0 left-0 w-full h-1 ${statusStyles[statusFilter].bar}`}
                                        />
                                    )}
                                </th>
                                <th className="px-4 py-3 text-center border-b">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(isLoading || isTyping) ? (
                                <tr>
                                    <td colSpan="9" className="text-center py-32">
                                        <div className="flex flex-col justify-center items-center gap-3">
                                            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
                                        </div>
                                    </td>
                                </tr>
                            ) : currentItems.length > 0 ? (
                                currentItems.map((history, index) => (
                                    <React.Fragment key={history.id}>
                                        <tr
                                            ref={el => rowRefs.current[history.id] = el}
                                            className={`cursor-pointer transition-all duration-200 whitespace-nowrap group ${expandedRow === history.id
                                                ? 'bg-gradient-to-r from-teal-50 to-teal-50 border-l-4 border-teal-800 shadow-inner'
                                                : 'bg-white hover:bg-teal-50'
                                                } ${unreadCounts[history.id] > 0
                                                    ? 'border-l-4 border-red-600'
                                                    : 'border-l'
                                                }`}
                                            onClick={(e) => toggleRowExpansion(history, e)}
                                        >
                                            <td className="px-4 py-2.5 border-b">
                                                {indexOfFirstItem + index + 1}
                                            </td>
                                            <td className="px-4 py-2.5 border-b font-bold text-teal-800">{history.student_id}</td>
                                            <td className="px-4 py-2.5 border-b">{history.student_name}</td>
                                            <td className="px-4 py-2.5 border-b">{history.student_email}</td>
                                            <td className="px-4 py-2.5 border-b">{history.student_phone}</td>
                                            <td className="px-4 py-2.5 border-b font-medium max-w-xs truncate">{history.counselling_reason}</td>
                                            <td className="px-4 py-2.5 border-b">
                                                {history.request_date || history.created_at
                                                    ? format(new Date(history.request_date || history.created_at), "MMM d, yyyy")
                                                    : '—'}
                                            </td>
                                            <td className="px-4 py-2.5 border-b text-center">
                                                {history.status === 'pending' && (
                                                    <span className="px-2 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800 border border-yellow-400">
                                                        Pending
                                                    </span>
                                                )}
                                                {history.status === 'approved' && (
                                                    <div className="relative inline-flex items-center">
                                                        <span
                                                            className={`px-2 py-1 rounded-full text-xs font-bold ${unreadCounts[history.id] > 0
                                                                ? "bg-green-100 ring-1 ring-green-400"
                                                                : "bg-green-100"
                                                                } text-green-800 border border-green-400`}
                                                        >
                                                            Completed
                                                        </span>
                                                        {unreadCounts[history.id] > 0 && (
                                                            <div className="absolute -top-1 -right-1 flex items-center justify-center">
                                                                <span className="absolute w-4 h-4 bg-red-500 rounded-full opacity-75 animate-ping"></span>
                                                                <motion.span
                                                                    initial={{ scale: 0 }}
                                                                    animate={{ scale: 1 }}
                                                                    className="relative w-3 h-3 bg-red-600 rounded-full shadow-lg"
                                                                    title={`${unreadCounts[history.id]} unread response${unreadCounts[history.id] > 1 ? "s" : ""
                                                                        }`}
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-2.5 text-center border-b">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleEditClick(history);
                                                    }}
                                                    className={`no-expand px-3 py-2 text-white font-medium rounded-md transition-colors duration-200 ${history.status === 'approved'
                                                        ? 'bg-gray-400 cursor-not-allowed'
                                                        : 'bg-teal-900 hover:scale-105'
                                                        }`}
                                                    disabled={history.status === 'approved'}
                                                >
                                                    <FaEdit />
                                                </button>
                                            </td>
                                        </tr>

                                        {/* Row Expansion for Large Screens */}
                                        {!isSmallScreen && !isMediumScreen && expandedRow === history.id && (
                                            <tr className="bg-teal-50">
                                                <td colSpan="9" className="px-3 py-3 border">
                                                    <motion.div
                                                        initial={{ opacity: 0, height: 0 }}
                                                        animate={{ opacity: 1, height: 'auto' }}
                                                        exit={{ opacity: 0, height: 0 }}
                                                        transition={{ duration: 0.2 }}
                                                        className="overflow-hidden"
                                                    >
                                                        <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                            <div className="flex justify-between items-center pb-2">
                                                                <h3 className="text-[1.05rem] font-bold text-teal-800">Request Details</h3>
                                                                <button
                                                                    onClick={() => setExpandedRow(null)}
                                                                    className="flex items-center gap-1 p-1.5 md:px-3 md:py-2 text-sm bg-gradient-to-br from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-all duration-200 shadow-md hover:shadow-lg no-expand"
                                                                >
                                                                    <X size={16} />
                                                                </button>
                                                            </div>

                                                            {/* Dynamic grid columns based on mentor response availability */}
                                                            <div className={`grid ${responsesData[history.id] ? 'grid-cols-1 lg:grid-cols-4' : 'grid-cols-1 lg:grid-cols-3'} gap-5 items-start`}>
                                                                <div className="space-y-1.5">
                                                                    <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
                                                                    <p><span className="font-semibold mr-1">ID:</span> {history.student_id}</p>
                                                                    <p><span className="font-semibold mr-1">Name:</span> {history.student_name}</p>
                                                                    <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.student_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                                        {history.student_email}
                                                                    </a></p>
                                                                    <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.student_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                                        {history.student_phone}
                                                                    </a></p>
                                                                    <p><span className="font-semibold mr-1">Semester:</span> {history.student_semester}</p>
                                                                    <p><span className="font-semibold mr-1">Department:</span> {history.student_department}</p>
                                                                </div>
                                                                <div className="space-y-1.5">
                                                                    <h4 className="font-bold text-teal-800 mb-1">Mentor Details:</h4>
                                                                    <p><span className="font-semibold mr-1">ID:</span> {history.mentor_id}</p>
                                                                    <p><span className="font-semibold mr-1">Name:</span> {history.mentor_name}</p>
                                                                    <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.mentor_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                                        {history.mentor_email}
                                                                    </a></p>
                                                                    <p><span className="font-semibold mr-1">Designation:</span> {history.mentor_designation}</p>
                                                                    <p><span className="font-semibold mr-1">Department:</span> {history.mentor_department}</p>
                                                                </div>
                                                                <div className="space-y-1.5">
                                                                    <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
                                                                    <p><span className="font-semibold mr-1">Reason:</span> {history.counselling_reason}</p>
                                                                    <p><span className="font-semibold mr-1">Title:</span> {history.counselling_title}</p>
                                                                    <p><span className="font-semibold mr-1">Status:</span>
                                                                        <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold shadow-sm ${history.status === 'pending'
                                                                            ? 'bg-yellow-100 text-yellow-800 border border-yellow-500'
                                                                            : 'bg-green-100 text-green-800 border border-green-500'
                                                                            }`}>
                                                                            {history.status === 'pending' ? 'Pending' : 'Completed'}
                                                                        </span>
                                                                    </p>
                                                                    <p><span className="font-semibold mr-1">Request Date:</span> {format(new Date(history.request_date), "MMM d, yyyy 'at' h:mm a")}</p>
                                                                    {history.updated_at && (
                                                                        <p><span className="font-semibold mr-1">Last Updated:</span> {format(new Date(history.updated_at), "MMM d, yyyy 'at' h:mm a")}</p>
                                                                    )}
                                                                    <p className="mt-2"><span className="font-semibold">Request Details:</span></p>
                                                                    <p className="bg-teal-50 shadow-md p-2 rounded-lg border border-teal-400">{history.counselling_details}</p>
                                                                </div>
                                                                {/* Mentor Response - Conditionally rendered */}
                                                                {responsesData[history.id] && (
                                                                    <div className="p-3 bg-teal-50 rounded-xl border border-teal-500 shadow-md h-auto">
                                                                        <div className="flex items-center justify-between mb-3">
                                                                            <h4 className="font-bold text-teal-800">Mentor's Response:</h4>
                                                                            <div className="flex items-center gap-2">
                                                                                {!responsesData[history.id].is_read && (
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
                                                                                <p className="whitespace-pre-wrap font-medium leading-relaxed">
                                                                                    {responsesData[history.id].counselling_details}
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                        <p className="text-xs mt-3">
                                                                            Responded on: {format(new Date(responsesData[history.id].created_at), 'MMM d, yyyy - h:mm a')}
                                                                        </p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="9" className="text-center py-20">
                                        <div className="text-lg font-medium">
                                            {statusFilter === 'pending'
                                                ? "No pending counseling requests found."
                                                : "No counseling history found."
                                            }
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Stats and Controls - Only show if there are items to paginate */}
                {totalItems > 0 && totalPages > 1 && (
                    <div className="flex flex-col md:flex-row justify-between items-center gap-5 md:gap-3 mt-4 px-4 py-3 bg-white rounded-lg border drop-shadow">
                        <div className="hidden md:block text-sm bg-white">
                            Showing <strong>{indexOfFirstItem + 1}-{Math.min(indexOfLastItem, totalItems)}</strong> of{" "} <strong>{totalItems}</strong>
                            {statusFilter === 'pending' && (
                                <span className="ml-2 text-yellow-600 font-semibold">
                                    (Pending only)
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-1">
                            {/* Previous Button */}
                            <button
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={currentPage === 1}
                                className={`flex items-center gap-0.5 p-1.5 rounded-lg text-sm transition-all duration-200 ${currentPage === 1
                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                    : 'bg-teal-50 text-teal-700 font-semibold border border-teal-500 hover:drop-shadow'
                                    }`}
                            >
                                <ChevronLeft className="w-4 h-4 lg:w-5 lg:h-5" />
                                <span className="hidden lg:block">Previous</span>
                            </button>

                            {/* Page Numbers */}
                            {getPageNumbers().map((pageNumber, index) => (
                                <button
                                    key={index}
                                    onClick={() => handlePageChange(pageNumber)}
                                    className={`min-w-[30px] px-2 py-1 lg:px-3 lg:py-1.5 rounded-lg text-sm transition-all duration-200 ${pageNumber === currentPage
                                        ? 'bg-gradient-to-b from-teal-900 to-gray-950 border border-teal-900 text-white font-bold'
                                        : pageNumber === '...'
                                            ? 'bg-transparent cursor-default'
                                            : 'bg-white border border-gray-400 hover:bg-teal-50 hover:border-teal-500 hover:drop-shadow'
                                        }`}
                                    disabled={pageNumber === '...'}
                                >
                                    {pageNumber === '...' ? <MoreHorizontal size={16} /> : pageNumber}
                                </button>
                            ))}

                            {/* Next Button */}
                            <button
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={currentPage === totalPages}
                                className={`flex items-center gap-0.5 p-1.5 rounded-lg text-sm transition-all duration-200 ${currentPage === totalPages
                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                    : 'bg-teal-50 text-teal-700 font-semibold border border-teal-500 hover:drop-shadow'
                                    }`}
                            >
                                <span className="hidden lg:block">Next</span>
                                <ChevronRight className="w-4 h-4 lg:w-5 lg:h-5" />
                            </button>
                        </div>

                        {/* Custom Dropdown for Rows per page */}
                        <div className="relative" ref={dropdownRef}>
                            <button
                                onClick={() => setShowDropdown(!showDropdown)}
                                className="flex items-center gap-2 px-2 py-1 lg:px-3 lg:py-1.5 bg-white border border-gray-400 rounded-lg text-sm font-medium hover:bg-teal-50 hover:border-teal-500 transition-all duration-200"
                            >
                                {/* Responsive label */}
                                <span className="hidden lg:block">{itemsPerPage} rows</span>
                                <span className="lg:hidden">{itemsPerPage}</span>
                                <ChevronsUpDown size={16} />
                            </button>

                            <AnimatePresence>
                                {showDropdown && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                        transition={{ duration: 0.2 }}
                                        className="absolute bottom-full mb-2 left-0 w-full bg-white border border-teal-500 rounded-lg customized-shadow z-20 overflow-hidden"
                                    >
                                        {dropdownOptions.map((option) => (
                                            <button
                                                key={option.value}
                                                onClick={() => handleItemsPerPageChange(option.value)}
                                                className={`w-full px-3 py-2 text-sm text-center hover:bg-teal-50 transition-colors duration-150 ${itemsPerPage === option.value
                                                    ? 'bg-teal-100 text-teal-800 font-semibold'
                                                    : 'font-medium'
                                                    }`}
                                            >
                                                {/* Responsive labels in dropdown */}
                                                <span className="hidden lg:block">{option.label}</span>
                                                <span className="lg:hidden">{option.shortLabel}</span>
                                            </button>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                )}
            </div>

            {/* Edit Modal */}
            <AnimatePresence>
                {isEditModalOpen && (
                    <>
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
                            onClick={() => {
                                setIsEditModalOpen(false);
                                toast.success("Edit Counseling Request Canceled", {
                                    icon: <FaEdit className="text-blue-600 text-lg" />
                                });
                            }}
                        />

                        {/* Modal Content */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            transition={{
                                type: "spring",
                                damping: 25,
                                stiffness: 200,
                                duration: 0.3
                            }}
                            className="fixed inset-0 flex items-start md:items-center justify-center z-50 px-3 mt-5 md:mt-0"
                        >
                            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl border border-teal-100">
                                {/* Header */}
                                <div className="bg-gradient-to-r from-teal-800 to-teal-950 px-4 py-2 lg:p-4">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-white/20 rounded-lg">
                                                <FaEdit className="h-5 w-5 text-white" />
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-semibold text-white">Edit Counseling Request</h3>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => {
                                                setIsEditModalOpen(false);
                                                toast.success("Edit Counseling Request Canceled", {
                                                    icon: <FaEdit className="text-blue-600 text-lg" />
                                                });
                                            }}
                                            className="p-2 hover:bg-white/20 rounded-lg transition-all duration-200 group"
                                        >
                                            <FiX className="h-5 w-5 text-white group-hover:scale-110 transition-transform" />
                                        </button>
                                    </div>
                                </div>

                                {/* Form Content */}
                                <div className="p-4 overflow-y-auto max-h-[calc(90vh-80px)]">
                                    {editingRequest && (
                                        <form onSubmit={handleSubmit} className="space-y-6">
                                            {/* Reason Dropdown */}
                                            <div className="space-y-3">
                                                <label className="block text-sm font-bold text-teal-800 uppercase tracking-wide">
                                                    Counseling Reason
                                                </label>
                                                <div className="relative">
                                                    <button
                                                        type="button"
                                                        onClick={() => setIsReasonOpen(!isReasonOpen)}
                                                        className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left border-2 transition-all duration-200 ${isReasonOpen
                                                            ? 'border-teal-600 ring-1 ring-teal-600 bg-teal-50'
                                                            : 'border-teal-500 hover:border-teal-400 bg-white'
                                                            }`}
                                                    >
                                                        <span className="font-medium">{editingRequest.counselling_reason}</span>
                                                        <motion.div
                                                            animate={{ rotate: isReasonOpen ? 180 : 0 }}
                                                            transition={{ duration: 0.2 }}
                                                        >
                                                            <FiChevronDown className="w-6 h-6 text-teal-700" />
                                                        </motion.div>
                                                    </button>

                                                    <AnimatePresence>
                                                        {isReasonOpen && (
                                                            <motion.ul
                                                                initial={{ opacity: 0, y: -10 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: -10 }}
                                                                transition={{ duration: 0.2 }}
                                                                className="absolute z-10 mt-2 w-full max-h-60 bg-white border-2 border-teal-500 rounded-xl customized-shadow overflow-y-auto"
                                                            >
                                                                {/* Show selected reason FIRST at the top */}
                                                                {reasons
                                                                    .filter(reason => reason === editingRequest.counselling_reason)
                                                                    .map((reason) => (
                                                                        <li
                                                                            key={reason}
                                                                            className="px-4 py-3 cursor-pointer bg-gradient-to-r from-teal-50 to-teal-100 text-teal-900 font-semibold border-b border-teal-200 flex items-center justify-between"
                                                                            onClick={() => {
                                                                                setEditingRequest(prev => ({
                                                                                    ...prev,
                                                                                    counselling_reason: reason
                                                                                }));
                                                                                setIsReasonOpen(false);
                                                                            }}
                                                                        >
                                                                            <span>{reason}</span>
                                                                            <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                                <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                            </span>
                                                                        </li>
                                                                    ))
                                                                }

                                                                {/* Show other reasons AFTER the selected one */}
                                                                {reasons
                                                                    .filter(reason => reason !== editingRequest.counselling_reason)
                                                                    .map((reason) => (
                                                                        <li
                                                                            key={reason}
                                                                            className="px-4 py-3 cursor-pointer hover:bg-teal-50 transition-all duration-150"
                                                                            onClick={() => {
                                                                                setEditingRequest(prev => ({
                                                                                    ...prev,
                                                                                    counselling_reason: reason
                                                                                }));
                                                                                setIsReasonOpen(false);
                                                                            }}
                                                                        >
                                                                            <span>{reason}</span>
                                                                        </li>
                                                                    ))
                                                                }
                                                            </motion.ul>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            </div>

                                            {/* Title Input */}
                                            <div className="space-y-3">
                                                <label className="block text-sm font-bold text-teal-800 uppercase tracking-wide">
                                                    Counseling Title
                                                </label>
                                                <input
                                                    type="text"
                                                    name="counselling_title"
                                                    value={editingRequest.counselling_title}
                                                    onChange={handleInputChange}
                                                    className="w-full px-4 py-3 border-2 border-teal-500 rounded-xl focus:border-teal-600 focus:ring-1 focus:ring-teal-600 focus:outline-none bg-white placeholder-gray-400 transition-colors duration-200"
                                                    placeholder="Enter a descriptive title for your counseling request..."
                                                />
                                            </div>

                                            {/* Details Textarea */}
                                            <div className="space-y-3">
                                                <label className="block text-sm font-bold text-teal-800 uppercase tracking-wide">
                                                    Counseling Details
                                                </label>
                                                <textarea
                                                    name="counselling_details"
                                                    value={editingRequest.counselling_details}
                                                    onChange={handleInputChange}
                                                    rows={isSmallScreen ? 4 : 5}
                                                    className="w-full px-4 py-3 border-2 border-teal-500 rounded-xl focus:border-teal-600 focus:ring-1 focus:ring-teal-600 focus:outline-none bg-white resize-none placeholder-gray-400 transition-colors duration-200"
                                                    placeholder="Provide detailed information about your counseling needs..."
                                                />
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex flex-col sm:flex-row gap-3">
                                                <motion.button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsEditModalOpen(false);
                                                        toast.success("Counseling Request Edit Modal Closed", {
                                                            icon: <FaTimesCircle className="text-red-600 text-lg" />
                                                        });
                                                    }}
                                                    // whileHover={{ scale: 1.02 }}
                                                    whileTap={{ scale: 0.98 }}
                                                    className="flex-1 px-6 py-3 border-2 border-gray-400 font-semibold rounded-xl hover:bg-gray-50 hover:border-gray-500 transition-all duration-200 flex items-center justify-center gap-2"
                                                >
                                                    <FiX className="w-4 h-4" />
                                                    Cancel
                                                </motion.button>

                                                <motion.button
                                                    type="submit"
                                                    whileTap={{ scale: 0.98 }}
                                                    disabled={isSaving}
                                                    className="flex-1 px-6 py-3 bg-gradient-to-bl from-teal-800 to-teal-950 hover:bg-gradient-to-br text-white font-semibold rounded-xl shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                                >
                                                    {isSaving ? (
                                                        <>
                                                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                                            Updating...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <GiCheckMark className="w-4 h-4" />
                                                            Save Changes
                                                        </>
                                                    )}
                                                </motion.button>
                                            </div>
                                        </form>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Detail Modal for Small and Medium Screens */}
            <AnimatePresence>
                {detailModalOpen && selectedHistory && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
                            onClick={() => setDetailModalOpen(false)}
                        />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            transition={{
                                type: "spring",
                                damping: 25,
                                stiffness: 200,
                                duration: 0.3
                            }}
                            className="fixed inset-0 flex items-center justify-center z-50 p-3"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                                {/* Sticky Header */}
                                <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-md transition-all duration-300">
                                    <div className="flex justify-between items-center px-4 py-2">
                                        <h3 className="text-lg md:text-xl font-bold text-teal-800">Request Details</h3>
                                        <button
                                            onClick={() => setDetailModalOpen(false)}
                                            className="flex items-center gap-1 p-1.5 md:px-3 md:py-2 text-sm bg-gradient-to-br from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
                                        >
                                            <FiX size={16} />
                                            <span className="hidden lg:block">Close</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Scrollable Content */}
                                <div className="p-4">
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Student Information</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold">ID:</span> <span className="ml-1">{selectedHistory.student_id}</span></p>
                                                <p><span className="font-semibold">Name:</span> <span className="ml-1">{selectedHistory.student_name}</span></p>
                                                <p><span className="font-semibold">Email:</span> <a href={`mailto:${selectedHistory.student_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                    {selectedHistory.student_email}
                                                </a></p>
                                                <p><span className="font-semibold">Phone:</span> <a href={`tel:${selectedHistory.student_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                    {selectedHistory.student_phone}
                                                </a></p>
                                                <p><span className="font-semibold">Semester:</span> <span className="ml-1">{selectedHistory.student_semester}</span></p>
                                                <p><span className="font-semibold">Department:</span> <span className="ml-1">{selectedHistory.student_department}</span></p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Mentor Information</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold">ID:</span> <span className="ml-1">{selectedHistory.mentor_id}</span></p>
                                                <p><span className="font-semibold">Name:</span> <span className="ml-1">{selectedHistory.mentor_name}</span></p>
                                                <p><span className="font-semibold">Designation:</span> <span className="ml-1">{selectedHistory.mentor_designation}</span></p>
                                                <p><span className="font-semibold">Email:</span> <a href={`mailto:${selectedHistory.mentor_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                    {selectedHistory.mentor_email}
                                                </a></p>
                                                <p><span className="font-semibold">Phone:</span> <a href={`tel:${selectedHistory.mentor_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                    {selectedHistory.mentor_phone}
                                                </a></p>
                                                <p><span className="font-semibold">Department:</span> <span className="ml-1">{selectedHistory.mentor_department}</span></p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Counselling Request Information</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold">Reason:</span> <span className="ml-1">{selectedHistory.counselling_reason}</span></p>
                                                <p><span className="font-semibold">Title:</span> <span className="ml-1">{selectedHistory.counselling_title}</span></p>
                                                <p className="flex items-center">
                                                    <span className="font-semibold">Status:</span>
                                                    <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold shadow-sm ${selectedHistory.status === 'pending'
                                                        ? 'bg-yellow-100 text-yellow-800 border border-yellow-500'
                                                        : 'bg-green-100 text-green-800 border border-green-500'
                                                        }`}>
                                                        {selectedHistory.status === 'pending' ? 'Pending' : 'Completed'}
                                                    </span>
                                                </p>
                                                <p className="mt-2"><span className="font-semibold">Details:</span></p>
                                                <p className="bg-teal-50 shadow p-2 rounded-lg border border-teal-400">{selectedHistory.counselling_details}</p>
                                                <p><span className="font-semibold">Sending Date:</span> <span className="ml-1">{format(new Date(selectedHistory.request_date), "MMM d, yyyy 'at' h:mm a")}</span></p>
                                                {selectedHistory.updated_at && (
                                                    <p><span className="font-semibold">Last Updated:</span> <span className="ml-1">{format(new Date(selectedHistory.updated_at), "MMM d, yyyy 'at' h:mm a")}</span></p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Display mentor's response if available */}
                                        {responsesData[selectedHistory.id] && (
                                            <div className="space-y-2">
                                                <h4 className="font-bold text-teal-800 text-md">Mentor's Response</h4>
                                                <div className="text-sm bg-teal-50 p-3 rounded-lg border border-teal-500 shadow">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <FiMessageSquare className="h-4 w-4 text-teal-600" />
                                                            <span className="font-semibold">Response</span>
                                                        </div>
                                                        {!responsesData[selectedHistory.id].is_read && (
                                                            <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
                                                                New
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="whitespace-pre-wrap font-medium">
                                                        {responsesData[selectedHistory.id].counselling_details}
                                                    </p>
                                                    <p className="text-xs mt-3">
                                                        Responded on: {format(new Date(responsesData[selectedHistory.id].created_at), "MMM d, yyyy 'at' h:mm a")}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}

export default HistoryToMentor;











// // 🔴 Final code (Another Style)
// import React, { useState, useEffect, useContext, useRef } from "react";
// import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
// import { Helmet } from "react-helmet-async";
// import { motion, AnimatePresence } from "framer-motion";
// import { AuthContext } from "../../../../../Providers/AuthProviders";
// import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
// import Swal from "sweetalert2";
// import { FaEdit, FaSearch, FaTimesCircle } from "react-icons/fa";
// import { FiChevronDown, FiMessageSquare, FiX } from "react-icons/fi";
// import { format } from "date-fns";
// import toast from "react-hot-toast";
// import { GiCheckMark } from "react-icons/gi";

// // Utility function to convert UTC to Bangladesh time (UTC+6)
// const convertToBangladeshTime = (utcDate) => {
//     const date = new Date(utcDate);
//     date.setHours(date.getHours() + 6);
//     return date;
// };

// // Format date in Bangladesh time
// const formatBangladeshDate = (dateString) => {
//     return convertToBangladeshTime(dateString).toLocaleDateString('en-US', {
//         year: 'numeric',
//         month: 'short',
//         day: 'numeric'
//     });
// };

// // Format time in Bangladesh time
// const formatBangladeshTime = (dateString) => {
//     return convertToBangladeshTime(dateString).toLocaleTimeString('en-US', {
//         hour: '2-digit',
//         minute: '2-digit',
//         hour12: true
//     });
// };

// const HistoryToMentor = () => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const [searchText, setSearchText] = useState("");
//     const [debouncedSearch, setDebouncedSearch] = useState("");
//     const [isTyping, setIsTyping] = useState(false);
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [isSmallScreen, setIsSmallScreen] = useState(false);
//     const [isEditModalOpen, setIsEditModalOpen] = useState(false);
//     const [editingRequest, setEditingRequest] = useState(null);
//     const [originalRequest, setOriginalRequest] = useState(null);
//     const [localIsUpdating, setLocalIsUpdating] = useState(false);
//     const [isReasonOpen, setIsReasonOpen] = useState(false);
//     const tableRef = useRef(null);

//     const reasons = [
//         "Result",
//         "Registration",
//         "Attendance",
//         "Class Monitoring",
//         "Academic Discussion",
//         "Personal Dialogue",
//         "Motivational Talk",
//         "Career Building",
//         "Payment Due",
//         "Extracurricular Activities",
//         "Others"
//     ];

//     // Check screen size on mount and resize
//     useEffect(() => {
//         const checkScreenSize = () => {
//             setIsSmallScreen(window.innerWidth < 768);
//         };

//         checkScreenSize();
//         window.addEventListener('resize', checkScreenSize);

//         return () => window.removeEventListener('resize', checkScreenSize);
//     }, []);

//     // // Prevent body scrolling when modal is open
//     // useEffect(() => {
//     //     const handleTouchMove = (e) => {
//     //         if (isEditModalOpen) {
//     //             e.preventDefault();
//     //         }
//     //     };

//     //     if (isEditModalOpen) {
//     //         document.body.style.overflow = 'hidden';
//     //         document.addEventListener('touchmove', handleTouchMove, { passive: false });
//     //     } else {
//     //         document.body.style.overflow = 'auto';
//     //         document.removeEventListener('touchmove', handleTouchMove);
//     //     }

//     //     return () => {
//     //         document.body.style.overflow = 'auto';
//     //         document.removeEventListener('touchmove', handleTouchMove);
//     //     };
//     // }, [isEditModalOpen]);

//     // Debounce Effect
//     useEffect(() => {
//         if (searchText) {
//             setIsTyping(true);
//         }

//         const timer = setTimeout(() => {
//             setDebouncedSearch(searchText);
//             setIsTyping(false);
//         }, 400);

//         return () => clearTimeout(timer);
//     }, [searchText]);

//     const { data: histories = [], isLoading, isError } = useQuery({
//         queryKey: ['teacherCounselingHistory', user?.email, debouncedSearch],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/requests-to-mentor-history/${user.email}?search=${debouncedSearch}`);
//             return res.data;
//         },
//         enabled: !!user?.email
//     });

//     // Fetch response data when a row is expanded
//     const { data: responsesData = [] } = useQuery({
//         queryKey: ['counselling-responses', expandedRow],
//         queryFn: async () => {
//             if (!expandedRow) return {};
//             const res = await axiosSecure.get(`/requests-from-mentor/${expandedRow}`);
//             return res.data.reduce((acc, response) => {
//                 acc[response.original_request_id] = response;
//                 return acc;
//             }, {});
//         },
//         enabled: !!expandedRow
//     });

//     // Fetch unread counts for all histories
//     const { data: unreadCounts = {} } = useQuery({
//         queryKey: ['unread-counts', histories.map(h => h.id)],
//         queryFn: async () => {
//             if (histories.length === 0) return {};

//             const responses = await Promise.all(
//                 histories.map(h =>
//                     axiosSecure
//                         .get(`/requests-from-mentor/unread-count-by-request/${h.id}`)
//                         .then(res => [h.id, res.data.unread_count])
//                         .catch(() => [h.id, 0])
//                 )
//             );

//             return Object.fromEntries(responses);
//         },
//         enabled: histories.length > 0,
//         refetchInterval: 5000,
//     });

//     // Mutation to mark response as read
//     const { mutate: markResponseAsRead } = useMutation({
//         mutationFn: async (responseId) => {
//             const res = await axiosSecure.patch(`/requests-from-mentor/${responseId}/read`);
//             return res.data;
//         },
//         onSuccess: () => {
//             // Invalidate and refetch the responses data and unread counts
//             queryClient.invalidateQueries(['counselling-responses']);
//             queryClient.invalidateQueries(['unread-counts']);
//         },
//         onError: (error) => {
//             console.error('Error marking response as read:', error);
//         }
//     });

//     // Update mutation with local state handling
//     const { mutate: updateRequest, isLoading: isUpdating } = useMutation({
//         mutationFn: async (updatedData) => {
//             setLocalIsUpdating(true);
//             Swal.fire({
//                 title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-600">Updating<span class="dot-animate inline-block w-[2ch] text-teal-700 text-left">.</span></span>',
//                 html: 'Please wait while we update your request.',
//                 icon: 'info',
//                 iconColor: '#0d9488',
//                 allowOutsideClick: false,
//                 showConfirmButton: false,
//                 backdrop: `
//                         url("/images/confetti-teal.svg")
//                         rgba(16,185,129,0.1)
//                         no-repeat
//                         center top
//                     `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     htmlContainer: 'text-base',
//                 },
//                 didOpen: () => {
//                     const dotSpan = document.querySelector('.dot-animate');
//                     if (!dotSpan) return;
//                     let dots = 1;
//                     setInterval(() => {
//                         dots = (dots % 3) + 1;
//                         dotSpan.textContent = '.'.repeat(dots);
//                     }, 400);
//                 }
//             });

//             const res = await axiosSecure.patch(`/requests-to-mentor-history/${updatedData.id}`, updatedData);
//             return res.data;
//         },
//         onSuccess: () => {
//             Swal.fire({
//                 title: "Updated!",
//                 text: "Your request has been updated.",
//                 icon: "success",
//                 iconColor: '#0d9488',
//                 showConfirmButton: false,
//                 timer: 1500,
//                 backdrop: `
//                         url("/images/confetti-teal.svg")
//                         rgba(16,185,129,0.1)
//                         no-repeat
//                         center top
//                     `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-teal-600',
//                     htmlContainer: 'text-base',
//                 }
//             });

//             queryClient.invalidateQueries(['teacherCounselingHistory']);
//             setIsEditModalOpen(false);
//         },
//         onError: (error) => {
//             console.error('Update error:', error);
//             Swal.fire({
//                 title: 'Update Failed!',
//                 text: error.response?.data?.message || 'Failed to update the request. Please try again.',
//                 icon: 'error',
//                 iconColor: '#d33',
//                 confirmButtonColor: '#d33',
//                 confirmButtonText: 'OK',
//                 backdrop: `
//                         url("/images/confetti-teal.svg")
//                         rgba(248,113,113,0.1)
//                         no-repeat
//                         center top
//                     `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                                 bg-red-600 text-white font-medium py-2 px-4 rounded-md
//                                 shadow-md hover:shadow-lg transition-all duration-300
//                             `,
//                 }
//             });
//         },
//         onSettled: () => {
//             setLocalIsUpdating(false);
//         }
//     });

//     // Combine both loading states
//     const isSaving = localIsUpdating || isUpdating;

//     const handleSearchChange = (e) => {
//         setSearchText(e.target.value);
//     };

//     const toggleRowExpansion = (id, e) => {
//         // If expanding a row and there's a response that's unread, mark it as read
//         if (expandedRow !== id && responsesData[id] && !responsesData[id].is_read) {
//             markResponseAsRead(responsesData[id].id);
//         }
//         setExpandedRow(expandedRow === id ? null : id);
//     };

//     // Effect to automatically mark response as read when expanded row has unread response
//     useEffect(() => {
//         if (expandedRow && responsesData[expandedRow] && !responsesData[expandedRow].is_read) {
//             markResponseAsRead(responsesData[expandedRow].id);
//         }
//     }, [expandedRow, responsesData, markResponseAsRead]);

//     const handleEditClick = (request) => {
//         setEditingRequest({ ...request });
//         setOriginalRequest({ ...request });
//         setIsEditModalOpen(true);
//     };

//     const handleInputChange = (e) => {
//         const { name, value } = e.target;
//         setEditingRequest(prev => ({
//             ...prev,
//             [name]: value
//         }));
//     };

//     const hasChanges = () => {
//         if (!originalRequest || !editingRequest) return false;
//         return (
//             originalRequest.counselling_reason !== editingRequest.counselling_reason ||
//             originalRequest.counselling_title !== editingRequest.counselling_title ||
//             originalRequest.counselling_details !== editingRequest.counselling_details
//         );
//     };

//     const handleSubmit = (e) => {
//         e.preventDefault();

//         if (!hasChanges()) {
//             Swal.fire({
//                 title: 'No Changes Made',
//                 text: 'You have not made any changes to the request.',
//                 icon: 'info',
//                 iconColor: '#d97706',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-amber-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                         bg-gradient-to-r from-amber-500 to-amber-700
//                         text-white font-medium py-2 px-5 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30'
//                 },
//                 backdrop: `
//                     rgba(251,191,36,0.1)
//                     center top
//                     no-repeat
//                     `,
//                 buttonsStyling: false
//             });
//             return;
//         }

//         Swal.fire({
//             title: 'Confirm Update',
//             text: 'Are you sure you want to update this counseling request?',
//             icon: 'question',
//             iconColor: '#0d9488',
//             showCancelButton: true,
//             confirmButtonColor: '#0d9488',
//             cancelButtonColor: '#d33',
//             confirmButtonText: 'Yes, update it!',
//             backdrop: `
//                 rgba(16,185,129,0.1)
//                 url("/images/confetti-teal.svg")
//                 center top
//                 no-repeat
//             `,
//             customClass: {
//                 popup: 'rounded-2xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-teal-600',
//                 htmlContainer: 'text-base',
//                 confirmButton: `
//                     bg-gradient-to-r from-teal-600 to-teal-500
//                     text-white font-medium py-2 px-4 rounded-lg
//                     shadow-md hover:shadow-lg transition-all duration-300
//                     focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-opacity-50
//                 `,
//                 cancelButton: `
//                     py-2 px-4 rounded-lg p-1 transition-colors
//                 `
//             },
//         }).then((result) => {
//             if (result.isConfirmed) {
//                 updateRequest(editingRequest);
//             }
//         });
//     };

//     if (isError) {
//         return (
//             <div className="flex justify-center items-center min-h-screen">
//                 <p className="text-red-500">Failed to load counseling history. Please try again later.</p>
//             </div>
//         );
//     }

//     return (
//         <div className="pt-20 pb-8 min-h-screen">
//             <Helmet>
//                 <title>List of Counseling Request To Mentor | Counselling Request To Mentor | Smart Mentoring System</title>
//             </Helmet>

//             <div className="px-3">
//                 <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                     <div className="flex items-center gap-3">
//                         <div className="h-7 w-1 bg-teal-800 rounded-full"></div>
//                         <h3 className="text-xl font-bold text-teal-800">
//                             List of Counseling Request To Mentor
//                         </h3>
//                     </div>

//                     {/* Search Box */}
//                     <div className="w-full md:w-5/12 lg:w-3/12">
//                         <div className="relative w-full">
//                             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                 <FaSearch className="text-gray-600" />
//                             </div>
//                             <input
//                                 type="text"
//                                 value={searchText}
//                                 onChange={handleSearchChange}
//                                 placeholder="Search name, ID or semesters..."
//                                 className="w-full pl-10 pr-4 py-2 border border-gray-500 rounded-lg placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-700 focus:border-teal-700"
//                             />
//                         </div>
//                     </div>
//                 </div>

//                 {/* Table */}
//                 <div className="w-full mx-auto overflow-x-auto max-h-[700px] relative" ref={tableRef}>
//                     <table className="w-full text-sm text-left border border-gray-200 whitespace-nowrap">
//                         <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white font-bold tracking-wider uppercase sticky top-0 z-10">
//                             <tr>
//                                 <th className="px-3 py-3 border-b">ID</th>
//                                 <th className="px-3 py-3 border-b">Name</th>
//                                 <th className="px-3 py-3 border-b">Email</th>
//                                 <th className="px-3 py-3 border-b">Phone</th>
//                                 {/* <th className="px-3 py-3 border-b">Department</th> */}
//                                 {/* <th className="px-3 py-3 border-b">Semester</th> */}
//                                 <th className="px-3 py-3 border-b">Reason</th>
//                                 <th className="px-3 py-3 border-b">Status</th>
//                                 <th className="px-3 py-3 text-center border-b">Action</th>
//                             </tr>
//                         </thead>
//                         <tbody>
//                             {(isLoading || isTyping) ? (
//                                 <tr>
//                                     <td colSpan="10" className="text-center py-32">
//                                         <div className="flex flex-col justify-center items-center gap-3">
//                                             <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
//                                             {/* <span className="ml-3">Searching...</span> */}
//                                         </div>
//                                     </td>
//                                 </tr>
//                             ) : histories.length > 0 ? (
//                                 histories.map((history) => (
//                                     <React.Fragment key={history.id}>
//                                         <tr
//                                             className={`cursor-pointer ${expandedRow === history.id
//                                                 ? 'bg-teal-50 border-l-4 border-teal-700'
//                                                 : `bg-white hover:bg-teal-50 ${unreadCounts[history.id] > 0
//                                                     ? 'border-l-4 border-red-600 shadow-md'
//                                                     : 'border-l'}`
//                                                 }`}
//                                             onClick={(e) => toggleRowExpansion(history.id, e)}
//                                         >
//                                             <td className="px-3 py-3 border-b font-semibold text-teal-800">{history.student_id}</td>
//                                             <td className="px-3 py-3 border-b font-medium">{history.student_name}</td>
//                                             <td className="px-3 py-3 border-b">{history.student_email}</td>
//                                             <td className="px-3 py-3 border-b">{history.student_phone}</td>
//                                             {/* <td className="px-3 py-3 border-b">{history.student_department}</td> */}
//                                             {/* <td className="px-3 py-3 border-b">
//                                                 <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">
//                                                     {history.student_semester}
//                                                 </span>
//                                             </td> */}
//                                             <td className="px-3 py-3 border-b font-semibold">{history.counselling_reason}</td>
//                                             <td className="px-3 py-3 border-b">
//                                                 {history.status === 'pending' && (
//                                                     <span className="px-2 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800">
//                                                         Pending
//                                                     </span>
//                                                 )}
//                                                 {history.status === 'approved' && (
//                                                     <div className="relative inline-flex items-center">
//                                                         {/* Status badge */}
//                                                         <span
//                                                             className={`px-2 py-1 rounded-full text-xs font-bold ${unreadCounts[history.id] > 0
//                                                                 ? "bg-green-100 ring-1 ring-green-300"
//                                                                 : "bg-green-100"
//                                                                 } text-green-800`}
//                                                         >
//                                                             Completed
//                                                         </span>
//                                                         {unreadCounts[history.id] > 0 && (
//                                                             <div className="absolute -top-1 -right-1 flex items-center justify-center">
//                                                                 {/* Ping animation */}
//                                                                 <span className="absolute w-4 h-4 bg-red-500 rounded-full opacity-75 animate-ping"></span>
//                                                                 {/* Actual unread indicator dot */}
//                                                                 <motion.span
//                                                                     initial={{ scale: 0 }}
//                                                                     animate={{ scale: 1 }}
//                                                                     className="relative w-3 h-3 bg-red-600 rounded-full shadow-lg"
//                                                                     title={`${unreadCounts[history.id]} unread response${unreadCounts[history.id] > 1 ? "s" : ""
//                                                                         }`}
//                                                                 />
//                                                             </div>
//                                                         )}
//                                                     </div>
//                                                 )}
//                                             </td>
//                                             <td className="px-3 py-1 text-center border-b">
//                                                 <button
//                                                     onClick={(e) => {
//                                                         e.stopPropagation();
//                                                         handleEditClick(history);
//                                                     }}
//                                                     className={`px-3 py-2 text-white font-medium rounded-md transition-colors duration-200 ${history.status === 'approved'
//                                                         ? 'bg-gray-400 cursor-not-allowed'
//                                                         : 'bg-teal-800 hover:bg-teal-700'
//                                                         }`}
//                                                     disabled={history.status === 'approved'}
//                                                 >
//                                                     <FaEdit />
//                                                 </button>
//                                             </td>
//                                         </tr>

//                                         {expandedRow === history.id && (
//                                             <tr className="bg-teal-50">
//                                                 <td
//                                                     colSpan={isSmallScreen ? "4" : "9"}
//                                                     className="px-3 py-3 border"
//                                                 >
//                                                     <motion.div
//                                                         initial={{ opacity: 0, height: 0 }}
//                                                         animate={{ opacity: 1, height: 'auto' }}
//                                                         transition={{ duration: 0.2 }}
//                                                         className="overflow-hidden"
//                                                     >
//                                                         <motion.div
//                                                             initial={{ opacity: 0, height: 0 }}
//                                                             animate={{ opacity: 1, height: 'auto' }}
//                                                             transition={{ duration: 0.2 }}
//                                                             className="overflow-hidden"
//                                                         >
//                                                             <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
//                                                                     <div className="space-y-1">
//                                                                         <h4 className="font-bold text-teal-800">Student's Information:</h4>
//                                                                         <p><span className="font-semibold">ID:</span> {history.student_id}</p>
//                                                                         <p><span className="font-semibold">Name:</span> {history.student_name}</p>
//                                                                         <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.student_email}`} className="text-blue-700 hover:underline">
//                                                                             {history.student_email}
//                                                                         </a></p>
//                                                                         <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.student_email}`} className="text-blue-700 hover:underline">
//                                                                             {history.student_phone}
//                                                                         </a></p>
//                                                                         <p><span className="font-semibold">Semester:</span> {history.student_semester}</p>
//                                                                         <p><span className="font-semibold">Department:</span> {history.student_department}</p>
//                                                                     </div>
//                                                                     <div className="space-y-1">
//                                                                         <h4 className="font-bold text-teal-800">Mentor's Information:</h4>
//                                                                         <p><span className="font-semibold">ID:</span> {history.mentor_id}</p>
//                                                                         <p><span className="font-semibold">Name:</span> {history.mentor_name}</p>
//                                                                         <p><span className="font-semibold">Designation:</span> {history.mentor_designation}</p>
//                                                                         <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.mentor_email}`} className="text-blue-700 hover:underline">
//                                                                             {history.mentor_email}
//                                                                         </a></p>
//                                                                         <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.mentor_phone}`} className="text-blue-700 hover:underline">
//                                                                             {history.mentor_phone}
//                                                                         </a></p>
//                                                                         <p><span className="font-semibold">Department:</span> {history.mentor_department}</p>
//                                                                     </div>
//                                                                     <div className="space-y-1">
//                                                                         <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
//                                                                         <p><span className="font-semibold">Reason:</span> {history.counselling_reason}</p>
//                                                                         <p><span className="font-semibold">Title:</span> {history.counselling_title}</p>
//                                                                         <p><span className="font-semibold">Details:</span> {history.counselling_details}</p>
//                                                                         {/* <p><span className="font-semibold">Request Date & Time:</span> {formatBangladeshDate(history.request_date)} at {formatBangladeshTime(history.request_date)}</p> */}
//                                                                         <p><span className="font-semibold">Request Date & Time:</span> {format(new Date(history.request_date), 'MMM d, yyyy - h:mm a')}</p>
//                                                                         {history.updated_at && (
//                                                                             // <p><span className="font-semibold">Last Updated:</span> {formatBangladeshDate(history.updated_at)} at {formatBangladeshTime(history.updated_at)}</p>
//                                                                             <p><span className="font-semibold">Last Updated:</span> {format(new Date(history.updated_at), 'MMM d, yyyy - h:mm a')}</p>
//                                                                         )}
//                                                                     </div>
//                                                                 </div>

//                                                                 {/* Display mentor's response if available */}
//                                                                 {responsesData[history.id] && (
//                                                                     <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
//                                                                         <div className="flex items-center justify-between mb-3">
//                                                                             <h4 className="font-bold text-teal-800">Mentor's Response:</h4>
//                                                                             <div className="flex items-center gap-2">
//                                                                                 {!responsesData[history.id].is_read && (
//                                                                                     <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
//                                                                                         New
//                                                                                     </span>
//                                                                                 )}
//                                                                                 {/* {unreadCounts[history.id] > 0 && (
//                                                                                     <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 font-semibold">
//                                                                                         {unreadCounts[history.id]} unread
//                                                                                     </span>
//                                                                                 )} */}
//                                                                             </div>
//                                                                         </div>
//                                                                         <div className="flex items-start space-x-2">
//                                                                             <div className="flex-shrink-0">
//                                                                                 <FiMessageSquare className="h-5 w-5 text-teal-600" />
//                                                                             </div>
//                                                                             <div className="flex-1 min-w-0">
//                                                                                 <p className="whitespace-pre-wrap font-medium">
//                                                                                     {responsesData[history.id].counselling_details}
//                                                                                 </p>
//                                                                                 <p className="text-xs mt-2">
//                                                                                     {/* Responded on: {formatBangladeshDate(responsesData[history.id].created_at)} at {formatBangladeshTime(responsesData[history.id].created_at)} */}
//                                                                                     Responded on: {format(new Date(responsesData[history.id].created_at), "MMM d, yyyy 'at' h:mm a")}
//                                                                                 </p>
//                                                                             </div>
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </div>
//                                                         </motion.div>
//                                                     </motion.div>
//                                                 </td>
//                                             </tr>
//                                         )}
//                                     </React.Fragment>
//                                 ))
//                             ) : (
//                                 <tr>
//                                     <td colSpan="10" className="text-base text-center py-8">
//                                         No counseling history found.
//                                     </td>
//                                 </tr>
//                             )}
//                         </tbody>
//                     </table>
//                 </div>
//             </div>

//             {/* Edit Modal */}
//             <AnimatePresence>
//                 {isEditModalOpen && (
//                     <motion.div
//                         initial={{ opacity: 0 }}
//                         animate={{ opacity: 1 }}
//                         exit={{ opacity: 0 }}
//                         transition={{ duration: 0.2 }}
//                         className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-start md:items-center justify-center z-50 p-3"
//                     >
//                         <motion.div
//                             initial={{ opacity: 0, scale: 0.95, y: isSmallScreen ? -50 : 0 }}
//                             animate={{ opacity: 1, scale: 1, y: 0 }}
//                             exit={{ opacity: 0, scale: 0.95, y: isSmallScreen ? -50 : 0 }}
//                             transition={{ type: "spring", damping: 25, stiffness: 200 }}
//                             className="bg-white/90 backdrop-blur-lg border border-teal-100 shadow-2xl rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto mt-4 md:mt-0"
//                         >
//                             <div className="p-4 md:p-6 overflow-hidden">
//                                 <div className="flex justify-between items-center mb-3">
//                                     <h3 className="text-lg md:text-xl text-teal-800 font-semibold">Edit Counseling Request</h3>
//                                     <button
//                                         onClick={() => {
//                                             setIsEditModalOpen(false);
//                                             toast.success("Edit Counseling Request Canceled", {
//                                                 icon: <FaEdit className="text-blue-600 text-lg" />
//                                             });
//                                         }}
//                                         className="p-1 hover:bg-gray-300 rounded-full transition hover:scale-110"
//                                     >
//                                         <FiX className="h-5 w-5" />
//                                     </button>
//                                 </div>

//                                 {editingRequest && (
//                                     <form onSubmit={handleSubmit}>
//                                         <div className="grid grid-cols-1 gap-3 md:gap-5">
//                                             <div className="relative">
//                                                 <label className="block font-medium mb-1">Reason</label>
//                                                 <div className="relative">
//                                                     <button
//                                                         type="button"
//                                                         onClick={() => setIsReasonOpen(!isReasonOpen)}
//                                                         className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-left border
//                                         ${isReasonOpen ? 'border-teal-600 ring-1 ring-teal-500'
//                                                                 : 'border-teal-600'} ${editingRequest ? 'bg-white'
//                                                                     : 'bg-white'} transition-all duration-200
//                                             `}
//                                                     >
//                                                         <span>{editingRequest.counselling_reason}</span>
//                                                         <motion.div
//                                                             animate={{ rotate: isReasonOpen ? 180 : 0 }}
//                                                             transition={{ duration: 0.2 }}
//                                                         >
//                                                             <FiChevronDown className="w-6 h-6" />
//                                                         </motion.div>
//                                                     </button>

//                                                     <AnimatePresence>
//                                                         {isReasonOpen && (
//                                                             <motion.ul
//                                                                 initial={{ opacity: 0, y: -10 }}
//                                                                 animate={{ opacity: 1, y: 0 }}
//                                                                 exit={{ opacity: 0, y: -10 }}
//                                                                 transition={{ duration: 0.2 }}
//                                                                 className="absolute z-10 mt-1 w-full h-52 bg-white border border-teal-600 rounded-lg customized-shadow overflow-y-auto"
//                                                             >
//                                                                 {/* Show selected reason first */}
//                                                                 {reasons
//                                                                     .filter(reason => reason === editingRequest.counselling_reason)
//                                                                     .map((reason) => (
//                                                                         <li
//                                                                             key={reason}
//                                                                             className="px-4 py-2 cursor-pointer bg-teal-50 text-teal-900 font-semibold hover:bg-teal-100 flex items-center justify-between"
//                                                                             onClick={() => {
//                                                                                 setEditingRequest(prev => ({
//                                                                                     ...prev,
//                                                                                     counselling_reason: reason
//                                                                                 }));
//                                                                                 setIsReasonOpen(false);
//                                                                             }}
//                                                                         >
//                                                                             <span className="flex-grow">{reason}</span>
//                                                                             {reason === reason && (
//                                                                                 <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                                                                                     <GiCheckMark className="h-4 w-4 text-teal-600" />
//                                                                                 </span>
//                                                                             )}
//                                                                         </li>
//                                                                     ))
//                                                                 }

//                                                                 {/* Show other reasons */}
//                                                                 {reasons
//                                                                     .filter(reason => reason !== editingRequest.counselling_reason)
//                                                                     .map((reason) => (
//                                                                         <li
//                                                                             key={reason}
//                                                                             className="px-4 py-2 cursor-pointer hover:bg-teal-50/80 hover:font-semibold"
//                                                                             onClick={() => {
//                                                                                 setEditingRequest(prev => ({
//                                                                                     ...prev,
//                                                                                     counselling_reason: reason
//                                                                                 }));
//                                                                                 setIsReasonOpen(false);
//                                                                             }}
//                                                                         >
//                                                                             {reason}
//                                                                         </li>
//                                                                     ))
//                                                                 }
//                                                             </motion.ul>
//                                                         )}
//                                                     </AnimatePresence>
//                                                 </div>
//                                             </div>

//                                             <div>
//                                                 <label className="block font-medium mb-1">Title</label>
//                                                 <input
//                                                     type="text"
//                                                     name="counselling_title"
//                                                     value={editingRequest.counselling_title}
//                                                     onChange={handleInputChange}
//                                                     className="w-full px-4 py-2 border border-teal-600 rounded-lg focus:ring-1 focus:ring-teal-500 focus:outline-none focus:shadow-md bg-white"
//                                                 />
//                                             </div>

//                                             <div>
//                                                 <label className="block font-medium mb-1">Details</label>
//                                                 <textarea
//                                                     name="counselling_details"
//                                                     value={editingRequest.counselling_details}
//                                                     onChange={handleInputChange}
//                                                     rows={isSmallScreen ? "3" : "4"}
//                                                     className="w-full px-4 py-2 border border-teal-600 rounded-lg focus:ring-1 focus:ring-teal-500 focus:outline-none focus:shadow-md bg-white resize-none"
//                                                 />
//                                             </div>
//                                         </div>

//                                         <div className="flex justify-between items-center space-x-4 mt-5 text-sm md:text-base font-medium">
//                                             <motion.button
//                                                 type="button"
//                                                 onClick={() => {
//                                                     setIsEditModalOpen(false);
//                                                     toast.success("Counseling Request Edit Modal Closed", {
//                                                         icon: <FaTimesCircle className="text-red-600 text-lg" />
//                                                     });
//                                                 }}
//                                                 whileHover={{ scale: 1.02 }}
//                                                 whileTap={{ scale: 0.97 }}
//                                                 className="px-4 py-2 border border-gray-500 rounded-lg hover:bg-gray-50"
//                                             >
//                                                 Cancel
//                                             </motion.button>

//                                             <motion.button
//                                                 type="submit"
//                                                 whileHover={{ scale: 1.02 }}
//                                                 whileTap={{ scale: 0.97 }}
//                                                 disabled={isSaving}
//                                                 className="px-4 py-2 bg-gradient-to-r from-teal-700 via-teal-800 to-teal-900 hover:bg-gradient-to-br text-sm text-white font-semibold rounded-lg disabled:opacity-50"
//                                             >
//                                                 {isSaving ? (
//                                                     <>
//                                                         <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                             <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                                                             <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
//                                                         </svg>
//                                                         Processing...
//                                                     </>
//                                                 ) : (
//                                                     "Save Changes"
//                                                 )}
//                                             </motion.button>
//                                         </div>
//                                     </form>
//                                 )}
//                             </div>
//                         </motion.div>
//                     </motion.div>
//                 )}
//             </AnimatePresence>
//         </div>
//     );
// }

// export default HistoryToMentor;
