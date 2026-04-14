import React, { useState, useEffect, useRef, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { FaSearch, FaTimes, FaTimesCircle } from "react-icons/fa";
import { FiMessageSquare, FiAlertTriangle, FiSend, FiX } from "react-icons/fi";
import { format } from "date-fns";
import { Helmet } from "react-helmet-async";
import { X } from "react-feather";
import { UserPen, ArrowUpDown, ChevronLeft, ChevronRight, ChevronsUpDown, MoreHorizontal } from "lucide-react";
import useAuth from "../../../../Hooks/useAuth";
import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
import { showAlert } from "../../../../Utilities/alertConfig";
import SearchBar from "../../../../Shared/SearchBar/SearchBar";

const CourseTeacher = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);
    const [showResponseForm, setShowResponseForm] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [teacherResponse, setTeacherResponse] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [showDropdown, setShowDropdown] = useState(false);
    const [isSmallScreen, setIsSmallScreen] = useState(false);
    const [isMediumScreen, setIsMediumScreen] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);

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
        if (detailModalOpen || showResponseForm) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [detailModalOpen, showResponseForm]);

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

    // Fetch requests data using React Query
    const { data: requests = [], isLoading, error } = useQuery({
        queryKey: ['courseTeacherRequests', user?.email],
        queryFn: async () => {
            if (!user?.email) return [];
            const response = await axiosSecure.get(`/requests-from-course-teacher/mentor/${user.email}`);
            return response.data;
        },
        enabled: !!user?.email,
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
            queryClient.invalidateQueries(['courseTeacherRequests', user?.email]);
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

    // Get available statuses from current data in specific order
    const availableStatuses = useMemo(() => {
        const statusSet = new Set(requests.map(request => request.status));
        const existingStatuses = Array.from(statusSet);

        const desiredOrder = ['pending', 'accepted', 'rejected'];

        const orderedStatuses = desiredOrder.filter(status =>
            existingStatuses.includes(status)
        );

        return ['all', ...orderedStatuses];
    }, [requests]);

    // Filter requests based on search term and status filter
    const filteredRequests = requests.filter(request =>
        (request.student_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.teacher_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.course_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.course_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.request_title?.toLowerCase().includes(searchTerm.toLowerCase())) &&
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
            setExpandedRow(null);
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

    // Toggle row expansion with modal for small/medium screens
    const toggleRowExpansion = (request, e) => {
        if (e?.target?.closest('.no-expand')) {
            return;
        }

        // On small and medium screens, open modal instead of expanding row
        if (isSmallScreen || isMediumScreen) {
            setSelectedRequest(request);
            setDetailModalOpen(true);
            return;
        }

        // On larger screens, use the normal expand behavior
        const newExpandedRow = expandedRow === request.id ? null : request.id;
        setExpandedRow(newExpandedRow);
    };

    // Open response form
    const handleOpenResponseForm = (request, e) => {
        if (e) e.stopPropagation();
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
            pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-400', label: 'Pending' },
            accepted: { color: 'bg-green-100 text-green-800 border-green-400', label: 'Accepted' },
            rejected: { color: 'bg-red-100 text-red-800 border-red-400', label: 'Rejected' }
        };

        const config = statusConfig[status] || statusConfig.pending;
        return (
            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${config.color}`}>
                {config.label}
            </span>
        );
    };

    // Handle status header click - cycle through available filters only in specific order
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
            rejected: 'Rejected Only'
        };
        return statusConfig[statusFilter] || statusFilter;
    };

    // Get status header color configuration
    const getStatusHeaderConfig = () => {
        const statusConfig = {
            all: { textColor: 'text-white', borderColor: 'border-transparent' },
            pending: { textColor: 'text-yellow-300', borderColor: 'border-yellow-400' },
            accepted: { textColor: 'text-green-300', borderColor: 'border-green-400' },
            rejected: { textColor: 'text-red-300', borderColor: 'border-red-400' }
        };

        return statusConfig[statusFilter] || statusConfig.all;
    };

    const statusHeaderConfig = getStatusHeaderConfig();

    return (
        <div>
            <Helmet>
                <title>Requests From Course Teacher | Advisor Access | Smart Mentoring System</title>
            </Helmet>

            {/* Main Content */}
            <div className="bg-white rounded-xl customized-shadow border border-gray-200 p-4 self-start">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                    <div className="flex items-center gap-3">
                        <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                        <h3 className="text-xl text-teal-800 font-bold">
                            List of Requests From Course Teacher
                        </h3>
                    </div>

                    {/* Search Box */}
                    <SearchBar
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search by ID, course code, titles"
                        width="w-full md:w-64"
                        focusWidth="w-full md:w-[18.5rem]"
                    />

                    {/* <div className="w-full md:max-w-sm">
                        <div className="relative w-full">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FaSearch className="text-gray-600" />
                            </div>
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search by student id, course code, titles..."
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
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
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
                                : "Start by submitting a request to a course teacher"}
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
                                            <th className="px-4 py-2.5">SL</th>
                                            <th className="px-4 py-2.5">Student ID</th>
                                            <th className="px-4 py-2.5">Teacher Name</th>
                                            <th className="px-4 py-2.5">Course Code</th>
                                            <th className="px-4 py-2.5">Course Title</th>
                                            <th className="px-4 py-2.5">Request Title</th>
                                            <th
                                                className={`px-4 py-2.5 text-center ${availableStatuses.length > 1 ? 'cursor-pointer hover:bg-teal-900 transition-colors duration-200 group relative' : ''}`}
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
                                            <th className="px-4 py-2.5 text-center">Date</th>
                                            <th className="px-4 py-2.5 text-center">Action</th>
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
                                                        }`}
                                                    onClick={(e) => toggleRowExpansion(request, e)}
                                                >
                                                    <td
                                                        className={`px-6 py-2.5 ${expandedRow === request.id ? 'border-teal-700 border-l-4' :
                                                            request.status === 'pending' ? 'border-l-4 border-red-600' : ''}`}
                                                    >
                                                        {indexOfFirstItem + index + 1}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-teal-800 font-bold">{request.student_id}</td>
                                                    <td className="px-4 py-2.5">{request.teacher_name}</td>
                                                    <td className="px-4 py-2.5">{request.course_code}</td>
                                                    <td className="px-4 py-2.5">{request.course_title}</td>
                                                    <td className="px-4 py-2.5 font-semibold max-w-xs truncate">{request.request_title}</td>
                                                    <td className="px-4 py-2.5 text-center">
                                                        {getStatusBadge(request.status)}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-center">
                                                        {format(new Date(request.created_at), 'MMM d, yyyy')}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-center">
                                                        {request.status === 'pending' && (
                                                            <motion.button
                                                                whileTap={{ scale: 0.95 }}
                                                                onClick={(e) => handleOpenResponseForm(request, e)}
                                                                className="px-3 py-1.5 bg-gradient-to-r from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-br text-white rounded-lg transition-colors no-expand"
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

                                                {/* Row Expansion for Large Screens */}
                                                {!isSmallScreen && !isMediumScreen && expandedRow === request.id && (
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
                                                                        <h3 className="text-base font-bold text-teal-800">Request Details</h3>
                                                                        <button
                                                                            onClick={() => setExpandedRow(null)}
                                                                            className="flex items-center gap-1 p-1.5 md:px-3 md:py-2 text-sm bg-gradient-to-br from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-all duration-200 shadow-md hover:shadow-lg no-expand"
                                                                        >
                                                                            <FiX size={16} />
                                                                        </button>
                                                                    </div>

                                                                    {/* Dynamic grid columns based on mentor response availability */}
                                                                    <div className={`grid ${request?.teacher_response ? 'grid-cols-1 lg:grid-cols-4' : 'grid-cols-1 lg:grid-cols-3'} gap-5 items-start`}>
                                                                        {/* Student Details */}
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
                                                                            <p><span className="font-semibold mr-1">ID:</span> {request.student_id}</p>
                                                                            <p><span className="font-semibold mr-1">Name:</span> {request.student_name}</p>
                                                                            <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.student_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                                                {request.student_email}
                                                                            </a></p>
                                                                            <p><span className="font-semibold mr-1">Semester:</span> {request.semester}</p>
                                                                            <p><span className="font-semibold mr-1">Department:</span> {request.student_department}</p>
                                                                        </div>

                                                                        {/* Teacher Details */}
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Teacher Details:</h4>
                                                                            <p><span className="font-semibold mr-1">ID:</span> {request.teacher_id}</p>
                                                                            <p><span className="font-semibold mr-1">Name:</span> {request.teacher_name}</p>
                                                                            <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.teacher_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                                                {request.teacher_email}
                                                                            </a></p>
                                                                            <p><span className="font-semibold mr-1">Course Code:</span> {request.course_code}</p>
                                                                            <p><span className="font-semibold mr-1">Course Title:</span> {request.course_title}</p>
                                                                        </div>

                                                                        {/* Request Details */}
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
                                                                            <p><span className="font-semibold mr-1">Request Title:</span> {request.request_title}</p>
                                                                            <p><span className="font-semibold mr-1">Request Reason:</span> {request.request_reason}</p>
                                                                            <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(request.status)}</p>
                                                                            <p><span className="font-semibold mr-1">Submitted Date:</span> {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}</p>
                                                                            <p className="mt-2"><span className="font-semibold">Request Details:</span></p>
                                                                            <p className="bg-teal-100 shadow-md p-2 rounded-md border border-teal-400">{request.request_details}</p>
                                                                        </div>

                                                                        {/* Teacher Response */}
                                                                        {request?.teacher_response && (
                                                                            <div className="p-3 bg-teal-50 rounded-xl border border-teal-500 shadow-md h-auto">
                                                                                <div className="flex items-center justify-between mb-3">
                                                                                    <h4 className="font-bold text-teal-800">Your Response:</h4>
                                                                                    <div className="flex items-center gap-2">
                                                                                        {["accepted", "rejected"].includes(request?.status) && (
                                                                                            <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
                                                                                                Responded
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
                            <div className="bg-white rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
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
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold mr-1">ID:</span> {selectedRequest.student_id}</p>
                                                <p><span className="font-semibold mr-1">Name:</span> {selectedRequest.student_name}</p>
                                                <p><span className="font-semibold mr-1">Email:</span> {selectedRequest.student_email}</p>
                                                <p><span className="font-semibold mr-1">Semester:</span> {selectedRequest.semester}</p>
                                                <p><span className="font-semibold mr-1">Department:</span> {selectedRequest.student_department}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Teacher Details</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold mr-1">ID:</span> {selectedRequest.teacher_id}</p>
                                                <p><span className="font-semibold mr-1">Name:</span> {selectedRequest.teacher_name}</p>
                                                <p><span className="font-semibold mr-1">Email:</span> {selectedRequest.teacher_email}</p>
                                                <p><span className="font-semibold mr-1">Course Code:</span> {selectedRequest.course_code}</p>
                                                <p className="md:col-span-2"><span className="font-semibold mr-1">Course Title:</span> {selectedRequest.course_title}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Request Details</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold mr-1">Request Title:</span> {selectedRequest.request_title}</p>
                                                <p><span className="font-semibold mr-1">Request Reason:</span> {selectedRequest.request_reason}</p>
                                                <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(selectedRequest.status)}</p>
                                                <p><span className="font-semibold mr-1">Submitted Date:</span> {format(new Date(selectedRequest.created_at), 'MMMM d, yyyy, h:mm a')}</p>
                                                <p className="md:col-span-2 flex flex-col gap-2">
                                                    <span className="font-semibold">Request Details:</span>
                                                    <span className="bg-teal-50 shadow p-2 rounded-lg border border-teal-500">{selectedRequest.request_details}</span>
                                                </p>
                                            </div>
                                        </div>

                                        {/* Teacher Response */}
                                        {selectedRequest?.teacher_response && (
                                            <div className="space-y-2">
                                                <h4 className="font-bold text-teal-800 text-md">Your Response</h4>
                                                <div className="text-sm bg-teal-50 p-3 rounded-lg border border-teal-400 shadow-md">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <FiMessageSquare className="h-4 w-4 text-teal-600" />
                                                            <span className="font-semibold">Response</span>
                                                        </div>
                                                        {["accepted", "rejected"].includes(selectedRequest?.status) && (
                                                            <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
                                                                Responded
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

            {/* Teacher Response Form */}
            <AnimatePresence>
                {showResponseForm && selectedRequest && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-3 z-50"
                    >
                        <motion.div
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            className="bg-gradient-to-b from-teal-900 to-gray-950 border rounded-xl shadow-2xl p-4 w-full max-w-4xl max-h-[90vh] md:max-h-[100vh] overflow-y-auto"
                        >
                            {/* Form Header */}
                            <div className="flex items-center justify-between text-white pb-4">
                                <div className="flex items-center gap-3">
                                    <div className="bg-teal-100 p-2 rounded-lg">
                                        <FiMessageSquare className="h-5 w-5 text-teal-600" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold">Submit Response</h3>
                                    </div>
                                </div>
                                <button
                                    onClick={handleCancelResponse}
                                    className="p-2 hover:bg-teal-700 rounded-lg transition-colors"
                                    title="Cancel"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Request Information */}
                            <div className="mb-5 p-3 bg-teal-50 rounded-lg border border-teal-200">
                                <h4 className="font-semibold text-teal-800 mb-2">Request Information</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                    <div>
                                        Student: <span className="ml-1 font-medium">{selectedRequest.student_name} ({selectedRequest.student_id})</span>
                                    </div>
                                    <div>
                                        Course: <span className="ml-1 font-medium">{selectedRequest.course_code} - {selectedRequest.course_title}</span>
                                    </div>
                                    <div>
                                        Request Title: <span className="ml-1 font-medium">{selectedRequest.request_title}</span>
                                    </div>
                                    <div>
                                        Request Reason: <span className="ml-1 font-medium">{selectedRequest.request_reason}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Teacher Information (Auto-filled) */}
                            <div className="mb-5 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                <h4 className="font-semibold text-blue-800 mb-2">Your Information</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                    <div>
                                        Teacher ID: <span className="ml-1 font-medium">{user?.user_id}</span>
                                    </div>
                                    <div>
                                        Name: <span className="ml-1 font-medium">{user?.first_name} {user?.last_name}</span>
                                    </div>
                                    <div>
                                        Email: <span className="ml-1 font-medium">{user?.email}</span>
                                    </div>
                                    <div>
                                        Designation: <span className="ml-1 font-medium">{user?.designation}</span>
                                    </div>
                                    <div className="md:col-span-2">
                                        Department: <span className="ml-1 font-medium">{user?.department}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Response Form */}
                            <form className="space-y-5">
                                <div>
                                    <label className="block text-white font-medium mb-2">
                                        Your Response <span className="text-red-500">*</span>
                                    </label>
                                    <textarea
                                        value={teacherResponse}
                                        onChange={(e) => setTeacherResponse(e.target.value)}
                                        rows="6"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 placeholder:text-gray-800 resize-none"
                                        placeholder="Enter your detailed response to the request..."
                                        required
                                    />
                                    <p className="text-xs text-white">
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
                                        <FaTimesCircle className="hidden md:block h-4 w-4" />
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
                                                    <FiSend className="hidden md:block h-4 w-4" />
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
                                                    <FiSend className="hidden md:block h-4 w-4" />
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
    );
};

export default CourseTeacher;









// // 🔴 Final code (Another design)
// import React, { useState } from "react";
// import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
// import { motion, AnimatePresence } from "framer-motion";
// import { FaSearch, FaTimes, FaTimesCircle } from "react-icons/fa";
// import { FiMessageSquare, FiAlertTriangle, FiSend } from "react-icons/fi";
// import { format } from "date-fns";
// import { Helmet } from "react-helmet-async";
// import Swal from "sweetalert2";
// import { X } from "react-feather";
// import { UserPen } from "lucide-react";
// import useAuth from "../../../../Hooks/useAuth";
// import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
// import { showAlert } from "../../../../Utilities/alertConfig";

// // Custom SweetAlert2 configuration
// // const showAlert = {
// //     loading: () => {
// //         return Swal.fire({
// //             title: '<span class="text-xl md:text-2xl font-bold text-[#0d9488]">Processing<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
// //             html: 'Please wait while we submit your response.',
// //             icon: 'info',
// //             iconColor: '#0d9488',
// //             allowOutsideClick: false,
// //             showConfirmButton: false,
// //             backdrop: `
// //                 rgba(16,185,129,0.1)
// //                 center top
// //                 no-repeat
// //             `,
// //             customClass: {
// //                 popup: 'rounded-xl shadow-xl border border-white/30',
// //                 icon: 'scale-90 md:scale-100',
// //                 htmlContainer: 'text-base',
// //             },
// //         });
// //     },
// //     success: (title, text) => {
// //         Swal.fire({
// //             title: title,
// //             text: text,
// //             icon: "success",
// //             iconColor: '#0d9488',
// //             showConfirmButton: false,
// //             timer: 2000,
// //             backdrop: `
// //                 rgba(16,185,129,0.1)
// //                 center top
// //                 no-repeat
// //             `,
// //             customClass: {
// //                 popup: 'rounded-xl shadow-xl border border-white/30',
// //                 icon: 'scale-90 md:scale-100',
// //                 title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
// //                 htmlContainer: 'text-base',
// //             }
// //         });
// //     },
// //     warning: (title, text) => {
// //         Swal.fire({
// //             title: title,
// //             text: text,
// //             icon: 'warning',
// //             color: '#78350f',
// //             iconColor: '#d97706',
// //             confirmButtonText: 'Got it!',
// //             width: '32rem',
// //             padding: '2rem',
// //             customClass: {
// //                 confirmButton: `
// //                     bg-gradient-to-r from-amber-500 to-amber-600
// //                     text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
// //                     transition-all duration-300 focus:outline-none focus:ring-2
// //                     focus:ring-red-600 focus:ring-opacity-50
// //                 `,
// //                 popup: 'rounded-2xl shadow-xl border border-white/30',
// //                 icon: 'scale-90 md:scale-100',
// //                 title: 'text-xl md:text-2xl font-bold text-[#d97706]',
// //                 htmlContainer: 'text-base',
// //             },
// //             backdrop: `
// //                 rgba(251,191,36,0.1)
// //                 center top
// //                 no-repeat
// //             `,
// //             buttonsStyling: false
// //         });
// //     },
// //     error: (title, text) => {
// //         Swal.fire({
// //             title: title,
// //             text: text,
// //             icon: 'error',
// //             color: '#9f1d24',
// //             iconColor: '#dc2626',
// //             confirmButtonText: 'Try again',
// //             width: '32rem',
// //             padding: '2rem',
// //             customClass: {
// //                 confirmButton: `
// //                     bg-gradient-to-r from-red-500 to-red-600 text-sm md:text-base
// //                     text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
// //                     transition-all duration-300 focus:outline-none focus:ring-2
// //                     focus:ring-red-600 focus:ring-opacity-50
// //                 `,
// //                 popup: 'rounded-2xl shadow-xl border border-white/30',
// //                 icon: 'scale-90 md:scale-100',
// //                 title: 'text-xl md:text-2xl font-bold text-[#dc2626]',
// //                 htmlContainer: 'text-base',
// //             },
// //             backdrop: `
// //                 rgba(226, 55, 68, 0.1)
// //                 center top
// //                 no-repeat
// //             `,
// //             buttonsStyling: false
// //         });
// //     }
// // };

// const CourseTeacher = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const [searchTerm, setSearchTerm] = useState("");
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [showResponseForm, setShowResponseForm] = useState(false);
//     const [selectedRequest, setSelectedRequest] = useState(null);
//     const [teacherResponse, setTeacherResponse] = useState("");
//     const [submitting, setSubmitting] = useState(false);

//     // Fetch requests data using React Query
//     const { data: requests = [], isLoading, error } = useQuery({
//         queryKey: ['courseTeacherRequests', user?.email],
//         queryFn: async () => {
//             if (!user?.email) return [];
//             const response = await axiosSecure.get(`/requests-from-course-teacher/mentor/${user.email}`);
//             return response.data;
//         },
//         enabled: !!user?.email,
//     });

//     // Mutation for submitting teacher response
//     const submitResponseMutation = useMutation({
//         mutationFn: async (responseData) => {
//             const response = await axiosSecure.patch(`/requests-from-course-teacher/${responseData.requestId}/response`, {
//                 teacher_response: responseData.teacherResponse,
//                 status: responseData.status
//             });
//             return response.data;
//         },
//         onSuccess: () => {
//             // Invalidate and refetch requests data
//             queryClient.invalidateQueries(['courseTeacherRequests', user?.user_id]);
//             showAlert.success("Success!", "Response submitted successfully!");
//             handleCancelResponse();
//         },
//         onError: (error) => {
//             console.error("Error submitting response:", error);
//             showAlert.error("Error", "Failed to submit response. Please try again.");
//         },
//         onSettled: () => {
//             setSubmitting(false);
//         }
//     });

//     // Filter requests based on search term
//     const filteredRequests = requests.filter(request =>
//         request.student_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//         request.request_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//         request.teacher_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//         request.course_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//         request.request_reason?.toLowerCase().includes(searchTerm.toLowerCase())
//     );

//     // Toggle row expansion
//     const toggleRowExpansion = (id) => {
//         setExpandedRow(expandedRow === id ? null : id);
//     };

//     // Open response form
//     const handleOpenResponseForm = (request) => {
//         setSelectedRequest(request);
//         setTeacherResponse(request.teacher_response || "");
//         setShowResponseForm(true);
//     };

//     // Close response form
//     const handleCancelResponse = () => {
//         setShowResponseForm(false);
//         setSelectedRequest(null);
//         setTeacherResponse("");
//         setSubmitting(false);
//     };

//     // Submit teacher response
//     const handleSubmitResponse = async (e, status) => {
//         e.preventDefault();

//         if (!teacherResponse.trim()) {
//             showAlert.warning("Response Required", "Please provide a response before submitting.");
//             return;
//         }

//         try {
//             setSubmitting(true);
//             showAlert.loading();

//             const responseData = {
//                 requestId: selectedRequest.id,
//                 teacherResponse: teacherResponse,
//                 status: status
//             };

//             submitResponseMutation.mutate(responseData);

//         } catch (err) {
//             console.error("Error submitting response:", err);
//             showAlert.error("Error", "Failed to submit response. Please try again.");
//             setSubmitting(false);
//         }
//     };

//     // Get status badge color
//     const getStatusBadge = (status) => {
//         const statusConfig = {
//             pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Pending' },
//             accepted: { color: 'bg-green-100 text-green-800 border-green-200', label: 'Accepted' },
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

//     return (
//         <div>
//             <Helmet>
//                 <title>Requests From Course Teacher | Advisor Access | Smart Mentoring System</title>
//             </Helmet>

//             {/* Main Content */}
//             <div className="bg-white rounded-xl customized-shadow border border-gray-200 p-4">
//                 <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                     <div className="flex items-center gap-3">
//                         <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
//                         <h3 className="text-lg md:text-xl text-teal-800 font-bold">
//                             All Requests
//                         </h3>
//                     </div>

//                     {/* Search Box */}
//                     <div className="w-full md:w-5/12 lg:w-3/12">
//                         <div className="relative w-full">
//                             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                 <FaSearch className="text-gray-500" />
//                             </div>
//                             <input
//                                 type="text"
//                                 value={searchTerm}
//                                 onChange={(e) => setSearchTerm(e.target.value)}
//                                 placeholder="Search requests..."
//                                 className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
//                             />
//                             {searchTerm && (
//                                 <motion.button
//                                     initial={{ opacity: 0 }}
//                                     animate={{ opacity: 1 }}
//                                     exit={{ opacity: 0 }}
//                                     onClick={() => setSearchTerm("")}
//                                     className="absolute inset-y-0 right-0 pr-3 flex items-center"
//                                 >
//                                     <FaTimes className="text-gray-400 hover:text-gray-600" />
//                                 </motion.button>
//                             )}
//                         </div>
//                     </div>
//                 </div>

//                 {/* Table Content */}
//                 {error ? (
//                     <div className="text-center py-10 text-red-600">
//                         <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
//                             <FiAlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
//                             <h4 className="text-lg font-semibold text-red-800 mb-2">Error Loading Data</h4>
//                             <p className="text-red-600">{error.message}</p>
//                             <button
//                                 onClick={() => window.location.reload()}
//                                 className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
//                             >
//                                 Retry
//                             </button>
//                         </div>
//                     </div>
//                 ) : isLoading ? (
//                     <div className="flex justify-center items-center py-20">
//                         <div className="text-center">
//                             <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700 mx-auto mb-4"></div>
//                         </div>
//                     </div>
//                 ) : filteredRequests.length === 0 ? (
//                     <div className="text-center py-12">
//                         <svg className="mx-auto h-12 w-12 text-teal-700 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
//                         </svg>
//                         <h4 className="mt-2 text-lg font-medium">
//                             {searchTerm
//                                 ? "No requests match your search"
//                                 : "No requests submitted yet"}
//                         </h4>
//                         <p className="mt-1 text-gray-500">
//                             {searchTerm
//                                 ? "Try adjusting your search terms"
//                                 : "Start by submitting a request to a course teacher"}
//                         </p>
//                         {searchTerm && (
//                             <button
//                                 onClick={() => setSearchTerm("")}
//                                 className="mt-4 px-4 py-2 bg-teal-800 text-white rounded-lg hover:bg-teal-700 transition-colors"
//                             >
//                                 Clear Search
//                             </button>
//                         )}
//                     </div>
//                 ) : (
//                     <div className="overflow-x-auto">
//                         <div className="max-h-[70vh] overflow-y-auto">
//                             <table className="min-w-full text-sm border border-gray-200 whitespace-nowrap">
//                                 <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider sticky top-0 z-10">
//                                     <tr>
//                                         <th className="px-6 py-3">SL</th>
//                                         <th className="px-6 py-3">Student ID</th>
//                                         <th className="px-6 py-3">Teacher</th>
//                                         <th className="px-6 py-3">Course</th>
//                                         <th className="px-6 py-3">Request Title</th>
//                                         <th className="px-6 py-3 text-center">Status</th>
//                                         <th className="px-6 py-3 text-center">Date</th>
//                                         <th className="px-6 py-3 text-center">Action</th>
//                                     </tr>
//                                 </thead>
//                                 <tbody className="divide-y divide-gray-200">
//                                     {filteredRequests.map((request, index) => (
//                                         <React.Fragment key={request.id}>
//                                             <tr
//                                                 className={`cursor-pointer transition-colors duration-200 ${expandedRow === request.id ? 'bg-teal-50' : 'bg-white hover:bg-teal-50'}`}
//                                                 onClick={() => toggleRowExpansion(request.id)}
//                                             >
//                                                 <td
//                                                     className={`px-6 py-2.5 ${expandedRow === request.id ? 'border-teal-700 border-l-4' :
//                                                         request.status === 'pending' ? 'border-l-4 border-red-600' : ''}`}
//                                                 >
//                                                     {index + 1}
//                                                 </td>
//                                                 <td className="px-6 py-2.5 text-teal-800 font-semibold">
//                                                     {request.student_id}
//                                                 </td>
//                                                 <td className="px-6 py-2.5">
//                                                     <span className="w-40 line-clamp-1">{request.teacher_name}</span>
//                                                 </td>
//                                                 <td className="px-6 py-2.5">
//                                                     <span className="w-40 line-clamp-1">{request.course_code}</span>
//                                                 </td>
//                                                 <td className="px-6 py-2.5">
//                                                     <span className="w-40 line-clamp-1">{request.request_title}</span>
//                                                 </td>
//                                                 <td className="px-6 py-2.5 text-center">
//                                                     {getStatusBadge(request.status)}
//                                                 </td>
//                                                 <td className="px-6 py-2.5 text-center">
//                                                     {format(new Date(request.created_at), 'MMM d, yyyy')}
//                                                 </td>
//                                                 <td className="px-6 py-2.5 text-center">
//                                                     {request.status === 'pending' && (
//                                                         <motion.button
//                                                             whileTap={{ scale: 0.95 }}
//                                                             onClick={(e) => {
//                                                                 e.stopPropagation();
//                                                                 handleOpenResponseForm(request);
//                                                             }}
//                                                             className="px-3 py-1.5 bg-gradient-to-r from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-br text-white rounded-lg transition-colors"
//                                                         >
//                                                             <UserPen size={20} />
//                                                         </motion.button>
//                                                     )}
//                                                     {request.status !== 'pending' && (
//                                                         <span className="font-medium italic">
//                                                             Responded
//                                                         </span>
//                                                     )}
//                                                 </td>
//                                             </tr>

//                                             {/* Expanded Row Details */}
//                                             {expandedRow === request.id && (
//                                                 <tr>
//                                                     <td colSpan="8" className="p-0">
//                                                         <motion.div
//                                                             initial={{ opacity: 0, height: 0 }}
//                                                             animate={{ opacity: 1, height: 'auto' }}
//                                                             exit={{ opacity: 0, height: 0 }}
//                                                             transition={{ duration: 0.3 }}
//                                                             className="mt-4"
//                                                         >
//                                                             <div className="bg-teal-50 border border-teal-200 rounded-lg p-4 mx-6 mb-4">
//                                                                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//                                                                     {/* Student Details */}
//                                                                     <div>
//                                                                         <h4 className="font-bold text-teal-800 mb-1">
//                                                                             Student Information
//                                                                         </h4>
//                                                                         <div className="space-y-2 text-sm">
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Student ID:</span>
//                                                                                 <span>{request.student_id}</span>
//                                                                             </div>
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Name:</span>
//                                                                                 <span>{request.student_name}</span>
//                                                                             </div>
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Email:</span>
//                                                                                 <span className="break-all">{request.student_email}</span>
//                                                                             </div>
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Semester:</span>
//                                                                                 <span>{request.semester}</span>
//                                                                             </div>
//                                                                         </div>
//                                                                     </div>

//                                                                     {/* Teacher Details */}
//                                                                     <div>
//                                                                         <h4 className="font-bold text-teal-800 mb-1">
//                                                                             Teacher Information
//                                                                         </h4>
//                                                                         <div className="space-y-2 text-sm">
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Teacher ID:</span>
//                                                                                 <span>{request.teacher_id}</span>
//                                                                             </div>
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Name:</span>
//                                                                                 <span>{request.teacher_name}</span>
//                                                                             </div>
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Email:</span>
//                                                                                 <span className="break-all">{request.teacher_email}</span>
//                                                                             </div>
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Course Code:</span>
//                                                                                 <span>{request.course_code}</span>
//                                                                             </div>
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Course Title:</span>
//                                                                                 <span>{request.course_title}</span>
//                                                                             </div>
//                                                                         </div>
//                                                                     </div>

//                                                                     {/* Request Details */}
//                                                                     <div>
//                                                                         <h4 className="font-bold text-teal-800 mb-1">
//                                                                             Request Details
//                                                                         </h4>
//                                                                         <div className="space-y-2 text-sm">
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Title:</span>
//                                                                                 <span>{request.request_title}</span>
//                                                                             </div>
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Reason:</span>
//                                                                                 <span>{request.request_reason}</span>
//                                                                             </div>
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Status:</span>
//                                                                                 <span>{getStatusBadge(request.status)}</span>
//                                                                             </div>
//                                                                             <div className="flex gap-2">
//                                                                                 <span className="font-semibold">Request Send:</span>
//                                                                                 <span>
//                                                                                     {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}
//                                                                                 </span>
//                                                                             </div>
//                                                                         </div>
//                                                                     </div>
//                                                                 </div>

//                                                                 {/* Request Details Text */}
//                                                                 <div className="mt-4 text-sm">
//                                                                     <h5 className="font-semibold text-teal-800 mb-2">Request Description:</h5>
//                                                                     <div className="bg-white px-3 py-2 rounded-lg border border-teal-100 shadow-sm">
//                                                                         <p className="leading-relaxed">{request.request_details}</p>
//                                                                     </div>
//                                                                 </div>

//                                                                 {/* Teacher Response */}
//                                                                 {request.teacher_response && (
//                                                                     <div className="mt-4 text-sm">
//                                                                         <h5 className="font-semibold text-teal-800 mb-2">Your Response:</h5>
//                                                                         <div className="bg-white px-3 py-2 rounded-lg border border-teal-100 shadow-sm">
//                                                                             <p className="leading-relaxed font-medium">{request.teacher_response}</p>
//                                                                             {request.response_date && (
//                                                                                 <p className="text-xs mt-2">
//                                                                                     Responded on: {format(new Date(request.response_date), 'MMMM d, yyyy, h:mm a')}
//                                                                                 </p>
//                                                                             )}
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </div>
//                                                         </motion.div>
//                                                     </td>
//                                                 </tr>
//                                             )}
//                                         </React.Fragment>
//                                     ))}
//                                 </tbody>
//                             </table>
//                         </div>
//                     </div>
//                 )}
//             </div>

//             {/* Teacher Response Form */}
//             <AnimatePresence>
//                 {showResponseForm && selectedRequest && (
//                     <motion.div
//                         initial={{ opacity: 0 }}
//                         animate={{ opacity: 1 }}
//                         exit={{ opacity: 0 }}
//                         className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 z-50"
//                     >
//                         <motion.div
//                             initial={{ scale: 0.9 }}
//                             animate={{ scale: 1 }}
//                             exit={{ scale: 0.9 }}
//                             className="bg-white rounded-xl shadow-2xl p-5 w-full max-w-2xl max-h-[90vh] md:max-h-[100vh] overflow-y-auto"
//                         >
//                             {/* Form Header */}
//                             <div className="flex items-center justify-between pb-4">
//                                 <div className="flex items-center gap-3">
//                                     <div className="bg-teal-100 p-2 rounded-lg">
//                                         <FiMessageSquare className="h-5 w-5 text-teal-600" />
//                                     </div>
//                                     <div>
//                                         <h3 className="text-xl font-bold text-teal-800">Submit Response</h3>
//                                     </div>
//                                 </div>
//                                 <button
//                                     onClick={handleCancelResponse}
//                                     className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
//                                 >
//                                     <X size={20} />
//                                 </button>
//                             </div>

//                             {/* Request Information */}
//                             <div className="mb-5 p-3 bg-teal-50 rounded-lg border border-teal-200">
//                                 <h4 className="font-semibold text-teal-800 mb-2">Request Information</h4>
//                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
//                                     <div>
//                                         <span className="font-medium">Student:</span> {selectedRequest.student_name} ({selectedRequest.student_id})
//                                     </div>
//                                     <div>
//                                         <span className="font-medium">Course:</span> {selectedRequest.course_code} - {selectedRequest.course_title}
//                                     </div>
//                                     <div>
//                                         <span className="font-medium">Request Title:</span> {selectedRequest.request_title}
//                                     </div>
//                                     <div>
//                                         <span className="font-medium">Request Reason:</span> {selectedRequest.request_reason}
//                                     </div>
//                                 </div>
//                             </div>

//                             {/* Teacher Information (Auto-filled) */}
//                             <div className="mb-5 p-3 bg-blue-50 rounded-lg border border-blue-200">
//                                 <h4 className="font-semibold text-blue-800 mb-2">Your Information</h4>
//                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
//                                     <div>
//                                         <span className="font-medium">Teacher ID:</span> {user?.user_id}
//                                     </div>
//                                     <div>
//                                         <span className="font-medium">Name:</span> {user?.first_name} {user?.last_name}
//                                     </div>
//                                     <div>
//                                         <span className="font-medium">Email:</span> {user?.email}
//                                     </div>
//                                     <div>
//                                         <span className="font-medium">Designation:</span> {user?.designation}
//                                     </div>
//                                     <div className="md:col-span-2">
//                                         <span className="font-medium">Department:</span> {user?.department}
//                                     </div>
//                                 </div>
//                             </div>

//                             {/* Response Form */}
//                             <form className="space-y-4">
//                                 <div>
//                                     <label className="block font-medium mb-2">
//                                         Your Response <span className="text-red-500">*</span>
//                                     </label>
//                                     <textarea
//                                         value={teacherResponse}
//                                         onChange={(e) => setTeacherResponse(e.target.value)}
//                                         rows="6"
//                                         className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-700 focus:border-teal-700 resize-none"
//                                         placeholder="Enter your detailed response to the request..."
//                                         required
//                                     />
//                                     <p className="text-xs">
//                                         Please provide a clear and helpful response to the student's request.
//                                     </p>
//                                 </div>

//                                 {/* Action Buttons */}
//                                 <div className="flex flex-col sm:flex-row justify-between gap-3">
//                                     <button
//                                         type="button"
//                                         onClick={handleCancelResponse}
//                                         className="px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded-lg hover:bg-gray-300 transition-colors flex items-center justify-center gap-2"
//                                     >
//                                         <FaTimesCircle className="h-4 w-4" />
//                                         Cancel
//                                     </button>
//                                     <div className="flex gap-3">
//                                         <button
//                                             type="button"
//                                             onClick={(e) => handleSubmitResponse(e, 'accepted')}
//                                             disabled={submitting || !teacherResponse.trim()}
//                                             className="flex-1 md:flex-none px-4 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
//                                         >
//                                             {submitting ? (
//                                                 <>
//                                                     <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                                     </svg>
//                                                     Processing...
//                                                 </>
//                                             ) : (
//                                                 <>
//                                                     <FiSend className="h-4 w-4" />
//                                                     Approve & Send
//                                                 </>
//                                             )}
//                                         </button>
//                                         <button
//                                             type="button"
//                                             onClick={(e) => handleSubmitResponse(e, 'rejected')}
//                                             disabled={submitting || !teacherResponse.trim()}
//                                             className="flex-1 md:flex-none px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
//                                         >
//                                             {submitting ? (
//                                                 <>
//                                                     <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                                     </svg>
//                                                     Processing...
//                                                 </>
//                                             ) : (
//                                                 <>
//                                                     <FiSend className="h-4 w-4" />
//                                                     Reject & Send
//                                                 </>
//                                             )}
//                                         </button>
//                                     </div>
//                                 </div>
//                             </form>
//                         </motion.div>
//                     </motion.div>
//                 )}
//             </AnimatePresence>
//         </div>
//     );
// };

// export default CourseTeacher;
