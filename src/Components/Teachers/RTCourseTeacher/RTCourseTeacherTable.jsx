import React, { useState, useEffect, useRef, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { FaSearch, FaTimes } from "react-icons/fa";
import { Helmet } from "react-helmet-async";
import { format } from "date-fns";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { FiMessageSquare, FiX } from "react-icons/fi";
import { showAlert } from "../../../Utilities/alertConfig";
import { ArrowUpDown, ChevronLeft, ChevronRight, ChevronsUpDown, MoreHorizontal } from "lucide-react";
import SearchBar from "../../../Shared/SearchBar/SearchBar";

const RTCourseTeacherTable = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();

    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);
    const [isSmallScreen, setIsSmallScreen] = useState(false);
    const [isMediumScreen, setIsMediumScreen] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [statusFilter, setStatusFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(12);
    const [showDropdown, setShowDropdown] = useState(false);
    const tableContainerRef = useRef(null);
    const rowRefs = useRef({});
    const dropdownRef = useRef(null);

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

    // Scroll to expanded row within table container - FIXED VERSION
    useEffect(() => {
        if (expandedRow && rowRefs.current[expandedRow] && tableContainerRef.current) {
            const rowElement = rowRefs.current[expandedRow];
            const container = tableContainerRef.current;

            setTimeout(() => {
                const rowTop = rowElement.offsetTop;
                const rowHeight = rowElement.offsetHeight;
                const containerHeight = container.clientHeight;

                // Calculate the position to ensure the entire expanded row is visible
                // We want the row to be positioned so that both the main row and expanded content are visible
                const targetScroll = rowTop - 20; // Small offset from top

                // Check if we need to scroll further to show the expanded content
                const expandedContentHeight = 300; // Approximate height of expanded content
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
            }, 150); // Increased timeout to ensure DOM is updated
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

    // Get available statuses from current data in specific order
    const availableStatuses = useMemo(() => {
        const statusSet = new Set(requestsData.map(request => request.status));
        const existingStatuses = Array.from(statusSet);

        // Define the desired order
        const desiredOrder = ['pending', 'accepted', 'rejected', 'completed'];

        // Filter and sort existing statuses according to desired order
        const orderedStatuses = desiredOrder.filter(status =>
            existingStatuses.includes(status)
        );

        return ['all', ...orderedStatuses];
    }, [requestsData]);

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
            showAlert.error(
                "Update Failed",
                error.response?.data?.message || "Failed to update request status. Please try again."
            );
        }
    });

    // Filter requests based on search term and status filter
    const filteredRequests = requestsData.filter(request =>
        (request.student_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.teacher_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.course_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.teacher_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.course_title?.toLowerCase().includes(searchTerm.toLowerCase())) &&
        // request.request_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        // request.request_reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (statusFilter === 'all' || request.status === statusFilter)
    );

    // Pagination calculations - using filteredRequests
    const totalItems = filteredRequests.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    // Get current page items from filteredRequests
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredRequests.slice(indexOfFirstItem, indexOfLastItem);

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
            setExpandedRow(null); // Close expanded row when changing page
        }
    };

    const handleItemsPerPageChange = (value) => {
        setItemsPerPage(value);
        setShowDropdown(false);
    };

    // Custom dropdown options with responsive labels
    const dropdownOptions = [
        { value: 10, label: '10 rows', shortLabel: '10' },
        { value: 20, label: '20 rows', shortLabel: '20' },
        { value: 30, label: '30 rows', shortLabel: '30' },
        { value: 50, label: '50 rows', shortLabel: '50' }
    ];

    // Get status badge color
    const getStatusBadge = (status) => {
        const statusConfig = {
            pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-400', label: 'Pending' },
            accepted: { color: 'bg-green-100 text-green-800 border-green-400', label: 'Accepted & Responded' },
            rejected: { color: 'bg-red-100 text-red-800 border-red-400', label: 'Rejected' },
            completed: { color: 'bg-blue-100 text-blue-800 border-blue-400', label: 'Completed' }
        };

        const config = statusConfig[status] || statusConfig.pending;
        return (
            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${config.color}`}>
                {config.label}
            </span>
        );
    };

    // Get status header color configuration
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

    const toggleRowExpansion = (request, e) => {
        if (e.target.closest('.no-expand')) {
            return;
        }

        // On small and medium screens, open modal instead of expanding row
        if (isSmallScreen || isMediumScreen) {
            setSelectedRequest(request);
            setDetailModalOpen(true);

            // Update status if needed (same logic as before)
            if (request.status === 'accepted' && request.status !== 'completed') {
                expandRequestMutation.mutate({
                    requestId: request.id,
                    status: 'completed'
                });
            }
            else if (request.status === 'rejected' && !request.received_date) {
                expandRequestMutation.mutate({
                    requestId: request.id,
                    status: 'rejected'
                });
            }
            return;
        }

        // On larger screens, use the normal expand behavior
        const newExpandedRow = expandedRow === request.id ? null : request.id;
        setExpandedRow(newExpandedRow);

        if (newExpandedRow === request.id) {
            // Update status if needed (same logic as before)
            if (request.status === 'accepted' && request.status !== 'completed') {
                expandRequestMutation.mutate({
                    requestId: request.id,
                    status: 'completed'
                });
            }
            else if (request.status === 'rejected' && !request.received_date) {
                expandRequestMutation.mutate({
                    requestId: request.id,
                    status: 'rejected'
                });
            }
        }
    };

    // Handle status header click - cycle through available filters only in specific order
    const handleStatusHeaderClick = () => {
        if (availableStatuses.length <= 1) return; // Only 'all' available, no need to cycle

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
    const statusHeaderConfig = getStatusHeaderConfig();

    return (
        <div className="pt-20 pb-8 min-h-screen">
            <Helmet>
                <title>List of Requests to Mentor | Course Teacher Request to Mentor | Smart Mentoring System</title>
            </Helmet>

            <div className="px-3 lg:px-4">
                <div className="bg-white rounded-xl customized-shadow border border-gray-200 p-4 self-start">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-800 rounded-full"></div>
                            <h3 className="text-xl text-teal-800 font-bold">
                                List of Requests to Mentor
                            </h3>
                        </div>

                        {/* Search Box */}
                        <SearchBar
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search by ID or request title"
                            width="w-full md:w-64"
                            focusWidth="w-full md:w-72"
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
                                    placeholder="Search by ID or request title"
                                    className="w-full px-9 py-2 bg-gray-50 border border-gray-400 rounded-lg placeholder:text-black focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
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
                                {searchTerm || statusFilter !== 'all'
                                    ? "No requests match your search"
                                    : "No requests submitted yet"}
                            </h4>
                            <p className="mt-1">
                                {searchTerm || statusFilter !== 'all'
                                    ? "Try adjusting your search or filter"
                                    : "Submit a new request to get started"}
                            </p>
                            {(searchTerm || statusFilter !== 'all') && (
                                <button
                                    onClick={() => {
                                        setSearchTerm("");
                                        setStatusFilter('all');
                                    }}
                                    className="mt-4 px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br text-white font-semibold rounded-lg"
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
                                                <th className="px-6 py-3">Request Title</th>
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
                                                <th className="px-6 py-3 text-center">Date</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                            {currentItems.map((request, index) => (
                                                <React.Fragment key={request.id}>
                                                    <tr
                                                        ref={el => rowRefs.current[request.id] = el}
                                                        className={`cursor-pointer whitespace-nowrap transition-colors duration-200 ${expandedRow === request.id
                                                            ? 'bg-teal-50'
                                                            : 'bg-white hover:bg-teal-50'
                                                            } ${(request.status === 'accepted' || (request.status === 'rejected' && request.received_date === null)) && expandedRow !== request.id ? 'border-l-4 border-red-600' : ''}`}
                                                        onClick={(e) => toggleRowExpansion(request, e)}
                                                    >
                                                        <td
                                                            className={`px-6 py-3 ${expandedRow === request.id
                                                                ? 'border-l-4 border-teal-700'
                                                                : (request.status === 'accepted' || (request.status === 'rejected' && request.received_date === null))
                                                                    ? 'border-l-4 border-red-600'
                                                                    : ''
                                                                }`}
                                                        >
                                                            {indexOfFirstItem + index + 1}
                                                        </td>
                                                        <td className="px-6 py-3 text-teal-800 font-bold">{request.student_id}</td>
                                                        <td className="px-6 py-3">{request.student_name}</td>
                                                        <td className="px-6 py-3">{request.course_code}</td>
                                                        <td className="px-6 py-3">{request.course_title}</td>
                                                        <td className="px-6 py-3 font-semibold max-w-xs truncate">{request.request_title}</td>
                                                        <td className="px-6 py-3 text-center">
                                                            {getStatusBadge(request.status)}
                                                        </td>
                                                        <td className="px-6 py-3 text-center">
                                                            {format(new Date(request.created_at), 'MMMM d, yyyy')}
                                                        </td>
                                                    </tr>

                                                    {/* Row Expansion for Large Screens */}
                                                    {!isSmallScreen && !isMediumScreen && expandedRow === request.id && (
                                                        <tr className="bg-teal-50">
                                                            <td colSpan="8" className="px-3 py-3 border">
                                                                <motion.div
                                                                    initial={{ opacity: 0, height: 0 }}
                                                                    animate={{ opacity: 1, height: 'auto' }}
                                                                    exit={{ opacity: 0, height: 0 }}
                                                                    transition={{ duration: 0.2 }}
                                                                    className="overflow-hidden"
                                                                >
                                                                    <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                        <div className="flex justify-between items-center pb-2">
                                                                            <h3 className="text-base font-bold text-teal-800">Request Details</h3>
                                                                            <button
                                                                                onClick={() => setExpandedRow(null)}
                                                                                className="flex items-center gap-1 p-1.5 md:px-3 md:py-2 text-sm bg-gradient-to-br from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
                                                                            >
                                                                                <FiX size={16} />
                                                                            </button>
                                                                        </div>

                                                                        {/* Dynamic grid columns based on mentor response availability */}
                                                                        <div className={`grid ${request?.teacher_response ? 'grid-cols-1 lg:grid-cols-4' : 'grid-cols-1 lg:grid-cols-3'} gap-5 items-start`}>
                                                                            {/* Student Details - will take only needed height */}
                                                                            <div className="space-y-1.5">
                                                                                <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
                                                                                <p><span className="font-semibold mr-1">ID:</span> {request.student_id}</p>
                                                                                <p><span className="font-semibold mr-1">Name:</span> {request.student_name}</p>
                                                                                <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.student_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                                                    {request.student_email}
                                                                                </a></p>
                                                                                {/* <p><span className="font-semibold">Phone:</span> <a href={`tel:${request.student_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                                                    {request.student_phone}
                                                                                </a></p> */}
                                                                                <p><span className="font-semibold mr-1">Semester:</span> {request.semester}</p>
                                                                                <p><span className="font-semibold mr-1">Department:</span> {request.student_department}</p>
                                                                            </div>

                                                                            {/* Mentor Details - will take only needed height */}
                                                                            <div className="space-y-1.5">
                                                                                <h4 className="font-bold text-teal-800 mb-1">Mentor Details:</h4>
                                                                                <p><span className="font-semibold mr-1">ID:</span> {request.submitted_by_user_id}</p>
                                                                                <p><span className="font-semibold mr-1">Name:</span> {request.submitted_by_name}</p>
                                                                                <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.submitted_by_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                                                    {request.submitted_by_email}
                                                                                </a></p>
                                                                                <p><span className="font-semibold mr-1">Designation:</span> {request.submitted_by_designation}</p>
                                                                                <p><span className="font-semibold mr-1">Department:</span> {request.submitted_by_department}</p>
                                                                            </div>

                                                                            {/* Request Details - will take only needed height */}
                                                                            <div className="space-y-1.5">
                                                                                <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
                                                                                <p><span className="font-semibold mr-1">Request Title:</span> {request.request_title}</p>
                                                                                <p><span className="font-semibold mr-1">Request Reason:</span> {request.request_reason}</p>
                                                                                <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(request.status)}</p>
                                                                                <p><span className="font-semibold mr-1">Submitted By:</span> {request.submitted_by_name} ({request.submitted_by_designation})</p>
                                                                                <p><span className="font-semibold mr-1">Submitted Date:</span> {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}</p>
                                                                                {/* {request.received_date && (
                                                                                    <p><span className="font-semibold mr-1">Received Date:</span> {format(new Date(request.received_date), 'MMMM d, yyyy, h:mm a')}</p>
                                                                                )} */}
                                                                                <p className="mt-2"><span className="font-semibold">Request Details:</span></p>
                                                                                <p className="bg-teal-100 shadow-md p-2 rounded-md border border-teal-400">{request.request_details}</p>
                                                                            </div>

                                                                            {/* Mentor Response - Will have independent height based on content */}
                                                                            {request?.teacher_response && (
                                                                                <div className="p-3 bg-teal-50 rounded-xl border border-teal-500 shadow-md h-auto">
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
                                                                                            <p className="whitespace-pre-wrap font-medium leading-relaxed break-words">
                                                                                                {request?.teacher_response}
                                                                                            </p>
                                                                                        </div>
                                                                                    </div>
                                                                                    <p className="text-xs mt-3">
                                                                                        Responded on: {format(new Date(request.response_date), 'MMMM d, yyyy - h:mm a')}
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
                                            ))}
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
                {detailModalOpen && selectedRequest && (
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
                                            <h4 className="font-bold text-teal-800 text-md">Student Details</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold mr-1">ID:</span> {selectedRequest.student_id}</p>
                                                <p><span className="font-semibold mr-1">Name:</span> {selectedRequest.student_name}</p>
                                                <p><span className="font-semibold mr-1">Email:</span> {selectedRequest.student_email}</p>
                                                <p><span className="font-semibold mr-1">Semester:</span> {selectedRequest.semester}</p>
                                                <p><span className="font-semibold mr-1">Department:</span> {selectedRequest.student_department}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Mentor Details</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold mr-1">ID:</span> {selectedRequest.submitted_by_user_id}</p>
                                                <p><span className="font-semibold mr-1">Name:</span> {selectedRequest.submitted_by_name}</p>
                                                <p><span className="font-semibold mr-1">Email:</span> {selectedRequest.submitted_by_email}</p>
                                                <p><span className="font-semibold mr-1">Designation:</span> {selectedRequest.submitted_by_designation}</p>
                                                <p><span className="font-semibold mr-1">Department:</span> {selectedRequest.submitted_by_department}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Request Details</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold mr-1">Request Title:</span> {selectedRequest.request_title}</p>
                                                <p><span className="font-semibold mr-1">Request Reason:</span> {selectedRequest.request_reason}</p>
                                                <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(selectedRequest.status)}</p>
                                                <p><span className="font-semibold mr-1">Submitted Date:</span> {format(new Date(selectedRequest.created_at), 'MMMM d, yyyy, h:mm a')}</p>
                                                {/* {selectedRequest.received_date && (
                                                    <p><span className="font-semibold mr-1">Received Date:</span> {format(new Date(selectedRequest.received_date), 'MMMM d, yyyy, h:mm a')}</p>
                                                )} */}
                                                <p><span className="font-semibold mr-1">Submitted By:</span> {selectedRequest.submitted_by_name} ({selectedRequest.submitted_by_designation})</p>
                                                <p className="mt-2"><span className="font-semibold">Request Details:</span></p>
                                                <p className="bg-teal-50 shadow p-2 rounded-lg border border-teal-500">{selectedRequest.request_details}</p>
                                            </div>
                                        </div>

                                        {/* Mentor Response */}
                                        {selectedRequest?.teacher_response && (
                                            <div className="space-y-2">
                                                <h4 className="font-bold text-teal-800 text-md">Mentor's Response</h4>
                                                <div className="text-sm bg-teal-50 p-3 rounded-lg border border-teal-400 shadow-md">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <FiMessageSquare className="h-4 w-4 text-teal-600" />
                                                            <span className="font-semibold">Response</span>
                                                        </div>
                                                        {["accepted", "rejected"].includes(selectedRequest?.status) && (
                                                            <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
                                                                New
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="whitespace-pre-wrap font-medium">
                                                        {selectedRequest?.teacher_response}
                                                    </p>
                                                    <p className="text-xs mt-3">
                                                        Responded on: {format(new Date(selectedRequest.response_date), 'MMMM d, yyyy - h:mm a')}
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
};

export default RTCourseTeacherTable;











// // 🔴 Final code (Another design)
// import React, { useState } from "react";
// import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
// import { motion } from "framer-motion";
// import { FaSearch, FaTimes } from "react-icons/fa";
// import { Helmet } from "react-helmet-async";
// import { format } from "date-fns";
// import useAuth from "../../../Hooks/useAuth";
// import useAxiosSecure from "../../../Hooks/useAxiosSecure";
// import { FiMessageSquare } from "react-icons/fi";
// import { showAlert } from "../../../Utilities/alertConfig";

// const RTCourseTeacherTable = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();

//     const [searchTerm, setSearchTerm] = useState("");
//     const [expandedRow, setExpandedRow] = useState(null);

//     // React Query for fetching requests
//     const { data: requestsData = [], isLoading: requestsLoading, error: requestsError } = useQuery({
//         queryKey: ['courseTeacherRequests', user?.user_id],
//         queryFn: async () => {
//             if (!user?.user_id) return [];
//             const response = await axiosSecure.get(`/requests-from-course-teacher/course-teacher/${user.user_id}`);
//             return response.data;
//         },
//         enabled: !!user?.user_id,
//     });

//     // React Query Mutation for updating request status on expand
//     const expandRequestMutation = useMutation({
//         mutationFn: async (requestData) => {
//             const response = await axiosSecure.patch(`/requests-from-course-teacher/${requestData.requestId}/expand`, {
//                 status: requestData.status
//             });
//             return response.data;
//         },
//         onSuccess: () => {
//             queryClient.invalidateQueries(['courseTeacherRequests', user?.email]);
//         },
//         onError: (error) => {
//             console.error("Error updating request on expand:", error);

//             // Use showAlert.error for patch operation errors
//             showAlert.error(
//                 "Update Failed",
//                 error.response?.data?.message || "Failed to update request status. Please try again."
//             );
//         }
//     });

//     // Filter requests based on search term
//     const filteredRequests = requestsData.filter(request =>
//         request.student_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//         request.request_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//         request.teacher_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//         request.course_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//         request.request_reason?.toLowerCase().includes(searchTerm.toLowerCase())
//     );

//     // Get status badge color
//     const getStatusBadge = (status) => {
//         const statusConfig = {
//             pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Pending' },
//             accepted: { color: 'bg-green-100 text-green-800 border-green-200', label: 'Accepted & Responded' },
//             rejected: { color: 'bg-red-100 text-red-800 border-red-200', label: 'Rejected' },
//             completed: { color: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Completed' }
//         };

//         const config = statusConfig[status] || statusConfig.pending;
//         return (
//             <span className={`px-2 py-1 rounded-full text-xs font-medium border ${config.color}`}>
//                 {config.label}
//             </span>
//         );
//     };

//     const toggleRowExpansion = (id) => {
//         if (expandedRow !== id) {
//             const requestToExpand = requestsData.find(request => request.id === id);

//             if (requestToExpand) {
//                 // Only update status if current status is 'accepted' and not already 'completed'
//                 if (requestToExpand.status === 'accepted' && requestToExpand.status !== 'completed') {
//                     expandRequestMutation.mutate({
//                         requestId: id,
//                         status: 'completed'
//                     });
//                 }
//                 // For rejected status, send status as 'rejected' to indicate we only want to update received_date
//                 else if (requestToExpand.status === 'rejected' && !requestToExpand.received_date) {
//                     expandRequestMutation.mutate({
//                         requestId: id,
//                         status: 'rejected'
//                     });
//                 }
//             }
//         }
//         setExpandedRow(expandedRow === id ? null : id);
//     };

//     return (
//         <div className="pt-20 pb-8 min-h-screen">
//             <Helmet>
//                 <title>List of Requests to Mentor | Course Teacher Request to Mentor | Smart Mentoring System</title>
//             </Helmet>

//             <div className="px-3 lg:px-4">
//                 <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4 self-start">
//                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                         <div className="flex items-center gap-3">
//                             <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
//                             <h3 className="text-lg md:text-xl text-teal-800 font-bold">
//                                 List of Requests to Mentor
//                             </h3>
//                         </div>

//                         {/* Search Box */}
//                         <div className="w-full md:w-5/12 lg:w-3/12">
//                             <div className="relative w-full">
//                                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                     <FaSearch className="text-gray-500" />
//                                 </div>
//                                 <input
//                                     type="text"
//                                     value={searchTerm}
//                                     onChange={(e) => setSearchTerm(e.target.value)}
//                                     placeholder="Search by ID or request title"
//                                     className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
//                                 />
//                                 {searchTerm && (
//                                     <motion.button
//                                         initial={{ opacity: 0 }}
//                                         animate={{ opacity: 1 }}
//                                         exit={{ opacity: 0 }}
//                                         onClick={() => setSearchTerm("")}
//                                         className="absolute inset-y-0 right-0 pr-3 flex items-center"
//                                     >
//                                         <FaTimes className="text-gray-400 hover:text-gray-600" />
//                                     </motion.button>
//                                 )}
//                             </div>
//                         </div>
//                     </div>

//                     {requestsLoading ? (
//                         <div className="flex justify-center items-center py-40">
//                             <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
//                         </div>
//                     ) : requestsError ? (
//                         <div className="text-center py-10 text-red-600">
//                             <p>Error loading requests: {requestsError.message}</p>
//                         </div>
//                     ) : filteredRequests.length === 0 ? (
//                         <div className="text-center py-5">
//                             <svg className="mx-auto h-12 w-12 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
//                             </svg>
//                             <h4 className="mt-2 text-lg font-medium">
//                                 {searchTerm
//                                     ? "No requests match your search"
//                                     : "No requests submitted yet"}
//                             </h4>
//                             <p className="mt-1">
//                                 {searchTerm
//                                     ? "Try adjusting your search"
//                                     : "Submit a new request to get started"}
//                             </p>
//                             {searchTerm && (
//                                 <button
//                                     onClick={() => setSearchTerm("")}
//                                     className="mt-4 px-4 py-2 bg-teal-800 text-white rounded-lg hover:bg-teal-700"
//                                 >
//                                     Clear Search
//                                 </button>
//                             )}
//                         </div>
//                     ) : (
//                         <div className="overflow-x-auto">
//                             <div className="max-h-[700px] overflow-y-auto">
//                                 <table className="min-w-full text-sm border border-gray-200">
//                                     <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
//                                         <tr>
//                                             <th className="px-6 py-3">SL</th>
//                                             <th className="px-6 py-3">Student ID</th>
//                                             <th className="px-6 py-3">Teacher</th>
//                                             <th className="px-6 py-3">Course</th>
//                                             <th className="px-6 py-3">Request Title</th>
//                                             <th className="px-6 py-3">Status</th>
//                                             <th className="px-6 py-3">Date</th>
//                                         </tr>
//                                     </thead>
//                                     <tbody className="divide-y divide-gray-200">
//                                         {filteredRequests.map((request, index) => (
//                                             <React.Fragment key={request.id}>
//                                                 <tr
//                                                     className={`cursor-pointer transition-colors duration-200 ${expandedRow === request.id
//                                                         ? 'bg-teal-50'
//                                                         : 'bg-white hover:bg-teal-50'
//                                                         } ${(request.status === 'accepted' || (request.status === 'rejected' && request.received_date === null)) && expandedRow !== request.id ? 'border-l-4 border-red-600' : ''}`}
//                                                     onClick={() => toggleRowExpansion(request.id)}
//                                                 >
//                                                     <td
//                                                         className={`px-6 py-3 whitespace-nowrap ${expandedRow === request.id
//                                                             ? 'border-l-4 border-teal-700'
//                                                             : (request.status === 'accepted' || (request.status === 'rejected' && request.received_date === null))
//                                                                 ? 'border-l-4 border-red-600'
//                                                                 : ''
//                                                             }`}
//                                                     >
//                                                         {index + 1}
//                                                     </td>
//                                                     <td className="px-6 py-3 text-teal-800 font-semibold whitespace-nowrap">{request.student_id}</td>
//                                                     <td className="px-6 py-3 whitespace-nowrap">
//                                                         <span className="w-40 line-clamp-1">{request.teacher_name}</span>
//                                                     </td>
//                                                     <td className="px-6 py-3 whitespace-nowrap">
//                                                         <span className="w-40 line-clamp-1">{request.course_code}</span>
//                                                     </td>
//                                                     <td className="px-6 py-3">
//                                                         <span className="w-40 line-clamp-1">{request.request_title}</span>
//                                                     </td>
//                                                     <td className="px-6 py-3 whitespace-nowrap">
//                                                         {getStatusBadge(request.status)}
//                                                     </td>
//                                                     <td className="px-6 py-3 whitespace-nowrap">
//                                                         {format(new Date(request.created_at), 'MMMM d, yyyy')}
//                                                     </td>
//                                                 </tr>

//                                                 {expandedRow === request.id && (
//                                                     <tr className="bg-teal-50">
//                                                         {/* Content for large screens */}
//                                                         <td colSpan="7" className="px-3 py-3 border hidden md:table-cell">
//                                                             <motion.div
//                                                                 initial={{ opacity: 0, height: 0 }}
//                                                                 animate={{ opacity: 1, height: 'auto' }}
//                                                                 exit={{ opacity: 0, height: 0 }}
//                                                                 transition={{ duration: 0.2 }}
//                                                                 className="overflow-hidden"
//                                                             >
//                                                                 <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                     <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
//                                                                             <p><span className="font-semibold">ID:</span> {request.student_id}</p>
//                                                                             <p><span className="font-semibold">Name:</span> {request.student_name}</p>
//                                                                             <p><span className="font-semibold">Email:</span> {request.student_email}</p>
//                                                                             <p><span className="font-semibold">Semester:</span> {request.semester}</p>
//                                                                             <p><span className="font-semibold">Department:</span> {request.student_department}</p>
//                                                                         </div>
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Mentor Details:</h4>
//                                                                             <p><span className="font-semibold">ID:</span> {request.submitted_by_user_id}</p>
//                                                                             <p><span className="font-semibold">Name:</span> {request.submitted_by_name}</p>
//                                                                             <p><span className="font-semibold">Email:</span> {request.submitted_by_email}</p>
//                                                                             <p><span className="font-semibold">Designation:</span> {request.submitted_by_designation}</p>
//                                                                             <p><span className="font-semibold">Department:</span> {request.submitted_by_department}</p>
//                                                                         </div>
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
//                                                                             <p><span className="font-semibold">Request Title:</span> {request.request_title}</p>
//                                                                             <p><span className="font-semibold">Request Reason:</span> {request.request_reason}</p>
//                                                                             <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(request.status)}</p>
//                                                                             <p><span className="font-semibold">Submitted Date:</span> {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}</p>
//                                                                             {request.received_date && (
//                                                                                 <p><span className="font-semibold">Received Date:</span> {format(new Date(request.received_date), 'MMMM d, yyyy, h:mm a')}</p>
//                                                                             )}
//                                                                             <p><span className="font-semibold">Submitted By:</span> {request.submitted_by_name} ({request.submitted_by_designation})</p>
//                                                                             <p className="mt-2"><span className="font-semibold">Request Details:</span></p>
//                                                                             <p className="bg-teal-100 shadow p-2 rounded">{request.request_details}</p>
//                                                                         </div>
//                                                                     </div>

//                                                                     {/* Mentor Response */}
//                                                                     {request?.teacher_response &&
//                                                                         <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
//                                                                             <div className="flex items-center justify-between mb-3">
//                                                                                 <h4 className="font-bold text-teal-800">Mentor's Response:</h4>
//                                                                                 <div className="flex items-center gap-2">
//                                                                                     {["accepted", "rejected"].includes(request?.status) && (
//                                                                                         <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
//                                                                                             New
//                                                                                         </span>
//                                                                                     )}
//                                                                                 </div>
//                                                                             </div>
//                                                                             <div className="flex items-start space-x-2">
//                                                                                 <div className="flex-shrink-0">
//                                                                                     <FiMessageSquare className="h-5 w-5 text-teal-600" />
//                                                                                 </div>
//                                                                                 <div className="flex-1 min-w-0">
//                                                                                     <p className="whitespace-pre-wrap font-medium">
//                                                                                         {request?.teacher_response}
//                                                                                     </p>
//                                                                                     <p className="text-xs mt-2">
//                                                                                         Responded on: {format(new Date(request.response_date), 'MMMM d, yyyy - h:mm a')}
//                                                                                     </p>
//                                                                                 </div>
//                                                                             </div>
//                                                                         </div>
//                                                                     }
//                                                                 </div>
//                                                             </motion.div>
//                                                         </td>

//                                                         {/* Content for small screens */}
//                                                         <td colSpan="3" className="px-3 py-3 border table-cell sm:hidden">
//                                                             <motion.div
//                                                                 initial={{ opacity: 0, height: 0 }}
//                                                                 animate={{ opacity: 1, height: 'auto' }}
//                                                                 exit={{ opacity: 0, height: 0 }}
//                                                                 transition={{ duration: 0.2 }}
//                                                                 className="overflow-hidden"
//                                                             >
//                                                                 <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                     <div className="grid grid-cols-1 gap-4">
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
//                                                                             <p><span className="font-semibold">ID:</span> {request.student_id}</p>
//                                                                             <p><span className="font-semibold">Name:</span> {request.student_name}</p>
//                                                                             <p><span className="font-semibold">Email:</span> {request.student_email}</p>
//                                                                             <p><span className="font-semibold">Semester:</span> {request.semester}</p>
//                                                                         </div>
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Teacher Details:</h4>
//                                                                             <p><span className="font-semibold">Name:</span> {request.teacher_name}</p>
//                                                                             <p><span className="font-semibold">Email:</span> {request.teacher_email}</p>
//                                                                             <p><span className="font-semibold">Course:</span> {request.course_code}</p>
//                                                                         </div>
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
//                                                                             <p><span className="font-semibold">Request Title:</span> {request.request_title}</p>
//                                                                             <p><span className="font-semibold">Request Reason:</span> {request.request_reason}</p>
//                                                                             <p><span className="font-semibold">Status:</span> {getStatusBadge(request.status)}</p>
//                                                                             <p><span className="font-semibold">Submitted Date:</span> {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}</p>
//                                                                             {request.received_date && (
//                                                                                 <p><span className="font-semibold">Received Date:</span> {format(new Date(request.received_date), 'MMMM d, yyyy, h:mm a')}</p>
//                                                                             )}
//                                                                             <p className="mt-2"><span className="font-semibold">Details:</span></p>
//                                                                             <p className="bg-teal-100 shadow p-2 rounded">{request.request_details}</p>
//                                                                         </div>
//                                                                     </div>

//                                                                     {/* Mentor Response */}
//                                                                     {request?.teacher_response &&
//                                                                         <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
//                                                                             <div className="flex items-center justify-between mb-3">
//                                                                                 <h4 className="font-bold text-teal-800">Mentor's Response:</h4>
//                                                                                 <div className="flex items-center gap-2">
//                                                                                     {(request?.status === "accepted" || request?.status === "rejected") && (
//                                                                                         <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
//                                                                                             New
//                                                                                         </span>
//                                                                                     )}
//                                                                                 </div>
//                                                                             </div>
//                                                                             <div className="flex items-start space-x-2">
//                                                                                 <div className="flex-shrink-0">
//                                                                                     <FiMessageSquare className="h-5 w-5 text-teal-600" />
//                                                                                 </div>
//                                                                                 <div className="flex-1 min-w-0">
//                                                                                     <p className="whitespace-pre-wrap font-medium">
//                                                                                         {request?.teacher_response}
//                                                                                     </p>
//                                                                                     <p className="text-xs mt-2">
//                                                                                         Responded on: {format(new Date(request.response_date), 'MMMM d, yyyy - h:mm a')}
//                                                                                     </p>
//                                                                                 </div>
//                                                                             </div>
//                                                                         </div>
//                                                                     }
//                                                                 </div>
//                                                             </motion.div>
//                                                         </td>
//                                                     </tr>
//                                                 )}
//                                             </React.Fragment>
//                                         ))}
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

// export default RTCourseTeacherTable;
