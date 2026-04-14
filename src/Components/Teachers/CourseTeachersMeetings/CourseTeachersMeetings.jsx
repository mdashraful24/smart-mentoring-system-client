import { Helmet } from "react-helmet-async";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState, useEffect, useRef, useMemo } from "react";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { FaSearch, FaDownload, FaTimes } from "react-icons/fa";
import { showAlert } from "../../../Utilities/alertConfig";
import { ArrowUpDown, ChevronLeft, ChevronRight, ChevronsUpDown, MoreHorizontal, X } from "lucide-react";
import SearchBar from "../../../Shared/SearchBar/SearchBar";

const CourseTeachersMeetings = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();

    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);
    const [isSmallScreen, setIsSmallScreen] = useState(false);
    const [isMediumScreen, setIsMediumScreen] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(new Set());
    const [animatingRows, setAnimatingRows] = useState(new Set());
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedMeeting, setSelectedMeeting] = useState(null);
    const [statusFilter, setStatusFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(12);
    const [showDropdown, setShowDropdown] = useState(false);
    const tableContainerRef = useRef(null);
    const rowRefs = useRef({});
    const dropdownRef = useRef(null);

    // Check screen size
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

    // Disable background scroll when modal is open
    useEffect(() => {
        if (detailModalOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [detailModalOpen]);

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

    // Scroll to expanded row within table container
    useEffect(() => {
        if (expandedRow && rowRefs.current[expandedRow] && tableContainerRef.current) {
            const rowElement = rowRefs.current[expandedRow];
            const container = tableContainerRef.current;

            setTimeout(() => {
                const rowTop = rowElement.offsetTop;
                const rowHeight = rowElement.offsetHeight;
                const containerHeight = container.clientHeight;

                const targetScroll = rowTop - 20;
                const expandedContentHeight = 300;
                const totalRowHeight = rowHeight + expandedContentHeight;

                if (rowTop + totalRowHeight > container.scrollTop + containerHeight) {
                    const adjustedScroll = rowTop + totalRowHeight - containerHeight + 20;
                    container.scrollTo({
                        top: adjustedScroll,
                        behavior: 'smooth'
                    });
                } else {
                    container.scrollTo({
                        top: targetScroll,
                        behavior: 'smooth'
                    });
                }
            }, 150);
        }
    }, [expandedRow]);

    // Reset to first page when items per page changes
    useEffect(() => {
        setCurrentPage(1);
    }, [itemsPerPage]);

    // Reset to first page when status filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [statusFilter]);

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
        setUpdatingStatus(prev => new Set(prev).add(meetingId));

        try {
            const result = await axiosSecure.patch(`/course-teacher-meetings/${meetingId}/status`, {
                status: newStatus
            });

            if (result.data) {
                queryClient.invalidateQueries(['courseTeacherMeetings', user?.user_id]);
            }
        } catch (error) {
            console.error("Error updating meeting status:", error);
            showAlert.error(
                "Update Failed",
                error.response?.data?.message || "Failed to update meeting status. Please try again."
            );
        } finally {
            setUpdatingStatus(prev => {
                const newSet = new Set(prev);
                newSet.delete(meetingId);
                return newSet;
            });
        }
    };

    // Get available statuses from current data
    const availableStatuses = useMemo(() => {
        const statusSet = new Set(meetings.map(meeting => meeting.status));
        const existingStatuses = Array.from(statusSet);

        const desiredOrder = ['pending', 'accepted', 'rejected', 'completed'];
        const orderedStatuses = desiredOrder.filter(status =>
            existingStatuses.includes(status)
        );

        return ['all', ...orderedStatuses];
    }, [meetings]);

    // Handle row expansion with status update
    const toggleRowExpansion = async (meeting, e) => {
        if (e.target.closest('.no-expand')) {
            return;
        }

        // On small and medium screens, open modal instead of expanding row
        if (isSmallScreen || isMediumScreen) {
            setSelectedMeeting(meeting);
            setDetailModalOpen(true);

            // Auto-update status to "accepted" if it's "pending"
            if (meeting && meeting.status === 'pending') {
                await updateMeetingStatus(meeting.id, 'accepted');
            }
            return;
        }

        // On larger screens, use the normal expand behavior
        const newExpandedRow = expandedRow === meeting.id ? null : meeting.id;
        setExpandedRow(newExpandedRow);

        if (newExpandedRow === meeting.id) {
            setAnimatingRows(prev => new Set(prev).add(meeting.id));

            // Auto-update status to "accepted" if it's "pending"
            if (meeting && meeting.status === 'pending') {
                setTimeout(async () => {
                    await updateMeetingStatus(meeting.id, 'accepted');
                    setAnimatingRows(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(meeting.id);
                        return newSet;
                    });
                }, 300);
            } else {
                setTimeout(() => {
                    setAnimatingRows(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(meeting.id);
                        return newSet;
                    });
                }, 300);
            }
        } else {
            setAnimatingRows(prev => {
                const newSet = new Set(prev);
                newSet.delete(meeting.id);
                return newSet;
            });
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
            if (meeting.course_code?.toLowerCase().includes(searchLower)) return true;
            if (meeting.course_title?.toLowerCase().includes(searchLower)) return true;
            if (meeting.student_id?.toLowerCase().includes(searchLower)) return true;
            if (meeting.student_name?.toLowerCase().includes(searchLower)) return true;
            if (meeting.student_semester?.toLowerCase().includes(searchLower)) return true;
            if (meeting.reason?.toLowerCase().includes(searchLower)) return true;
            return false;
        });
    };

    // Filter meetings based on search term and status filter
    const filteredMeetings = filterMeetings(meetings, searchTerm).filter(meeting =>
        statusFilter === 'all' || meeting.status === statusFilter
    );

    // Pagination calculations
    const totalItems = filteredMeetings.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    // Get current page items
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredMeetings.slice(indexOfFirstItem, indexOfLastItem);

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

    // Custom dropdown options
    const dropdownOptions = [
        { value: 10, label: '10 rows', shortLabel: '10' },
        { value: 20, label: '20 rows', shortLabel: '20' },
        { value: 30, label: '30 rows', shortLabel: '30' },
        { value: 50, label: '50 rows', shortLabel: '50' }
    ];

    // Get status badge configuration
    const getStatusBadgeConfig = (status) => {
        const statusConfig = {
            pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-400', label: 'Pending' },
            accepted: { color: 'bg-green-100 text-green-800 border-green-400', label: 'Accepted' },
            rejected: { color: 'bg-red-100 text-red-800 border-red-400', label: 'Rejected' },
            completed: { color: 'bg-blue-100 text-blue-800 border-blue-400', label: 'Completed' }
        };
        return statusConfig[status] || statusConfig.pending;
    };

    // Get status badge component
    const getStatusBadge = (status) => {
        const config = getStatusBadgeConfig(status);
        return (
            <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${config.color}`}>
                {config.label}
            </span>
        );
    };

    // Handle status header click
    const handleStatusHeaderClick = () => {
        if (availableStatuses.length <= 1) return;

        const currentIndex = availableStatuses.indexOf(statusFilter);
        const nextIndex = (currentIndex + 1) % availableStatuses.length;
        setStatusFilter(availableStatuses[nextIndex]);
    };

    // Get status filter display text
    const getStatusFilterText = () => {
        if (statusFilter === 'all') return 'All Statuses';
        const statusConfig = {
            pending: 'Pending Only',
            accepted: 'Accepted Only',
            rejected: 'Rejected Only',
            completed: 'Completed Only'
        };
        return statusConfig[statusFilter] || statusFilter;
    };

    // Get status header styles
    const getStatusHeaderConfig = () => {
        const statusConfig = {
            all: { textColor: 'text-white', borderColor: 'border-transparent' },
            pending: { textColor: 'text-yellow-300', borderColor: 'border-yellow-400' },
            accepted: { textColor: 'text-green-300', borderColor: 'border-green-400' },
            rejected: { textColor: 'text-red-300', borderColor: 'border-red-400' },
            completed: { textColor: 'text-blue-300', borderColor: 'border-blue-400' }
        };
        return statusConfig[statusFilter] || statusConfig.all;
    };

    const statusHeaderConfig = getStatusHeaderConfig();

    return (
        <div className="pt-20 pb-8 min-h-screen">
            <Helmet>
                <title>Course Teachers Meetings | Smart Mentoring System</title>
            </Helmet>

            <div className="px-3 lg:px-4">
                <div className="bg-white rounded-xl customized-shadow border border-gray-200 p-4 self-start">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-800 rounded-full"></div>
                            <h3 className="text-xl text-teal-800 font-bold">
                                List of Mentor Meetings with Me
                            </h3>
                        </div>

                        {/* Search Box */}
                        <SearchBar
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search by id, name or course"
                            width="w-full md:w-64"
                            focusWidth="w-full md:w-[20rem]"
                        />

                        {/* <div className="w-full md:max-w-xs">
                            <div className="relative w-full">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <FaSearch className="text-gray-600" />
                                </div>
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Search by id, name or course..."
                                    className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-black focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                                />
                                {searchTerm && (
                                    <motion.button
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        onClick={() => setSearchTerm("")}
                                        className="absolute inset-y-0 right-0 pr-3 flex items-center no-expand"
                                    >
                                        <FaTimes className="text-gray-600" />
                                    </motion.button>
                                )}
                            </div>
                        </div> */}
                    </div>

                    {meetingsLoading ? (
                        <div className="flex justify-center items-center py-40">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                        </div>
                    ) : isError ? (
                        <div className="text-center py-10 text-red-600">
                            <p>Error loading meetings</p>
                        </div>
                    ) : filteredMeetings.length === 0 ? (
                        <div className="text-center py-5">
                            <svg className="mx-auto h-12 w-12 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium">
                                {searchTerm || statusFilter !== 'all'
                                    ? "No meetings match your search"
                                    : "No meeting requests yet"}
                            </h4>
                            <p className="mt-1">
                                {searchTerm || statusFilter !== 'all'
                                    ? "Try adjusting your search or filter"
                                    : "Students will appear here when they request meetings with you"}
                            </p>
                            {(searchTerm || statusFilter !== 'all') && (
                                <button
                                    onClick={() => {
                                        setSearchTerm("");
                                        setStatusFilter('all');
                                    }}
                                    className="mt-4 px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br text-white font-semibold rounded-lg hover:bg-teal-700"
                                >
                                    Clear All
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                {/* Table Container with independent scroll */}
                                <div
                                    className="max-h-[75vh] lg:max-h-[71vh] overflow-y-auto"
                                    ref={tableContainerRef}
                                >
                                    <table className="min-w-full text-sm border border-gray-200">
                                        <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider whitespace-nowrap sticky -top-[1px] z-10">
                                            <tr>
                                                <th className="px-6 py-3">SL</th>
                                                <th className="px-6 py-3">Student ID</th>
                                                <th className="px-6 py-3">Student Name</th>
                                                <th className="px-6 py-3">Course Code</th>
                                                <th className="px-6 py-3">Course Title</th>
                                                <th className="px-6 py-3">Reason Title</th>
                                                <th className="px-6 py-3 text-center">Sending Date</th>
                                                <th
                                                    className={`px-6 py-3 text-center ${availableStatuses.length > 1 ? 'cursor-pointer hover:bg-teal-900 transition-colors duration-200 group relative' : ''}`}
                                                    onClick={availableStatuses.length > 1 ? handleStatusHeaderClick : undefined}
                                                    title={availableStatuses.length > 1 ? `${getStatusFilterText()}` : 'No other statuses available'}
                                                >
                                                    <div className={`flex items-center justify-center gap-1 transition-all duration-200 ${statusHeaderConfig.textColor} ${availableStatuses.length <= 1 ? 'opacity-70' : ''}`}>
                                                        <span>Status</span>
                                                        {availableStatuses.length > 1 && <ArrowUpDown size={16} />}
                                                    </div>
                                                    {statusFilter !== 'all' && (
                                                        <div className={`absolute bottom-0 left-0 w-full h-1 ${statusHeaderConfig.borderColor}`}></div>
                                                    )}
                                                    {availableStatuses.length <= 1 && (
                                                        <div className="absolute bottom-0 left-0 w-full h-1 bg-gray-400"></div>
                                                    )}
                                                </th>
                                                <th className="px-6 py-3">Attachment</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                            {currentItems.map((meeting, index) => {
                                                const isUpdating = updatingStatus.has(meeting.id);
                                                const isAnimating = animatingRows.has(meeting.id);

                                                return (
                                                    <React.Fragment key={meeting.id}>
                                                        <tr
                                                            ref={el => rowRefs.current[meeting.id] = el}
                                                            className={`cursor-pointer whitespace-nowrap transition-colors duration-200 ${expandedRow === meeting.id
                                                                ? 'bg-teal-50'
                                                                : 'bg-white hover:bg-teal-50'
                                                                } ${meeting.status === 'pending' && expandedRow !== meeting.id ? 'border-l-4 border-red-600' : ''}`}
                                                            onClick={(e) => toggleRowExpansion(meeting, e)}
                                                        >
                                                            <td
                                                                className={`px-6 py-3 ${expandedRow === meeting.id
                                                                    ? 'border-l-4 border-teal-800'
                                                                    : meeting.status === 'pending'
                                                                        ? 'border-l-4 border-red-600'
                                                                        : ''
                                                                    }`}
                                                            >
                                                                {indexOfFirstItem + index + 1}
                                                            </td>
                                                            <td className="px-6 py-3 text-teal-800 font-bold">{meeting.student_id}</td>
                                                            <td className="px-6 py-3">{meeting.student_name}</td>
                                                            <td className="px-6 py-3">{meeting.course_code || 'N/A'}</td>
                                                            <td className="px-6 py-3 font-medium">{meeting.course_title || 'N/A'}</td>
                                                            <td className="px-6 py-3 max-w-xs truncate">{meeting.reason || 'N/A'}</td>
                                                            <td className="px-6 py-3 text-center">
                                                                {format(new Date(meeting.created_at), 'MMMM d, yyyy')}
                                                            </td>
                                                            <td className="px-6 py-3 text-center">
                                                                {getStatusBadge(meeting.status)}
                                                            </td>
                                                            <td className="px-6 py-3 flex justify-center">
                                                                {meeting.file_name ? (
                                                                    <button
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleDownloadFile(meeting.id, meeting.file_name);
                                                                        }}
                                                                        className="text-teal-800 flex items-center gap-1 no-expand"
                                                                    >
                                                                        <FaDownload />
                                                                        <span className="font-semibold">Download</span>
                                                                    </button>
                                                                ) : 'N/A'}
                                                            </td>
                                                        </tr>

                                                        {/* Row Expansion for Large Screens */}
                                                        {!isSmallScreen && !isMediumScreen && expandedRow === meeting.id && (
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
                                                                            <div className="flex justify-between items-center mb-1">
                                                                                <h3 className="text-base font-bold text-teal-800">Meeting Details</h3>
                                                                                <button
                                                                                    onClick={() => setExpandedRow(null)}
                                                                                    className="flex items-center gap-1 p-1.5 md:px-3 md:py-2 text-sm bg-gradient-to-br from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
                                                                                >
                                                                                    <X size={16} />
                                                                                </button>
                                                                            </div>

                                                                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                                                                                <div className="space-y-1.5">
                                                                                    <h4 className="font-bold text-teal-800 mb-1">Student Information:</h4>
                                                                                    <p><span className="font-semibold mr-1">ID:</span> {meeting.student_id}</p>
                                                                                    <p><span className="font-semibold mr-1">Name:</span> {meeting.student_name}</p>
                                                                                    <p><span className="font-semibold">Email:</span> <a href={`mailto:${meeting.student_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                                                        {meeting.student_email}
                                                                                    </a></p>
                                                                                    <p><span className="font-semibold">Phone:</span> <a href={`tel:${meeting.student_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                                                        {meeting.student_phone}
                                                                                    </a></p>
                                                                                    <p><span className="font-semibold mr-1">Semester:</span> {meeting.student_semester}</p>
                                                                                    <p><span className="font-semibold mr-1">Department:</span> {meeting.student_department}</p>
                                                                                </div>
                                                                                <div className="space-y-1.5">
                                                                                    <h4 className="font-bold text-teal-800 mb-1">Mentor Information:</h4>
                                                                                    <p><span className="font-semibold mr-1">ID:</span> {meeting.mentor_id || 'N/A'}</p>
                                                                                    <p><span className="font-semibold mr-1">Name:</span> {meeting.mentor_name || 'N/A'}</p>
                                                                                    <p><span className="font-semibold mr-1">Designation:</span> {meeting.mentor_designation || 'N/A'}</p>
                                                                                    <p><span className="font-semibold">Email:</span> <a href={`mailto:${meeting.mentor_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                                                        {meeting.mentor_email}
                                                                                    </a></p>
                                                                                    <p><span className="font-semibold">Phone:</span> <a href={`tel:${meeting.mentor_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                                                        {meeting.mentor_phone}
                                                                                    </a></p>
                                                                                    <p><span className="font-semibold mr-1">Department:</span> {meeting.mentor_department || 'N/A'}</p>
                                                                                </div>
                                                                                <div className="space-y-1.5">
                                                                                    <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
                                                                                    <p><span className="font-semibold mr-1">Title:</span> {meeting.title}</p>
                                                                                    <p><span className="font-semibold mr-1">Reason:</span> {meeting.reason}</p>
                                                                                    {meeting.remarks && (
                                                                                        <p><span className="font-semibold mr-1">Remarks:</span> {meeting.remarks}</p>
                                                                                    )}
                                                                                    <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(meeting.status)}</p>
                                                                                    <p><span className="font-semibold mr-1">Course:</span> {meeting.course_code} - {meeting.course_title}</p>
                                                                                    <p><span className="font-semibold mr-1">Sending Date:</span> {format(new Date(meeting.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
                                                                                    {meeting.file_name && (
                                                                                        <div className="flex items-center justify-between mt-2">
                                                                                            <div>
                                                                                                <span className="font-semibold mr-1">Attachment:</span>
                                                                                                <span className="text-sm">{meeting.file_name}</span>
                                                                                                <span className="ml-1 text-xs">({formatFileSize(meeting.file_size)})</span>
                                                                                            </div>
                                                                                            <button
                                                                                                onClick={(e) => {
                                                                                                    e.stopPropagation();
                                                                                                    handleDownloadFile(meeting.id, meeting.file_name);
                                                                                                }}
                                                                                                className="px-3 py-2 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br rounded-lg text-sm no-expand"
                                                                                            >
                                                                                                <FaDownload />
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

                            {/* Stats and Controls - Only show if there are items to paginate */}
                            {totalItems > 0 && totalPages > 1 && (
                                <div className="flex flex-col md:flex-row justify-between items-center gap-5 md:gap-3 mt-4 px-4 py-3 bg-white rounded-lg border drop-shadow">
                                    <div className="hidden md:block text-sm bg-white">
                                        Showing <strong>{indexOfFirstItem + 1}-{Math.min(indexOfLastItem, totalItems)}</strong> of{" "} <strong>{totalItems}</strong>
                                        {statusFilter !== 'all' && (
                                            <span className="ml-2 text-teal-600 font-semibold">
                                                ({getStatusFilterText()})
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
                        </>
                    )}
                </div>
            </div>

            {/* Detail Modal for Small and Medium Screens */}
            <AnimatePresence>
                {detailModalOpen && selectedMeeting && (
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
                                        <h3 className="text-lg md:text-xl font-bold text-teal-800">Meeting Details</h3>
                                        <button
                                            onClick={() => setDetailModalOpen(false)}
                                            className="flex items-center gap-1 p-1.5 md:px-3 md:py-2 text-sm bg-gradient-to-br from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
                                        >
                                            <X size={16} />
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
                                                <p><span className="font-semibold mr-1">ID:</span> {selectedMeeting.student_id}</p>
                                                <p><span className="font-semibold mr-1">Name:</span> {selectedMeeting.student_name}</p>
                                                <p><span className="font-semibold">Email:</span> <a href={`mailto:${selectedMeeting.student_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                    {selectedMeeting.student_email}
                                                </a></p>
                                                <p><span className="font-semibold">Phone:</span> <a href={`tel:${selectedMeeting.student_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                    {selectedMeeting.student_phone}
                                                </a></p>
                                                <p><span className="font-semibold mr-1">Semester:</span> {selectedMeeting.student_semester}</p>
                                                <p><span className="font-semibold mr-1">Department:</span> {selectedMeeting.student_department}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Mentor Information</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold mr-1">ID:</span> {selectedMeeting.mentor_id || 'N/A'}</p>
                                                <p><span className="font-semibold mr-1">Name:</span> {selectedMeeting.mentor_name || 'N/A'}</p>
                                                <p><span className="font-semibold mr-1">Designation:</span> {selectedMeeting.mentor_designation || 'N/A'}</p>
                                                <p><span className="font-semibold">Email:</span> <a href={`mailto:${selectedMeeting.mentor_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                    {selectedMeeting.mentor_email}
                                                </a></p>
                                                <p><span className="font-semibold">Phone:</span> <a href={`tel:${selectedMeeting.mentor_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                    {selectedMeeting.mentor_phone}
                                                </a></p>
                                                <p><span className="font-semibold mr-1">Department:</span> {selectedMeeting.mentor_department || 'N/A'}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Meeting Details</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold mr-1">Title:</span> {selectedMeeting.title}</p>
                                                <p><span className="font-semibold mr-1">Reason:</span> {selectedMeeting.reason}</p>
                                                {selectedMeeting.remarks && (
                                                    <p><span className="font-semibold mr-1">Remarks:</span> {selectedMeeting.remarks}</p>
                                                )}
                                                <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(selectedMeeting.status)}</p>
                                                <p><span className="font-semibold mr-1">Course:</span> {selectedMeeting.course_code} - {selectedMeeting.course_title}</p>
                                                <p><span className="font-semibold mr-1">Sending Date:</span> {format(new Date(selectedMeeting.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
                                                {selectedMeeting.file_name && (
                                                    <div className="flex items-center justify-between mt-2">
                                                        <div>
                                                            <span className="font-semibold mr-1">Attachment:</span>
                                                            <span className="text-sm">{selectedMeeting.file_name}</span>
                                                            <span className="ml-1 text-xs">({formatFileSize(selectedMeeting.file_size)})</span>
                                                        </div>
                                                        <button
                                                            onClick={() => handleDownloadFile(selectedMeeting.id, selectedMeeting.file_name)}
                                                            className="px-3 py-2 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br rounded-lg text-sm"
                                                        >
                                                            <FaDownload />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CourseTeachersMeetings;










// // 🔴 Final code (Another design)
// import { Helmet } from "react-helmet-async";
// import { useQuery, useQueryClient } from "@tanstack/react-query";
// import React, { useState, useEffect } from "react";
// import useAuth from "../../../Hooks/useAuth";
// import useAxiosSecure from "../../../Hooks/useAxiosSecure";
// import { motion } from "framer-motion";
// import { format } from "date-fns";
// import { FaSearch, FaDownload, FaTimes } from "react-icons/fa";
// import { showAlert } from "../../../Utilities/alertConfig";

// const CourseTeachersMeetings = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const [searchTerm, setSearchTerm] = useState("");
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [isSmallScreen, setIsSmallScreen] = useState(false);
//     const [updatingStatus, setUpdatingStatus] = useState(new Set());
//     const [animatingRows, setAnimatingRows] = useState(new Set());

//     // Check screen size
//     useEffect(() => {
//         const checkScreenSize = () => {
//             setIsSmallScreen(window.innerWidth < 768);
//         };

//         checkScreenSize();
//         window.addEventListener('resize', checkScreenSize);

//         return () => window.removeEventListener('resize', checkScreenSize);
//     }, []);

//     // Fetch course teacher meetings for the current user (teacher)
//     const { data: meetings = [], isLoading: meetingsLoading, isError } = useQuery({
//         queryKey: ['courseTeacherMeetings', user?.user_id],
//         queryFn: async () => {
//             const response = await axiosSecure.get(`/course-teacher-meetings/teacher/${user?.user_id}`);
//             return response.data;
//         },
//         enabled: !!user?.user_id,
//         refetchOnWindowFocus: true,
//     });

//     // Update meeting status
//     const updateMeetingStatus = async (meetingId, newStatus) => {
//         // Add to updating set to prevent multiple updates
//         setUpdatingStatus(prev => new Set(prev).add(meetingId));

//         try {
//             const result = await axiosSecure.patch(`/course-teacher-meetings/${meetingId}/status`, {
//                 status: newStatus
//             });

//             if (result.data) {
//                 // Invalidate and refetch queries
//                 queryClient.invalidateQueries(['courseTeacherMeetings', user?.user_id]);
//             }
//         } catch (error) {
//             console.error("Error updating meeting status:", error);

//             // Use for patch operation errors
//             showAlert.error(
//                 "Update Failed",
//                 error.response?.data?.message || "Failed to update meeting status. Please try again."
//             );
//         } finally {
//             // Remove from updating set
//             setUpdatingStatus(prev => {
//                 const newSet = new Set(prev);
//                 newSet.delete(meetingId);
//                 return newSet;
//             });
//         }
//     };

//     // Handle row expansion with status update during animation
//     const toggleRowExpansion = async (meetingId, e) => {
//         const meeting = meetings.find(m => m.id === meetingId);

//         if (expandedRow === meetingId) {
//             // Collapse row
//             setExpandedRow(null);
//             setAnimatingRows(prev => {
//                 const newSet = new Set(prev);
//                 newSet.delete(meetingId);
//                 return newSet;
//             });
//         } else {
//             // Expand row first
//             setExpandedRow(meetingId);
//             setAnimatingRows(prev => new Set(prev).add(meetingId));

//             // Auto-update status to "accepted" if it's "pending" after a short delay
//             // This happens during the expansion animation
//             if (meeting && meeting.status === 'pending') {
//                 setTimeout(async () => {
//                     await updateMeetingStatus(meetingId, 'accepted');
//                     // Remove from animating set after update completes
//                     setAnimatingRows(prev => {
//                         const newSet = new Set(prev);
//                         newSet.delete(meetingId);
//                         return newSet;
//                     });
//                 }, 300); // Delay to match animation start
//             } else {
//                 // Remove from animating set immediately if no status update needed
//                 setTimeout(() => {
//                     setAnimatingRows(prev => {
//                         const newSet = new Set(prev);
//                         newSet.delete(meetingId);
//                         return newSet;
//                     });
//                 }, 300);
//             }
//         }
//     };

//     // Handle file download
//     const handleDownloadFile = async (meetingId, fileName) => {
//         try {
//             const response = await axiosSecure.get(
//                 `/course-teacher-meetings/${meetingId}/file`,
//                 {
//                     responseType: 'blob'
//                 }
//             );

//             const blob = new Blob([response.data], {
//                 type: response.headers['content-type']
//             });

//             const url = window.URL.createObjectURL(blob);
//             const a = document.createElement('a');
//             a.href = url;
//             a.download = fileName || 'meeting_attachment';
//             document.body.appendChild(a);
//             a.click();

//             window.URL.revokeObjectURL(url);
//             document.body.removeChild(a);
//         } catch (error) {
//             console.error('Error downloading file:', error);
//             // Use for download errors
//             showAlert.error(
//                 "Download Failed",
//                 error.response?.data?.message || "Failed to download the file. Please try again."
//             );
//         }
//     };

//     // Format file size
//     const formatFileSize = (bytes) => {
//         if (!bytes || bytes === 0) return '0 Bytes';
//         const k = 1024;
//         const sizes = ['Bytes', 'KB', 'MB', 'GB'];
//         const i = Math.floor(Math.log(bytes) / Math.log(k));
//         const size = (bytes / Math.pow(k, i)).toFixed(1);
//         return `${size} ${sizes[i]}`;
//     };

//     // Enhanced search function
//     const filterMeetings = (meetings, searchTerm) => {
//         if (!searchTerm.trim()) return meetings;

//         const searchLower = searchTerm.toLowerCase();

//         return meetings.filter(meeting => {
//             // Search in course code
//             if (meeting.course_code?.toLowerCase().includes(searchLower)) return true;

//             // Search in course title
//             if (meeting.course_title?.toLowerCase().includes(searchLower)) return true;

//             // Search in student ID
//             if (meeting.student_id?.toLowerCase().includes(searchLower)) return true;

//             // Search in student name
//             if (meeting.student_name?.toLowerCase().includes(searchLower)) return true;

//             // Search in semester
//             if (meeting.student_semester?.toLowerCase().includes(searchLower)) return true;

//             return false;
//         });
//     };

//     const filteredMeetings = filterMeetings(meetings, searchTerm);

//     // Get status badge configuration
//     const getStatusBadgeConfig = (status) => {
//         const statusConfig = {
//             pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-300', text: 'Pending' },
//             accepted: { color: 'bg-green-100 text-green-800 border-green-300', text: 'Accepted' },
//             rejected: { color: 'bg-red-100 text-red-800 border-red-300', text: 'Rejected' },
//             completed: { color: 'bg-blue-100 text-blue-800 border-blue-300', text: 'Completed' }
//         };
//         return statusConfig[status] || statusConfig.pending;
//     };

//     // Get status badge component
//     const getStatusBadge = (status) => {
//         const config = getStatusBadgeConfig(status);
//         return (
//             <span className={`px-2 py-1 rounded-full text-xs font-bold border border-green-300 ${config.color}`}>
//                 {config.text}
//             </span>
//         );
//     };

//     return (
//         <div className="pt-16 pb-8 min-h-screen">
//             <Helmet>
//                 <title>Course Teachers Meetings | Smart Mentoring System</title>
//             </Helmet>

//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
//                 Mentor Meetings with Me
//             </h2>

//             <div className="px-3 lg:px-4">
//                 <div className="bg-white rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30 p-4">
//                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                         <div className="flex items-center gap-3">
//                             <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
//                             <h3 className="text-xl font-bold text-teal-800">
//                                 Meeting Requests
//                             </h3>
//                         </div>

//                         {/* Enhanced Search Box */}
//                         <div className="w-full md:max-w-md lg:max-w-lg">
//                             <div className="relative w-full">
//                                 <div className="absolute left-3 top-3 flex items-center cursor-pointer">
//                                     <FaSearch className="text-gray-500" />
//                                 </div>
//                                 <input
//                                     type="text"
//                                     placeholder="Search by course code, title, id, name or semester..."
//                                     className="w-full pl-10 pr-3 py-2 border border-gray-500 rounded-lg bg-gray-50 placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
//                                     value={searchTerm}
//                                     onChange={(e) => setSearchTerm(e.target.value)}
//                                 />
//                                 {searchTerm && (
//                                     <button
//                                         onClick={() => setSearchTerm("")}
//                                         className="absolute right-3 top-3 text-gray-500 hover:text-gray-700"
//                                     >
//                                         <FaTimes />
//                                     </button>
//                                 )}
//                             </div>
//                         </div>
//                     </div>

//                     {meetingsLoading ? (
//                         <div className="flex justify-center items-center h-96">
//                             <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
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
//                             <svg className="mx-auto h-12 w-12 text-teal-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
//                             </svg>
//                             <h4 className="mt-2 text-lg font-medium">
//                                 {searchTerm
//                                     ? "No meetings match your search"
//                                     : "No meeting requests yet"}
//                             </h4>
//                             <p className="mt-1">
//                                 {searchTerm
//                                     ? "Try adjusting your search criteria"
//                                     : "Students will appear here when they request meetings with you"}
//                             </p>
//                             {searchTerm && (
//                                 <button
//                                     onClick={() => setSearchTerm("")}
//                                     className="mt-4 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br focus:ring-1 focus:outline-none focus:ring-teal-300 dark:focus:ring-teal-800 font-medium rounded-lg text-sm px-4 py-2 text-center"
//                                 >
//                                     Clear Search
//                                 </button>
//                             )}
//                         </div>
//                     ) : (
//                         <div className="overflow-y-auto">
//                             <div className="max-h-[630px] overflow-y-auto">
//                                 <table className="min-w-full text-sm border border-gray-200">
//                                     <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
//                                         <tr>
//                                             <th className="px-6 py-3">SL</th>
//                                             <th className="px-6 py-3">Student ID</th>
//                                             <th className="px-6 py-3">Student Name</th>
//                                             <th className="px-6 py-3">Course Code</th>
//                                             <th className="px-6 py-3">Course Title</th>
//                                             <th className="px-6 py-3">Reason</th>
//                                             <th className="px-6 py-3">Status</th>
//                                             <th className="px-6 py-3">Attachment</th>
//                                         </tr>
//                                     </thead>
//                                     <tbody className="divide-y divide-gray-200">
//                                         {filteredMeetings.map((meeting, index) => {
//                                             const statusBadgeConfig = getStatusBadgeConfig(meeting.status);
//                                             const isUpdating = updatingStatus.has(meeting.id);
//                                             const isAnimating = animatingRows.has(meeting.id);

//                                             return (
//                                                 <React.Fragment key={meeting.id}>
//                                                     <tr
//                                                         className={`cursor-pointer transition-colors duration-200 ${expandedRow === meeting.id
//                                                             ? 'bg-teal-50'
//                                                             : 'bg-white hover:bg-teal-50'
//                                                             }`}
//                                                         onClick={(e) => toggleRowExpansion(meeting.id, e)}
//                                                     >
//                                                         <td className={`px-6 py-3 whitespace-nowrap ${expandedRow === meeting.id ? 'border-l-4 border-teal-600' : ''
//                                                             } ${meeting.status === 'pending' ? 'border-l-4 border-red-600' : ''}`}>
//                                                             {index + 1}
//                                                         </td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">
//                                                             <div className="text-teal-700 font-semibold">{meeting.student_id}</div>
//                                                         </td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">
//                                                             <div className="font-medium">{meeting.student_name}</div>
//                                                         </td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">{meeting.course_code || 'N/A'}</td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">{meeting.course_title || 'N/A'}</td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">{meeting.reason || 'N/A'}</td>
//                                                         <td className="px-6 py-3 whitespace-nowrap">
//                                                             {getStatusBadge(meeting.status)}
//                                                         </td>
//                                                         <td className="px-6 py-3">
//                                                             {meeting.file_name ? (
//                                                                 <button
//                                                                     onClick={(e) => {
//                                                                         e.stopPropagation();
//                                                                         handleDownloadFile(meeting.id, meeting.file_name);
//                                                                     }}
//                                                                     className="text-teal-700 hover:text-teal-800 flex items-center gap-1"
//                                                                 >
//                                                                     <FaDownload />
//                                                                     <span className="font-semibold">Download</span>
//                                                                 </button>
//                                                             ) : 'N/A'}
//                                                         </td>
//                                                     </tr>

//                                                     {expandedRow === meeting.id && (
//                                                         <tr className="bg-teal-50">
//                                                             <td
//                                                                 colSpan={isSmallScreen ? "3" : "8"}
//                                                                 className="px-3 py-3 border"
//                                                             >
//                                                                 <motion.div
//                                                                     initial={{ opacity: 0, height: 0 }}
//                                                                     animate={{ opacity: 1, height: 'auto' }}
//                                                                     exit={{ opacity: 0, height: 0 }}
//                                                                     transition={{ duration: 0.3 }}
//                                                                     className="overflow-hidden"
//                                                                 >
//                                                                     <div className="p-4 bg-white rounded-lg shadow-inner border border-indigo-100">
//                                                                         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
//                                                                             <div className="space-y-2">
//                                                                                 <h4 className="font-bold text-teal-800">Student Information:</h4>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">ID:</span> {meeting.student_id || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Name:</span> {meeting.student_name || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Email:</span> {meeting.student_email}
//                                                                                 </div>
//                                                                                 {meeting.student_phone && (
//                                                                                     <div>
//                                                                                         <span className="font-semibold">Phone:</span> {meeting.student_phone}
//                                                                                     </div>
//                                                                                 )}
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Semester:</span> {meeting.student_semester}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Department:</span> {meeting.student_department}
//                                                                                 </div>
//                                                                             </div>
//                                                                             {/* <div className="space-y-2">
//                                                                                 <h4 className="font-bold text-teal-800">Teacher & Course Information:</h4>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Teacher Name:</span> {meeting.teacher_name || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Designation:</span> {meeting.teacher_designation || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Email:</span> {meeting.teacher_email}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Department:</span> {meeting.teacher_department || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Course:</span> {meeting.course_code} - {meeting.course_title}
//                                                                                 </div>
//                                                                             </div> */}
//                                                                             <div className="space-y-2">
//                                                                                 <h4 className="font-bold text-teal-800">Mentor Information:</h4>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">ID:</span> {meeting.mentor_id || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Name:</span> {meeting.mentor_name || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Designation:</span> {meeting.mentor_designation || 'N/A'}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Email:</span> {meeting.mentor_email}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Phone:</span> {meeting.mentor_phone}
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Department:</span> {meeting.mentor_department || 'N/A'}
//                                                                                 </div>
//                                                                             </div>
//                                                                             <div className="space-y-2">
//                                                                                 <h4 className="font-bold text-teal-800">Meeting Details:</h4>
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
//                                                                                 <div className="flex items-center gap-2">
//                                                                                     <span className="font-semibold">Status:</span>
//                                                                                     <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${statusBadgeConfig.color}`}>
//                                                                                         {statusBadgeConfig.text}
//                                                                                     </span>
//                                                                                 </div>
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Course:</span> {meeting.course_code} - {meeting.course_title}
//                                                                                 </div>
//                                                                                 {meeting.file_name && (
//                                                                                     <div className="flex items-center justify-between">
//                                                                                         <div>
//                                                                                             <span className="font-semibold">Attachment:</span>
//                                                                                             <span className="ml-1 text-sm truncate flex-1">{meeting.file_name}</span>
//                                                                                             <span className="ml-1 text-xs">({formatFileSize(meeting.file_size)})</span>
//                                                                                         </div>
//                                                                                         <button
//                                                                                             onClick={(e) => {
//                                                                                                 e.stopPropagation();
//                                                                                                 handleDownloadFile(meeting.id, meeting.file_name);
//                                                                                             }}
//                                                                                             className="px-3 py-2 text-white bg-gradient-to-b from-teal-700 to-teal-950  hover:bg-gradient-to-br rounded-lg text-sm"
//                                                                                         >
//                                                                                             <FaDownload />
//                                                                                         </button>
//                                                                                     </div>
//                                                                                 )}
//                                                                                 <div>
//                                                                                     <span className="font-semibold">Requested on:</span> {format(new Date(meeting.created_at), "MMMM d, yyyy 'at' h:mm a")}
//                                                                                 </div>
//                                                                                 {/* {meeting.updated_at && meeting.updated_at !== meeting.created_at && (
//                                                                                     <div>
//                                                                                         <span className="font-semibold">Last updated:</span> {format(new Date(meeting.updated_at), "MMMM d, yyyy 'at' h:mm a")}
//                                                                                     </div>
//                                                                                 )} */}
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

// export default CourseTeachersMeetings;