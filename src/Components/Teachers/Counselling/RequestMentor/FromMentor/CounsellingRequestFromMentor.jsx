import React, { useContext, useState, useRef, useEffect } from "react";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import { AuthContext } from "../../../../../Providers/AuthProviders";
import { Helmet } from "react-helmet-async";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import Swal from "sweetalert2";
import { FiMessageSquare, FiSend, FiX } from "react-icons/fi";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { FaBan, FaSearch, FaWindowClose } from "react-icons/fa";
import { ArrowUpDown, ChevronLeft, ChevronRight, ChevronsUpDown, MoreHorizontal, X } from "lucide-react";
import SearchBar from "../../../../../Shared/SearchBar/SearchBar";

// Utility functions for time conversion
const convertToBangladeshTime = (utcDate) => {
    const date = new Date(utcDate);
    date.setHours(date.getHours() + 6);
    return date;
};

const formatBangladeshDate = (dateString) => {
    return convertToBangladeshTime(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
};

const formatBangladeshTime = (dateString) => {
    return convertToBangladeshTime(dateString).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
};

const CounsellingRequestFromMentor = () => {
    const axiosSecure = useAxiosSecure();
    const { user } = useContext(AuthContext);
    const [sortOption, setSortOption] = useState('recent');
    const [expandedRow, setExpandedRow] = useState(null);
    const [isSmallScreen, setIsSmallScreen] = useState(false);
    const [isMediumScreen, setIsMediumScreen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [responseRequest, setResponseRequest] = useState(null);
    const [originalRequest, setOriginalRequest] = useState(null);
    const [responseDetails, setResponseDetails] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [searchText, setSearchText] = useState("");
    const [statusFilter, setStatusFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(12);
    const [showDropdown, setShowDropdown] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const tableContainerRef = useRef(null);
    const dropdownRef = useRef(null);
    const rowRefs = useRef({});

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

    // Reset to first page when search text changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchText]);

    // Fetch counselling requests
    const { data: requests = [], isLoading, isError, refetch } = useQuery({
        queryKey: ['counselling-requests', user?.email, sortOption],
        queryFn: async () => {
            const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}?sort=${sortOption}`);
            return res.data;
        },
        enabled: !!user?.email
    });

    // Fetch response data for ALL requests to ensure modal has access to responses
    const { data: responsesData = {} } = useQuery({
        queryKey: ['counselling-responses-all', requests.map(r => r.id)],
        queryFn: async () => {
            if (requests.length === 0) return {};

            const responses = await Promise.all(
                requests.map(async (request) => {
                    try {
                        const res = await axiosSecure.get(`/requests-from-mentor/${request.id}`);
                        return [request.id, res.data[0] || null];
                    } catch (error) {
                        console.error(`Error fetching response for request ${request.id}:`, error);
                        return [request.id, null];
                    }
                })
            );

            return Object.fromEntries(responses);
        },
        enabled: requests.length > 0
    });

    // Frontend search function
    const searchRequests = (requests, searchText) => {
        if (!searchText.trim()) return requests;

        const searchLower = searchText.toLowerCase();
        return requests.filter(request =>
            request.student_id?.toLowerCase().includes(searchLower) ||
            request.student_name?.toLowerCase().includes(searchLower) ||
            request.student_email?.toLowerCase().includes(searchLower) ||
            request.student_department?.toLowerCase().includes(searchLower) ||
            request.student_semester?.toLowerCase().includes(searchLower) ||
            request.counselling_reason?.toLowerCase().includes(searchLower) ||
            request.counselling_title?.toLowerCase().includes(searchLower) ||
            request.requester_name?.toLowerCase().includes(searchLower)
        );
    };

    // Status filter handler - 3 click cycle
    const handleStatusFilter = () => {
        setStatusFilter(current => {
            if (current === 'all') return 'pending';
            if (current === 'pending') return 'approved';
            return 'all';
        });
    };

    // Filter requests based on status filter and search
    const filteredRequests = React.useMemo(() => {
        let filtered = requests;

        if (searchText.trim()) {
            filtered = searchRequests(filtered, searchText);
        }

        if (statusFilter !== 'all') {
            filtered = filtered.filter(request => request.status === statusFilter);
        }

        return filtered;
    }, [requests, statusFilter, searchText]);

    // Get status filter indicator color
    const getStatusFilterColor = () => {
        switch (statusFilter) {
            case 'pending':
                return 'text-yellow-400';
            case 'approved':
                return 'text-green-400';
            default:
                return '';
        }
    };

    // Get status filter indicator bar color
    const getStatusFilterBarColor = () => {
        switch (statusFilter) {
            case 'pending':
                return 'bg-yellow-400';
            case 'approved':
                return 'bg-green-400';
            default:
                return '';
        }
    };

    // Pagination calculations
    const totalItems = filteredRequests.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    // Get current page items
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

    const handleSearchChange = (e) => {
        setSearchText(e.target.value);
    };

    // Handle row click with small/medium screen modal
    const handleRowClick = (request, e) => {
        if (e.target.closest('.no-expand')) {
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

    const handleEditClick = (request, e) => {
        e.stopPropagation();
        if (request.status === 'approved') return;

        setResponseRequest({ ...request });
        setOriginalRequest({ ...request });
        setResponseDetails("");
        setIsEditModalOpen(true);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setResponseRequest(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const hasChanges = () => {
        if (!originalRequest || !responseRequest) return false;
        return (
            originalRequest.counselling_details !== responseRequest.counselling_details
        );
    };

    // Mutation for updating request status
    const { mutateAsync: updateRequestStatus } = useMutation({
        mutationFn: async ({ id, status }) => {
            const res = await axiosSecure.patch(`/requests-to-mentor/${id}`, { status });
            return res.data;
        },
        onSuccess: () => {
            refetch();
        },
        onError: (error) => {
            console.error('Update error:', error);
            Swal.fire({
                title: 'Update Error',
                text: `Failed to update request status: ${error.message}`,
                icon: 'error',
                color: '#7f1d1d',
                iconColor: '#dc2626',
                confirmButtonText: 'Try again',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `
                        bg-gradient-to-r from-red-500 to-red-600
                        text-white font-medium py-2.5 px-6 rounded-lg
                        shadow-md hover:shadow-lg transition-all duration-300
                    `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                },
                backdrop: `
                    rgba(226, 55, 68, 0.1)
                    center top
                    no-repeat
                `,
                buttonsStyling: false
            });
        }
    });

    // Mutation for creating response
    const { mutateAsync: createResponse } = useMutation({
        mutationFn: async (responseData) => {
            const res = await axiosSecure.post('/requests-from-mentor', responseData);
            return res.data;
        },
        onError: (error) => {
            console.error('Create response error:', error);
            Swal.fire({
                title: 'Submission Error',
                text: `Failed to submit response: ${error.message}`,
                icon: 'error',
                color: '#7f1d1d',
                iconColor: '#dc2626',
                confirmButtonText: 'Try again',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `
                        bg-gradient-to-r from-red-500 to-red-600
                        text-white font-medium py-2.5 px-6 rounded-lg
                        shadow-md hover:shadow-lg transition-all duration-300
                    `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                },
                backdrop: `
                    rgba(226, 55, 68, 0.1)
                    center top
                    no-repeat
                `,
                buttonsStyling: false
            });
        }
    });

    const handleEditSubmit = async (e) => {
        e.preventDefault();

        if (!hasChanges() && !responseDetails.trim()) {
            Swal.fire({
                title: 'No Changes Made',
                text: 'You have not made any changes to the request or added a response.',
                icon: 'info',
                iconColor: '#d97706',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    title: 'text-xl md:text-2xl font-bold text-amber-600',
                    icon: 'scale-100',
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

        const confirmResult = await Swal.fire({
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
                title: 'text-xl md:text-2xl font-bold text-teal-600',
                icon: 'scale-100',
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
        });

        if (!confirmResult.isConfirmed) {
            return;
        }

        setSubmitting(true);
        Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-600">Responding<span class="dot-animate inline-block w-[2ch] text-teal-600 text-left">.</span></span>',
            html: 'Please wait while we submit your counselling request response.',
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
                icon: 'scale-100',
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

        try {
            // If response details are provided, create a response
            if (responseDetails.trim()) {
                await updateRequestStatus({ id: responseRequest.id, status: 'approved' });

                const responseData = {
                    original_request_id: responseRequest.id,
                    student_id: responseRequest.student_id,
                    student_name: responseRequest.student_name,
                    student_email: responseRequest.student_email,
                    student_phone: responseRequest.student_phone,
                    student_department: responseRequest.student_department,
                    student_semester: responseRequest.student_semester,
                    requester_name: responseRequest.requester_name,
                    requester_id: responseRequest.requester_id,
                    requester_email: responseRequest.requester_email,
                    requester_phone: responseRequest.requester_phone,
                    requester_designation: responseRequest.requester_designation,
                    requester_department: responseRequest.requester_department,
                    counselling_reason: responseRequest.counselling_reason,
                    counselling_title: `Re: ${responseRequest.counselling_title}`,
                    counselling_details: responseDetails,
                    mentor_id: user?.user_id || user?.id,
                    mentor_name: `${user?.first_name} ${user?.last_name}`,
                    mentor_email: user?.email,
                    mentor_phone: user?.phone_number,
                    mentor_designation: user?.designation,
                    mentor_department: user?.department,
                    status: 'approved',
                    is_read: false
                };

                await createResponse(responseData);
            }

            // If request details were changed, update the request
            if (hasChanges()) {
                await updateRequest(responseRequest);
            }

            Swal.fire({
                icon: 'success',
                iconColor: '#0d9488',
                title: responseDetails.trim() ? 'Response Sent Successfully' : 'Request Updated Successfully',
                text: responseDetails.trim()
                    ? 'Your response has been sent to the student'
                    : 'The counseling request has been updated',
                showConfirmButton: false,
                timer: 2000,
                backdrop: `
                    rgba(16,185,129,0.1)
                    url("/images/confetti-teal.svg")
                    center top
                    no-repeat
                `,
                customClass: {
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    title: 'text-2xl font-bold text-teal-600',
                    htmlContainer: 'text-base'
                },
            });

            // Reset form and close modal
            setIsEditModalOpen(false);
            setResponseRequest(null);
            setResponseDetails("");
            setSubmitting(false);
            await refetch();

        } catch (error) {
            setSubmitting(false);
            Swal.fire({
                title: 'Submission Error',
                text: `An error occurred while processing your request: ${error.message}`,
                icon: 'error',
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
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-600',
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

    if (isError) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p className="text-red-500">Failed to load counseling requests. Please try again later.</p>
            </div>
        );
    }

    return (
        <div className='pt-20 pb-8 min-h-screen'>
            <Helmet>
                <title>Counselling Request From Mentor | Smart Mentoring System</title>
            </Helmet>

            <div className="px-3 lg:px-4">
                <div className="bg-white rounded-xl customized-shadow border border-gray-200 p-4 self-start">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-800 rounded-full"></div>
                            <h3 className="text-xl font-bold text-teal-800">
                                List of Counselling Request From Mentor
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
                                    <FaSearch className="text-gray-600" />
                                </div>
                                <input
                                    type="text"
                                    value={searchText}
                                    onChange={handleSearchChange}
                                    placeholder="Search by id, name or semester..."
                                    className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-400 rounded-lg placeholder:text-black focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                                />
                            </div>
                        </div> */}
                    </div>

                    {/* Table */}
                    <div className="w-full mx-auto overflow-x-auto max-h-[72vh] lg:max-h-[74vh] relative" ref={tableContainerRef}>
                        <table className="w-full text-sm text-left border border-gray-200">
                            <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white uppercase whitespace-nowrap sticky -top-[1px] z-10">
                                <tr>
                                    <th className="px-4 py-3 border-b">SL</th>
                                    <th className="px-4 py-3 border-b">Student Id</th>
                                    <th className="px-4 py-3 border-b">Student Name</th>
                                    <th className="px-4 py-3 border-b">Student Email</th>
                                    {/* <th className="px-4 py-3 border-b">Student Department</th> */}
                                    <th className="px-4 py-3 border-b text-center">Semester</th>
                                    <th className="px-4 py-3 border-b">Reason Title</th>
                                    <th className="px-4 py-3 border-b">Request Date</th>
                                    <th
                                        className="px-4 py-3 border-b text-center cursor-pointer select-none hover:bg-teal-900 transition-colors duration-200 relative"
                                        onClick={handleStatusFilter}
                                        title="Click to filter: All → Pending → Approved → All"
                                    >
                                        <div
                                            className={`flex items-center justify-center gap-1 transition-all duration-200 ${getStatusFilterColor()}`}
                                        >
                                            <span>Status</span>
                                            <ArrowUpDown size={14} />
                                        </div>

                                        {(statusFilter === 'pending' || statusFilter === 'approved') && (
                                            <div
                                                className={`absolute bottom-0 left-0 w-full h-1 ${getStatusFilterBarColor()}`}
                                            ></div>
                                        )}
                                    </th>
                                    <th className="px-4 py-3 text-center border-b">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={11} className="text-center py-32">
                                            <div className="flex flex-col justify-center items-center gap-3">
                                                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
                                            </div>
                                        </td>
                                    </tr>
                                ) : currentItems.length > 0 ? (
                                    currentItems.map((request, index) => (
                                        <React.Fragment key={request.id}>
                                            <tr
                                                ref={el => rowRefs.current[request.id] = el}
                                                className={`cursor-pointer transition-all duration-200 whitespace-nowrap group ${expandedRow === request.id
                                                    ? 'bg-gradient-to-r from-teal-50 to-teal-50 border-l-4 border-teal-800 shadow-inner'
                                                    : 'bg-white hover:bg-teal-50'
                                                    } ${request.status === 'pending' ? 'border-l-4 border-red-600' : ''}`}
                                                onClick={(e) => handleRowClick(request, e)}
                                            >
                                                <td className="px-4 py-2.5 border-b">
                                                    {indexOfFirstItem + index + 1}
                                                </td>
                                                <td className="px-4 py-2.5 border-b text-teal-800 font-bold">{request.student_id}</td>
                                                <td className="px-4 py-2.5 border-b">{request.student_name}</td>
                                                <td className="px-4 py-2.5 border-b">{request.student_email}</td>
                                                {/* <td className="px-4 py-2.5 border-b">{request.student_department}</td> */}
                                                <td className="px-4 py-2.5 border-b text-center">
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800 border border-teal-400">
                                                        {request.student_semester}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2.5 border-b font-semibold">{request.counselling_reason}</td>
                                                <td className="px-4 py-2.5 border-b">
                                                    {format(new Date(request.request_date || request.updated_at), 'MMMM d, yyyy')}
                                                </td>
                                                <td className="px-4 py-2.5 border-b text-center">
                                                    {request.status === 'pending' && (
                                                        <span className="px-2 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800 border border-yellow-400 ring-1 ring-yellow-300">
                                                            Pending
                                                        </span>
                                                    )}
                                                    {request.status === 'approved' && (
                                                        <span className="px-2 py-1 rounded-full text-xs font-bold bg-green-100 text-green-800 border border-green-400">
                                                            Accepted & Responded
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-2.5 text-center border-b">
                                                    <button
                                                        onClick={(e) => handleEditClick(request, e)}
                                                        className={`px-3 py-2 text-white font-medium rounded-md transition-colors duration-200 no-expand ${request.status === 'approved'
                                                            ? 'bg-gray-400 cursor-not-allowed'
                                                            : 'bg-teal-900 hover:scale-105'
                                                            }`}
                                                        disabled={request.status === 'approved'}
                                                    >
                                                        <FiSend />
                                                    </button>
                                                </td>
                                            </tr>

                                            {/* Row Expansion for Large Screens */}
                                            {!isSmallScreen && !isMediumScreen && expandedRow === request.id && (
                                                <tr className="bg-teal-50">
                                                    <td colSpan="10" className="px-3 py-3 border">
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
                                                                        <X size={16} />
                                                                    </button>
                                                                </div>

                                                                {/* Dynamic grid columns based on mentor response availability */}
                                                                <div className={`grid ${responsesData[request.id] ? 'grid-cols-1 lg:grid-cols-4' : 'grid-cols-1 lg:grid-cols-3'} gap-5 items-start`}>
                                                                    <div className="space-y-1.5">
                                                                        <h4 className="font-bold text-teal-800 mb-1">Student Information</h4>
                                                                        <p><span className="font-semibold mr-1">ID:</span> {request.student_id}</p>
                                                                        <p><span className="font-semibold mr-1">Name:</span> {request.student_name}</p>
                                                                        <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.student_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                                            {request.student_email}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Phone:</span> <a href={`tel:${request.student_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                                            {request.student_phone}
                                                                        </a></p>
                                                                        <p><span className="font-semibold mr-1">Semester:</span> {request.student_semester}</p>
                                                                        <p><span className="font-semibold mr-1">Department:</span> {request.student_department}</p>
                                                                    </div>
                                                                    <div className="space-y-1.5">
                                                                        <h4 className="font-bold text-teal-800 mb-1">Requester Information</h4>
                                                                        <p><span className="font-semibold mr-1">ID:</span> {request.requester_id}</p>
                                                                        <p><span className="font-semibold mr-1">Name:</span> {request.requester_name}</p>
                                                                        <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.requester_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                                            {request.requester_email}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Phone:</span> <a href={`tel:${request.requester_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                                            {request.requester_phone}
                                                                        </a></p>
                                                                        <p><span className="font-semibold mr-1">Designation:</span> {request.requester_designation}</p>
                                                                        <p><span className="font-semibold mr-1">Department:</span> {request.requester_department}</p>
                                                                    </div>
                                                                    <div className="space-y-1.5">
                                                                        <h4 className="font-bold text-teal-800 mb-1">Counselling Request Information</h4>
                                                                        <p><span className="font-semibold mr-1">Reason:</span> {request.counselling_reason}</p>
                                                                        <p><span className="font-semibold mr-1">Title:</span> {request.counselling_title}</p>
                                                                        <p><span className="font-semibold mr-1">Status:</span>
                                                                            <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold shadow-sm ${request.status === 'pending'
                                                                                ? 'bg-yellow-100 text-yellow-800 border border-yellow-500'
                                                                                : 'bg-green-100 text-green-800 border border-green-500'
                                                                                }`}>
                                                                                {request.status === 'pending' ? 'Pending' : 'Accepted & Responded'}
                                                                            </span>
                                                                        </p>
                                                                        <p><span className="font-semibold mr-1">Request Date:</span> {format(new Date(request.request_date), "MMMM d, yyyy 'at' h:mm a")}</p>
                                                                        {request.updated_at && (
                                                                            <p><span className="font-semibold mr-1">Last Updated:</span> {format(new Date(request.updated_at), "MMMM d, yyyy 'at' h:mm a")}</p>
                                                                        )}
                                                                        <p className="mt-2"><span className="font-semibold">Request Details:</span></p>
                                                                        <p className="bg-teal-50 shadow-md p-2 rounded-lg border border-teal-400">{request.counselling_details}</p>
                                                                    </div>
                                                                    {/* Mentor Response - Conditionally rendered */}
                                                                    {responsesData[request.id] && (
                                                                        <div className="p-3 bg-teal-50 rounded-lg border border-teal-500 shadow-md h-auto">
                                                                            <div className="flex items-center justify-between mb-3">
                                                                                <h4 className="font-bold text-teal-800">Mentor's Response:</h4>
                                                                                <div className="flex items-center gap-2">
                                                                                    {!responsesData[request.id].is_read && (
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
                                                                                        {responsesData[request.id].counselling_details}
                                                                                    </p>
                                                                                </div>
                                                                            </div>
                                                                            <p className="text-xs mt-3">
                                                                                Responded on: {format(new Date(responsesData[request.id].created_at), 'MMMM d, yyyy - h:mm a')}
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
                                        <td colSpan={11} className="text-center py-20">
                                            <div className="text-lg font-medium">
                                                {searchText
                                                    ? `No counselling requests found matching "${searchText}".`
                                                    : statusFilter === 'all'
                                                        ? 'No counselling requests found.'
                                                        : `No ${statusFilter} counselling requests found.`
                                                }
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Stats and Controls - Only show if there are items to paginate */}
                    {filteredRequests.length > 0 && totalPages > 1 && (
                        <div className="flex flex-col md:flex-row justify-between items-center gap-5 md:gap-3 mt-4 px-4 py-3 bg-white rounded-lg border drop-shadow">
                            <div className="hidden md:block text-sm bg-white">
                                Showing <strong>{indexOfFirstItem + 1}-{Math.min(indexOfLastItem, totalItems)}</strong> of{" "} <strong>{totalItems}</strong>
                                {statusFilter !== 'all' && (
                                    <span className="ml-2 text-teal-800 font-medium capitalize">
                                        ({statusFilter} only)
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
                                    className="flex items-center gap-2 px-2 py-1 lg:py-1.5 bg-white border border-gray-400 rounded-lg text-sm font-semibold hover:bg-teal-50 hover:border-teal-500 transition-all duration-200"
                                >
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
                                            className="absolute bottom-full mb-2 left-0 w-full bg-white border border-teal-300 rounded-lg shadow-lg z-20 overflow-hidden"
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
                                <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-gray-200 drop-shadow transition-all duration-300">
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
                                                <p><span className="font-semibold">ID:</span> <span className="ml-1">{selectedRequest.student_id}</span></p>
                                                <p><span className="font-semibold">Name:</span> <span className="ml-1">{selectedRequest.student_name}</span></p>
                                                <p><span className="font-semibold">Email:</span> <a href={`mailto:${selectedRequest.student_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                    {selectedRequest.student_email}
                                                </a></p>
                                                <p><span className="font-semibold">Phone:</span> <a href={`tel:${selectedRequest.student_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                    {selectedRequest.student_phone}
                                                </a></p>
                                                <p><span className="font-semibold">Semester:</span> <span className="ml-1">{selectedRequest.student_semester}</span></p>
                                                <p><span className="font-semibold">Department:</span> <span className="ml-1">{selectedRequest.student_department}</span></p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Requester Information</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold">ID:</span> <span className="ml-1">{selectedRequest.requester_id}</span></p>
                                                <p><span className="font-semibold">Name:</span> <span className="ml-1">{selectedRequest.requester_name}</span></p>
                                                <p><span className="font-semibold">Designation:</span> <span className="ml-1">{selectedRequest.requester_designation}</span></p>
                                                <p><span className="font-semibold">Email:</span> <a href={`mailto:${selectedRequest.requester_email}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                    {selectedRequest.requester_email}
                                                </a></p>
                                                <p><span className="font-semibold">Phone:</span> <a href={`tel:${selectedRequest.requester_phone}`} className="ml-1 text-blue-600 font-medium hover:text-blue-800">
                                                    {selectedRequest.requester_phone}
                                                </a></p>
                                                <p><span className="font-semibold">Department:</span> <span className="ml-1">{selectedRequest.requester_department}</span></p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Counselling Request Information</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold">Reason:</span> <span className="ml-1">{selectedRequest.counselling_reason}</span></p>
                                                <p><span className="font-semibold">Title:</span> <span className="ml-1">{selectedRequest.counselling_title}</span></p>
                                                <p><span className="font-semibold">Details:</span> <span className="ml-1">{selectedRequest.counselling_details}</span></p>
                                                <p>
                                                    <span className="font-semibold">Request Date:</span>
                                                    <span className="ml-1">
                                                        {format(new Date(selectedRequest.request_date), "MMMM d, yyyy 'at' h:mm a")}
                                                    </span>
                                                </p>

                                                {selectedRequest.updated_at &&
                                                    new Date(selectedRequest.updated_at).getTime() !==
                                                    new Date(selectedRequest.request_date).getTime() && (
                                                        <p>
                                                            <span className="font-semibold">Last Updated:</span>
                                                            <span className="ml-1">
                                                                {format(new Date(selectedRequest.updated_at), "MMMM d, yyyy 'at' h:mm a")}
                                                            </span>
                                                        </p>
                                                    )}
                                                <p className="flex items-center">
                                                    <span className="font-semibold">Status:</span>
                                                    <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold shadow-sm ${selectedRequest.status === 'pending'
                                                        ? 'bg-orange-100 text-orange-800 border border-orange-500'
                                                        : 'bg-green-100 text-green-800 border border-green-500'
                                                        }`}>
                                                        {selectedRequest.status === 'pending' ? 'Pending' : 'Accepted & Responded'}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>

                                        {/* Display Counselling response if available */}
                                        {responsesData[selectedRequest.id] && (
                                            <div className="space-y-2">
                                                <h4 className="font-bold text-teal-800 text-md">Counselling Response</h4>
                                                <div className="space-y-1.5 text-sm bg-teal-50 p-3 rounded-lg border border-teal-500 shadow-md">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <FiMessageSquare className="h-4 w-4 text-teal-600" />
                                                            <span className="font-semibold">Response</span>
                                                        </div>
                                                        {!responsesData[selectedRequest.id].is_read && (
                                                            <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-semibold">
                                                                New
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="whitespace-pre-wrap font-medium">
                                                        {responsesData[selectedRequest.id].counselling_details}
                                                    </p>
                                                    <p className="text-xs mt-2">
                                                        Responded on: {format(new Date(responsesData[selectedRequest.id].created_at), "MMMM d, yyyy 'at' h:mm a")}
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

            {/* Combined Edit and Response Modal */}
            <AnimatePresence>
                {isEditModalOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
                            onClick={() => {
                                setIsEditModalOpen(false);
                                toast.success("Respond Counseling Request Modal Closed", {
                                    icon: <FaWindowClose className="text-blue-600 text-lg" />
                                });
                            }}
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
                            className="fixed inset-0 flex items-start md:items-center justify-center z-50 px-3 mt-5 md:mt-0"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-teal-100">
                                {/* Sticky Header */}
                                <div className="sticky top-0 z-20 bg-gradient-to-r from-teal-800 to-teal-950 text-white rounded-t-xl shadow-md">
                                    <div className="flex items-center justify-between px-4 py-2 lg:p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="hidden md:block p-2 bg-white/20 rounded-lg">
                                                <FiMessageSquare className="h-5 w-5 text-white" />
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-semibold text-white">
                                                    {responseRequest?.status === 'pending' ? 'Respond to Counseling Request' : 'Edit Counseling Request'}
                                                </h3>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => {
                                                setIsEditModalOpen(false);
                                                toast.success("Respond Counseling Request Modal Closed", {
                                                    icon: <FaWindowClose className="text-blue-600 text-lg" />
                                                });
                                            }}
                                            className="p-2 hover:bg-white/20 rounded-lg transition-all duration-200 group"
                                        >
                                            <FiX className="h-5 w-5 text-white group-hover:scale-110 transition-transform" />
                                        </button>
                                    </div>
                                </div>

                                {/* Form Content */}
                                <div className="p-4 overflow-hidden">
                                    {responseRequest && (
                                        <form onSubmit={handleEditSubmit} className="space-y-5">
                                            {responseRequest.status === 'pending' && (
                                                <div className="space-y-3">
                                                    <label className="block text-sm font-bold text-teal-800 uppercase tracking-wide">
                                                        Your Response <span className="text-red-500">*</span>
                                                    </label>
                                                    <div className="relative">
                                                        <div className="absolute top-3 left-3">
                                                            <FiMessageSquare className="h-6 w-6 text-teal-600" />
                                                        </div>
                                                        <textarea
                                                            rows={6}
                                                            value={responseDetails}
                                                            onChange={(e) => setResponseDetails(e.target.value)}
                                                            className="w-full pl-12 pr-4 py-3 border-2 border-teal-500 rounded-xl focus:border-teal-600 focus:ring-1 focus:ring-teal-600 focus:outline-none bg-white resize-none placeholder-gray-400 transition-colors duration-200"
                                                            placeholder="Write your detailed response to the student's counseling request..."
                                                            required
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {/* Action Buttons */}
                                            <div className="flex flex-col sm:flex-row gap-3">
                                                <motion.button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsEditModalOpen(false);
                                                        toast.success("Respond Counseling Request Canceled", {
                                                            icon: <FaBan className="text-red-600 text-lg" />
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
                                                    // whileHover={{ scale: 1.02 }}
                                                    whileTap={{ scale: 0.98 }}
                                                    disabled={submitting || (responseRequest.status === 'pending' && !responseDetails.trim())}
                                                    className={`flex-1 px-6 py-3 text-white font-semibold rounded-xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2 ${submitting || (responseRequest.status === 'pending' && !responseDetails.trim())
                                                        ? 'bg-gray-400 cursor-not-allowed'
                                                        : 'bg-gradient-to-bl from-teal-800 to-teal-950 hover:bg-gradient-to-br hover:shadow-xl'
                                                        }`}
                                                >
                                                    {submitting ? (
                                                        <>
                                                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                                            Processing...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <FiSend className="w-4 h-4" />
                                                            {responseRequest.status === 'pending' ? 'Send Response' : 'Update Request'}
                                                        </>
                                                    )}
                                                </motion.button>
                                            </div>

                                            {/* Request Info Summary */}
                                            {/* <div className="bg-teal-50 rounded-lg p-4 border border-teal-200">
                                                <h4 className="font-semibold text-teal-800 mb-2">Request Summary</h4>
                                                <div className="space-y-1 text-sm">
                                                    <p><span className="font-medium">Student:</span> {responseRequest.student_name}</p>
                                                    <p><span className="font-medium">Reason:</span> {responseRequest.counselling_reason}</p>
                                                    <p><span className="font-medium">Title:</span> {responseRequest.counselling_title}</p>
                                                    {responseRequest.status === 'pending' && (
                                                        <p className="text-amber-600 font-medium">
                                                            ⏳ This request is currently pending your response
                                                        </p>
                                                    )}
                                                </div>
                                            </div> */}
                                        </form>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CounsellingRequestFromMentor;









// // 🔴 Final code (Another design or style)
// import React, { useContext, useState, useRef, useEffect } from "react";
// import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
// import { AuthContext } from "../../../../../Providers/AuthProviders";
// import { Helmet } from "react-helmet-async";
// import { useQuery, useMutation } from "@tanstack/react-query";
// import { motion, AnimatePresence } from "framer-motion";
// import Swal from "sweetalert2";
// import { FiMessageSquare, FiSend, FiX } from "react-icons/fi";
// import { format } from "date-fns";
// import toast from "react-hot-toast";
// import { FaBan, FaWindowClose } from "react-icons/fa";

// // Utility functions for time conversion
// const convertToBangladeshTime = (utcDate) => {
//     const date = new Date(utcDate);
//     date.setHours(date.getHours() + 6);
//     return date;
// };

// const formatBangladeshDate = (dateString) => {
//     return convertToBangladeshTime(dateString).toLocaleDateString('en-US', {
//         year: 'numeric',
//         month: 'short',
//         day: 'numeric'
//     });
// };

// const formatBangladeshTime = (dateString) => {
//     return convertToBangladeshTime(dateString).toLocaleTimeString('en-US', {
//         hour: '2-digit',
//         minute: '2-digit',
//         hour12: true
//     });
// };

// const CounsellingRequestFromMentor = () => {
//     const axiosSecure = useAxiosSecure();
//     const { user } = useContext(AuthContext);
//     const [sortOption, setSortOption] = useState('recent');
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [isSmallScreen, setIsSmallScreen] = useState(false);
//     const [isEditModalOpen, setIsEditModalOpen] = useState(false);
//     const [responseRequest, setResponseRequest] = useState(null);
//     const [originalRequest, setOriginalRequest] = useState(null);
//     const [responseDetails, setResponseDetails] = useState("");
//     const [submitting, setSubmitting] = useState(false);
//     const tableRef = useRef(null);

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

//     // Fetch counselling requests
//     const { data: requests = [], isLoading, isError, refetch } = useQuery({
//         queryKey: ['counselling-requests', user?.email, sortOption],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}?sort=${sortOption}`);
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

//     // Mutation for updating request status
//     const { mutateAsync: updateRequestStatus } = useMutation({
//         mutationFn: async ({ id, status }) => {
//             const res = await axiosSecure.patch(`/requests-to-mentor/${id}`, { status });
//             return res.data;
//         },
//         onSuccess: () => {
//             refetch();
//         },
//         onError: (error) => {
//             console.error('Update error:', error);
//             Swal.fire({
//                 title: 'Update Error',
//                 text: `Failed to update request status: ${error.message}`,
//                 icon: 'error',
//                 // background: '#fef2f2',
//                 color: '#7f1d1d',
//                 iconColor: '#dc2626',
//                 confirmButtonText: 'Try again',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-red-500 to-red-600
//                         text-white font-medium py-2.5 px-6 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                 },
//                 backdrop: `
//                     rgba(226, 55, 68, 0.1)
//                     center top
//                     no-repeat
//                 `,
//                 buttonsStyling: false
//             });
//         }
//     });

//     // Mutation for creating response
//     const { mutateAsync: createResponse } = useMutation({
//         mutationFn: async (responseData) => {
//             const res = await axiosSecure.post('/requests-from-mentor', responseData);
//             return res.data;
//         },
//         onError: (error) => {
//             console.error('Create response error:', error);
//             Swal.fire({
//                 title: 'Submission Error',
//                 text: `Failed to submit response: ${error.message}`,
//                 icon: 'error',
//                 // background: '#fef2f2',
//                 color: '#7f1d1d',
//                 iconColor: '#dc2626',
//                 confirmButtonText: 'Try again',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-red-500 to-red-600
//                         text-white font-medium py-2.5 px-6 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                 },
//                 backdrop: `
//                     rgba(226, 55, 68, 0.1)
//                     center top
//                     no-repeat
//                 `,
//                 buttonsStyling: false
//             });
//         }
//     });

//     const handleRowClick = (request, e) => {
//         if (e.target.closest('button, a')) {
//             return;
//         }
//         setExpandedRow(expandedRow === request.id ? null : request.id);
//     };

//     const handleEditClick = (request, e) => {
//         e.stopPropagation();
//         if (request.status === 'approved') return;

//         setResponseRequest({ ...request });
//         setOriginalRequest({ ...request });
//         setResponseDetails("");
//         setIsEditModalOpen(true);
//     };

//     const handleInputChange = (e) => {
//         const { name, value } = e.target;
//         setResponseRequest(prev => ({
//             ...prev,
//             [name]: value
//         }));
//     };

//     const hasChanges = () => {
//         if (!originalRequest || !responseRequest) return false;
//         return (
//             originalRequest.counselling_details !== responseRequest.counselling_details
//         );
//     };

//     const handleEditSubmit = async (e) => {
//         e.preventDefault();

//         if (!hasChanges() && !responseDetails.trim()) {
//             Swal.fire({
//                 title: 'No Changes Made',
//                 text: 'You have not made any changes to the request or added a response.',
//                 icon: 'info',
//                 iconColor: '#d97706',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     title: 'text-xl md:text-2xl font-bold text-amber-600',
//                     icon: 'scale-100',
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
//                 `,
//                 buttonsStyling: false
//             });
//             return;
//         }

//         const confirmResult = await Swal.fire({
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
//                 title: 'text-xl md:text-2xl font-bold text-teal-600',
//                 icon: 'scale-100',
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
//         });

//         if (!confirmResult.isConfirmed) {
//             return;
//         }

//         setSubmitting(true);
//         Swal.fire({
//             title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-600">Responding<span class="dot-animate inline-block w-[2ch] text-teal-600 text-left">.</span></span>',
//             html: 'Please wait while we submit your counselling request response.',
//             icon: 'info',
//             iconColor: '#0d9488',
//             allowOutsideClick: false,
//             showConfirmButton: false,
//             backdrop: `
//                     url("/images/confetti-teal.svg")
//                     rgba(16,185,129,0.1)
//                     no-repeat
//                     center top
//                 `,
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-100',
//                 htmlContainer: 'text-base',
//             },
//             didOpen: () => {
//                 const dotSpan = document.querySelector('.dot-animate');
//                 if (!dotSpan) return;
//                 let dots = 1;
//                 setInterval(() => {
//                     dots = (dots % 3) + 1;
//                     dotSpan.textContent = '.'.repeat(dots);
//                 }, 400);
//             }
//         });

//         try {
//             // If response details are provided, create a response
//             if (responseDetails.trim()) {
//                 await updateRequestStatus({ id: responseRequest.id, status: 'approved' });

//                 const responseData = {
//                     original_request_id: responseRequest.id,
//                     student_id: responseRequest.student_id,
//                     student_name: responseRequest.student_name,
//                     student_email: responseRequest.student_email,
//                     student_phone: responseRequest.student_phone,
//                     student_department: responseRequest.student_department,
//                     student_semester: responseRequest.student_semester,
//                     requester_name: responseRequest.requester_name,
//                     requester_id: responseRequest.requester_id,
//                     requester_email: responseRequest.requester_email,
//                     requester_phone: responseRequest.requester_phone,
//                     requester_designation: responseRequest.requester_designation,
//                     requester_department: responseRequest.requester_department,
//                     counselling_reason: responseRequest.counselling_reason,
//                     counselling_title: `Re: ${responseRequest.counselling_title}`,
//                     counselling_details: responseDetails,
//                     mentor_id: user?.user_id || user?.id,
//                     mentor_name: `${user?.first_name} ${user?.last_name}`,
//                     mentor_email: user?.email,
//                     mentor_phone: user?.phone_number,
//                     mentor_designation: user?.designation,
//                     mentor_department: user?.department,
//                     // mentor_role: user?.role,
//                     status: 'approved',
//                     is_read: false
//                 };

//                 await createResponse(responseData);
//             }

//             // If request details were changed, update the request
//             if (hasChanges()) {
//                 await updateRequest(responseRequest);
//             }

//             Swal.fire({
//                 icon: 'success',
//                 iconColor: '#0d9488',
//                 title: responseDetails.trim() ? 'Response Sent Successfully' : 'Request Updated Successfully',
//                 text: responseDetails.trim()
//                     ? 'Your response has been sent to the student'
//                     : 'The counseling request has been updated',
//                 showConfirmButton: false,
//                 timer: 2000,
//                 backdrop: `
//                     rgba(16,185,129,0.1)
//                     url("/images/confetti-teal.svg")
//                     center top
//                     no-repeat
//                 `,
//                 customClass: {
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     title: 'text-2xl font-bold text-teal-600',
//                     htmlContainer: 'text-base'
//                 },
//             });

//             // Reset form and close modal
//             setIsEditModalOpen(false);
//             setResponseRequest(null);
//             setResponseDetails("");
//             setSubmitting(false);
//             await refetch();

//         } catch (error) {
//             setSubmitting(false);
//             Swal.fire({
//                 title: 'Submission Error',
//                 text: `An error occurred while processing your request: ${error.message}`,
//                 icon: 'error',
//                 // background: '#fef2f2',
//                 // color: '#7f1d1d',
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
//                     icon: 'scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base',
//                 },
//                 backdrop: `
//                     rgba(226, 55, 68, 0.1)
//                     center top
//                     no-repeat
//                 `,
//                 buttonsStyling: false
//             });
//         }
//     };

//     if (isError) {
//         return (
//             <div className="flex justify-center items-center min-h-screen">
//                 <p className="text-red-500">Failed to load counseling requests. Please try again later.</p>
//             </div>
//         );
//     }

//     return (
//         <div className='pt-16 pb-8 min-h-screen'>
//             <Helmet>
//                 <title>Counselling Request From Mentor | Smart Mentoring System</title>
//             </Helmet>

//             <h2 className="text-xl lg:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
//                 Counselling Request From Mentor
//             </h2>

//             <div className="px-3">
//                 <div className="w-full mx-auto overflow-x-auto max-h-[700px] relative" ref={tableRef}>
//                     <table className="w-full text-sm text-left border border-gray-200 whitespace-nowrap">
//                         <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white uppercase sticky top-0 z-10">
//                             <tr>
//                                 <th className="px-4 py-3 border-b">Student Id</th>
//                                 <th className="px-4 py-3 border-b">Student Name</th>
//                                 <th className="px-4 py-3 border-b">Student Email</th>
//                                 <th className="px-4 py-3 border-b">Student Department</th>
//                                 <th className="px-4 py-3 border-b">Semester</th>
//                                 <th className="px-4 py-3 border-b">Reason</th>
//                                 <th className="px-4 py-3 border-b">Request Date</th>
//                                 <th className="px-4 py-3 border-b text-center">Status</th>
//                                 <th className="px-4 py-3 text-center border-b">Action</th>
//                             </tr>
//                         </thead>
//                         <tbody>
//                             {isLoading ? (
//                                 <tr>
//                                     <td colSpan={10} className="py-32 text-center">
//                                         <div className="flex justify-center items-center">
//                                             <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-teal-700"></div>
//                                         </div>
//                                     </td>
//                                 </tr>
//                             ) : requests.length === 0 ? (
//                                 <tr>
//                                     <td colSpan={10} className="py-8 text-center text-base">
//                                         <p>No counselling requests found.</p>
//                                     </td>
//                                 </tr>
//                             ) : (
//                                 requests.map((request) => (
//                                     <React.Fragment key={request.id}>
//                                         <tr
//                                             className={`cursor-pointer transition-colors duration-200 ${expandedRow === request.id
//                                                 ? 'bg-teal-50 border-l-4 border-teal-500'
//                                                 : 'bg-white hover:bg-teal-50'
//                                                 } ${request.status === 'pending' ? 'border-l-4 border-red-600' : ''}`}
//                                             onClick={(e) => handleRowClick(request, e)}
//                                         >
//                                             <td className="px-4 py-3 border-b text-teal-700 font-medium">{request.student_id}</td>
//                                             <td className="px-4 py-3 border-b font-medium">{request.student_name}</td>
//                                             <td className="px-4 py-3 border-b">{request.student_email}</td>
//                                             <td className="px-4 py-3 border-b">{request.student_department}</td>
//                                             <td className="px-4 py-3 border-b font-medium">
//                                                 <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">
//                                                     {request.student_semester}
//                                                 </span>
//                                             </td>
//                                             <td className="px-4 py-3 border-b">{request.counselling_reason}</td>
//                                             <td className="px-4 py-3 border-b">
//                                                 {/* {formatBangladeshDate(request.request_date || request.updated_at)} */}
//                                                 {format(new Date(request.request_date || request.updated_at), 'MMMM d, yyyy')}
//                                             </td>
//                                             <td className="px-4 py-3 border-b font-semibold text-center">
//                                                 {request.status === 'pending' && (
//                                                     <span className="px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800 ring-1 ring-yellow-300">
//                                                         Pending
//                                                     </span>
//                                                 )}
//                                                 {request.status === 'approved' && (
//                                                     <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
//                                                         Accepted & Responded
//                                                     </span>
//                                                 )}
//                                             </td>
//                                             <td className="px-4 py-1 text-center border-b">
//                                                 <button
//                                                     onClick={(e) => handleEditClick(request, e)}
//                                                     className={`px-3 py-2 text-white font-medium rounded-md transition-colors duration-200 ${request.status === 'approved'
//                                                         ? 'bg-gray-400 cursor-not-allowed'
//                                                         : 'bg-teal-800 hover:bg-teal-900 hover:shadow-md'
//                                                         }`}
//                                                     disabled={request.status === 'approved'}
//                                                 >
//                                                     <FiSend />
//                                                 </button>
//                                             </td>
//                                         </tr>

//                                         {expandedRow === request.id && (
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
//                                                         <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
//                                                                 <div className="space-y-1">
//                                                                     <h4 className="font-bold text-teal-800">Student's Information:</h4>
//                                                                     <p><span className="font-semibold">ID:</span> {request.student_id}</p>
//                                                                     <p><span className="font-semibold">Name:</span> {request.student_name}</p>
//                                                                     <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.student_email}`} className="text-blue-700 hover:underline">
//                                                                         {request.student_email}
//                                                                     </a></p>
//                                                                     <p><span className="font-semibold">Phone:</span> <a href={`mailto:${request.student_phone}`} className="text-blue-700 hover:underline">
//                                                                         {request.student_phone}
//                                                                     </a></p>
//                                                                     <p><span className="font-semibold">Semester:</span> {request.student_semester}</p>
//                                                                     <p><span className="font-semibold">Department:</span> {request.student_department}</p>
//                                                                 </div>
//                                                                 <div className="space-y-1">
//                                                                     <h4 className="font-bold text-teal-800">Requester Information:</h4>
//                                                                     <p><span className="font-semibold">ID:</span> {request.requester_id}</p>
//                                                                     <p><span className="font-semibold">Name:</span> {request.requester_name}</p>
//                                                                     <p><span className="font-semibold">Designation:</span> {request.requester_designation}</p>
//                                                                     <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.requester_email}`} className="text-blue-700 hover:underline">
//                                                                         {request.requester_email}
//                                                                     </a></p>
//                                                                     <p><span className="font-semibold">Phone:</span> <a href={`tel:${request.requester_phone}`} className="text-blue-700 hover:underline">
//                                                                         {request.requester_phone}
//                                                                     </a></p>
//                                                                     <p><span className="font-semibold">Department:</span> {request.requester_department}</p>
//                                                                 </div>
//                                                                 <div className="space-y-1">
//                                                                     <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
//                                                                     <p><span className="font-semibold">Reason:</span> {request.counselling_reason}</p>
//                                                                     <p><span className="font-semibold">Title:</span> {request.counselling_title}</p>
//                                                                     <p><span className="font-semibold">Details:</span> {request.counselling_details}</p>
//                                                                     <p><span className="font-semibold">Request Date:
//                                                                         {/* </span> {formatBangladeshDate(request.request_date)} at {formatBangladeshTime(request.request_date)} */}
//                                                                     </span> {format(new Date(request.request_date), "MMMM d, yyyy 'at' h:mm a")}
//                                                                     </p>
//                                                                     {request.updated_at && (
//                                                                         // <p><span className="font-semibold">Last Updated:</span> {formatBangladeshDate(request.updated_at)} at {formatBangladeshTime(request.updated_at)}</p>
//                                                                         <p><span className="font-semibold">Last Updated:</span> {format(new Date(request.updated_at), "MMMM d, yyyy 'at' h:mm a")}</p>
//                                                                     )}
//                                                                 </div>
//                                                             </div>

//                                                             {/* Display Counselling response if available */}
//                                                             {responsesData[request.id] && (
//                                                                 <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
//                                                                     <h4 className="font-bold text-teal-800 mb-3">Counselling Response:</h4>
//                                                                     <div className="flex items-start space-x-2">
//                                                                         <div className="flex-shrink-0">
//                                                                             <FiMessageSquare className="h-5 w-5 text-teal-600" />
//                                                                         </div>
//                                                                         <div className="flex-1 min-w-0">
//                                                                             <p className="font-medium whitespace-pre-wrap">
//                                                                                 {responsesData[request.id].counselling_details}
//                                                                             </p>
//                                                                             <p className="text-xs mt-2">
//                                                                                 {/* Responded on: {formatBangladeshDate(responsesData[request.id].created_at)} at {formatBangladeshTime(responsesData[request.id].created_at)} */}
//                                                                                 <span className="font-medium">Responded on:</span> {format(new Date(responsesData[request.id].created_at), "MMMM d, yyyy 'at' h:mm a")}
//                                                                             </p>
//                                                                         </div>
//                                                                     </div>
//                                                                 </div>
//                                                             )}
//                                                         </div>
//                                                     </motion.div>
//                                                 </td>
//                                             </tr>
//                                         )}
//                                     </React.Fragment>
//                                 ))
//                             )}
//                         </tbody>
//                     </table>
//                 </div>
//             </div>

//             {/* Combined Edit and Response Modal */}
//             <AnimatePresence>
//                 {isEditModalOpen && (
//                     <motion.div
//                         initial={{ opacity: 0 }}
//                         animate={{ opacity: 1 }}
//                         exit={{ opacity: 0 }}
//                         transition={{ duration: 0.2 }}
//                         className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-3"
//                     >
//                         <motion.div
//                             initial={{ opacity: 0, scale: 0.95 }}
//                             animate={{ opacity: 1, scale: 1 }}
//                             exit={{ opacity: 0, scale: 0.95 }}
//                             transition={{ type: "spring", damping: 25, stiffness: 400 }}
//                             className="bg-white/90 backdrop-blur-lg border border-teal-100 shadow-2xl rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
//                         >
//                             <div className="p-4 md:p-6 overflow-hidden">
//                                 <div className="flex justify-between items-center mb-3">
//                                     <h3 className="text-lg md:text-xl text-teal-800 font-semibold">
//                                         {responseRequest?.status === 'pending' ? 'Respond to Counseling Request' : 'Edit Counseling Request'}
//                                     </h3>
//                                     <button
//                                         onClick={() => {
//                                             setIsEditModalOpen(false);
//                                             toast.success("Respond Counseling Request Modal Closed", {
//                                                 icon: <FaWindowClose className="text-blue-600 text-lg" />
//                                             });
//                                         }}
//                                         className="p-0.5 md:p-1 hover:bg-gray-300 rounded-full transition"
//                                     >
//                                         <FiX className="h-5 w-5" />
//                                     </button>
//                                 </div>

//                                 {responseRequest && (
//                                     <form onSubmit={handleEditSubmit}>
//                                         {responseRequest.status === 'pending' && (
//                                             <div>
//                                                 <label className="block font-medium mb-2">
//                                                     Your Response <span className="text-red-500">*</span>
//                                                 </label>
//                                                 <div className="relative">
//                                                     <div className="absolute top-2 left-3">
//                                                         <FiMessageSquare className="h-9 w-9 text-teal-600 mr-5 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm" />
//                                                     </div>
//                                                     <textarea
//                                                         rows={5}
//                                                         value={responseDetails}
//                                                         onChange={(e) => setResponseDetails(e.target.value)}
//                                                         className="w-full pl-14 pr-3 py-2 border border-teal-600 rounded-lg focus:ring-1 focus:ring-teal-500 focus:outline-none focus:shadow-md bg-white resize-none"
//                                                         placeholder="Enter your response to the student"
//                                                     />
//                                                 </div>
//                                             </div>
//                                         )}

//                                         <div className="flex justify-between items-center space-x-4 mt-5">
//                                             <motion.button
//                                                 type="button"
//                                                 onClick={() => {
//                                                     setIsEditModalOpen(false);
//                                                     toast.success("Respond Counseling Request Canceled", {
//                                                         icon: <FaBan className="text-red-600 text-lg" />
//                                                     });
//                                                 }}
//                                                 whileHover={{ scale: 1.03 }}
//                                                 whileTap={{ scale: 0.97 }}
//                                                 className="px-4 py-2 border border-gray-500 rounded-lg text-sm md:text-base font-medium hover:bg-gray-50 transition"
//                                             >
//                                                 Cancel
//                                             </motion.button>

//                                             <motion.button
//                                                 type="submit"
//                                                 whileHover={{ scale: 1.03 }}
//                                                 whileTap={{ scale: 0.97 }}
//                                                 disabled={submitting}
//                                                 className={`px-4 py-2 text-white text-sm md:text-base font-medium rounded-lg transition ${submitting
//                                                     ? 'bg-teal-800 cursor-not-allowed'
//                                                     : 'bg-teal-800 hover:bg-teal-700'
//                                                     }`}
//                                             >
//                                                 {submitting ? (
//                                                     <>
//                                                         <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                             <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                                                             <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
//                                                         </svg>
//                                                         Processing...
//                                                     </>
//                                                 ) : (
//                                                     <>
//                                                         <FiSend className="hidden md:inline mr-2" />
//                                                         Accept & Send Response
//                                                     </>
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
// };

// export default CounsellingRequestFromMentor;
