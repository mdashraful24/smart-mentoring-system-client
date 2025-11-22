import React, { useContext, useState, useEffect, useRef } from "react";
import { AuthContext } from "../../../Providers/AuthProviders";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import MessageComponent from "../../../Shared/MessageCom/MessageComponent";
import { format } from "date-fns";
import { MessagesSquare, X, ChevronLeft, ChevronRight, MoreHorizontal, ChevronsUpDown, Search, ArrowUpDown } from "lucide-react";

const CounsellingReports = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [unreadCounts, setUnreadCounts] = useState({});
    const [expandedRow, setExpandedRow] = useState(null);
    const [isSmallScreen, setIsSmallScreen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(12);
    const [showDropdown, setShowDropdown] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState('all');
    const tableRef = useRef(null);
    const rowRefs = useRef({});
    const expansionRef = useRef(null);
    const dropdownRef = useRef(null);

    // Check screen size on mount and resize
    useEffect(() => {
        const checkScreenSize = () => {
            setIsSmallScreen(window.innerWidth < 768);
        };

        checkScreenSize();
        window.addEventListener('resize', checkScreenSize);

        return () => window.removeEventListener('resize', checkScreenSize);
    }, []);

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

    // Scroll to expanded row
    useEffect(() => {
        if (expandedRow && rowRefs.current[expandedRow]) {
            const rowElement = rowRefs.current[expandedRow];

            setTimeout(() => {
                rowElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                    inline: 'nearest'
                });
            }, 100);
        }
    }, [expandedRow]);

    // Reset to first page when items per page changes or search term changes or status filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [itemsPerPage, searchTerm, statusFilter]);

    // Function to update status to read
    const updateStatusToRead = async (counselingId) => {
        try {
            await axiosSecure.patch(`/student-counseling-history/${counselingId}/status`);
            refetch();
        } catch (error) {
            console.error("Error updating status to read:", error);
        }
    };

    const { data: histories = [], isLoading, isError, refetch } = useQuery({
        queryKey: ['studentCounselingHistory', user?.email],
        queryFn: async () => {
            const [historyRes, conversationsRes] = await Promise.all([
                axiosSecure.get(`/student-counseling-history/${user.email}`),
                axiosSecure.get(`/messages/${user.email}`)
            ]);

            const countsMap = {};
            conversationsRes.data.forEach(conv => {
                const key = `${conv.participant_email}_${conv.counseling_id}`;
                countsMap[key] = conv.unread_count;
            });
            setUnreadCounts(countsMap);

            return historyRes.data.map(history => ({
                ...history,
                unread_count: countsMap[`${history.mentor_email}_${history.id}`] || 0
            }));
        },
        enabled: !!user?.email
    });

    // Filter histories based on search term and status filter
    const filteredHistories = histories.filter(history =>
        (history.mentor_user_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            history.mentor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            history.mentor_email?.toLowerCase().includes(searchTerm.toLowerCase())) &&
        (statusFilter === 'all' || history.status === statusFilter)
    );

    // Handle status header click - cycle through filters
    const handleStatusHeaderClick = () => {
        if (statusFilter === 'all') {
            setStatusFilter('pending');
        } else if (statusFilter === 'pending') {
            setStatusFilter('read');
        } else {
            setStatusFilter('all');
        }
    };

    // Get status filter indicator color
    const getStatusFilterColor = () => {
        switch (statusFilter) {
            case 'pending':
                return 'text-yellow-400';
            case 'read':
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
            case 'read':
                return 'bg-green-400';
            default:
                return '';
        }
    };

    const openMessageModal = (email, counselingId) => {
        setSelectedConversation({ email, counselingId });
    };

    const closeMessageModal = () => {
        setSelectedConversation(null);
        refetch();
    };

    const toggleRowExpansion = async (id, history, e) => {
        if (e.target.closest('.message-button') || e.target.closest('.expand-button')) {
            return;
        }

        const newExpandedRow = expandedRow === id ? null : id;
        setExpandedRow(newExpandedRow);

        if (newExpandedRow === id && history.status === 'pending') {
            await updateStatusToRead(id);
        }
    };

    const scrollToRow = (id) => {
        if (rowRefs.current[id]) {
            rowRefs.current[id].scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        }
    };

    // Pagination calculations
    const totalItems = filteredHistories.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    // Get current page items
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

    if (!user || isLoading) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p className="text-red-500">Failed to load counselling history. Please try again later.</p>
            </div>
        );
    }

    return (
        <div className="pt-20 pb-8 min-h-screen">
            <Helmet>
                <title>List of Course Counselling Reports | Smart Mentoring System</title>
            </Helmet>

            <div className="px-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-5 mb-4">
                    <div className="flex items-center gap-3">
                        <div className="h-7 w-1 bg-teal-800 rounded-full"></div>
                        <h3 className="text-lg md:text-xl font-bold text-teal-800">
                            List of Course Counselling Reports
                        </h3>
                    </div>

                    {/* Search Bar */}
                    <div className="w-full md:max-w-sm">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Search className="h-5 w-5 text-gray-600" />
                            </div>
                            <input
                                type="text"
                                placeholder="Search by teacher ID, name, or email..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="block w-full pl-10 pr-3 py-2 border border-gray-400 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-1 focus:ring-teal-700 focus:border-teal-700 placeholder:text-gray-600"
                            />
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="w-full mx-auto overflow-x-auto max-h-[71vh] lg:max-h-[74vh] relative" ref={tableRef}>
                    <table className="w-full text-sm text-left border">
                        <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white uppercase whitespace-nowrap sticky -top-[1px] z-10">
                            <tr>
                                <th className="px-4 py-3">SL</th>
                                <th className="px-4 py-3">Teacher ID</th>
                                <th className="px-4 py-3">Teacher Name</th>
                                <th className="px-4 py-3">Teacher Email</th>
                                <th className="px-4 py-3">Teacher Phone</th>
                                <th className="px-4 py-3">Counselling Reason</th>
                                <th className="px-4 py-3">Counselling Session</th>
                                <th className="px-4 py-3">Counselling Date</th>
                                <th
                                    className="px-4 py-3 text-center cursor-pointer hover:bg-teal-900 transition-colors duration-200 group relative"
                                    onClick={handleStatusHeaderClick}
                                    title="Click to filter by status"
                                >
                                    <div className={`flex items-center justify-center gap-1 transition-all duration-200 ${getStatusFilterColor()}`}>
                                        <span>Status</span>
                                        <ArrowUpDown size={16} />
                                    </div>
                                    {(statusFilter === 'pending' || statusFilter === 'read') && (
                                        <div className={`absolute bottom-0 left-0 w-full h-1 ${getStatusFilterBarColor()}`}></div>
                                    )}
                                </th>
                                <th className="px-4 py-3 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan="10" className="text-center py-20">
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
                                                } ${history.status === 'pending'
                                                    ? 'border-l-4 border-red-600'
                                                    : 'border-l'
                                                }`}
                                            onClick={(e) => toggleRowExpansion(history.id, history, e)}
                                        >
                                            <td className="px-4 py-2.5 border-b">
                                                {indexOfFirstItem + index + 1}
                                            </td>
                                            <td className="px-4 py-2.5 border-b font-medium">{history.mentor_user_id}</td>
                                            <td className="px-4 py-2.5 border-b">{history.mentor_name}</td>
                                            <td className="px-4 py-2.5 border-b">{history.mentor_email}</td>
                                            <td className="px-4 py-2.5 border-b">{history.mentor_phone}</td>
                                            <td className="px-4 py-2.5 border-b font-semibold">{history.reason}</td>
                                            <td className="px-4 py-2.5 border-b max-w-[10rem] truncate">{history.counselling_title}</td>
                                            <td className="px-4 py-2.5 border-b">
                                                {format(new Date(history.created_at), "MMM d, yyyy 'at' h:mm a")}
                                            </td>
                                            <td className="px-4 py-2.5 border-b text-center">
                                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold shadow-sm ${history.status === 'pending'
                                                    ? 'bg-yellow-100 text-yellow-800 border border-yellow-400'
                                                    : 'bg-green-100 text-green-800 border border-green-400'
                                                    }`}>
                                                    {history.status === 'pending' ? 'Pending' : 'Accepted'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-2.5 border-b text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    <div className="relative inline-block message-button">
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                openMessageModal(history.mentor_email, history.id);
                                                            }}
                                                            className="px-2 py-1 bg-gradient-to-tr from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-tl text-white font-semibold rounded-lg transition-colors duration-200"
                                                            title="Send message"
                                                        >
                                                            <MessagesSquare size={21} />
                                                        </button>

                                                        {unreadCounts[`${history.mentor_email}_${history.id}`] > 0 && (
                                                            <div className="absolute -top-2 -right-2 flex items-center justify-center">
                                                                {/* Ping animation */}
                                                                <span className="absolute w-5 h-5 bg-red-600 rounded-full opacity-75 animate-ping"></span>

                                                                {/* Badge count */}
                                                                <span className="relative bg-red-600 text-white text-[0.75rem] font-semibold rounded-full h-[1.2rem] w-[1.2rem] flex items-center justify-center">
                                                                    {unreadCounts[`${history.mentor_email}_${history.id}`] > 9
                                                                        ? "9+"
                                                                        : unreadCounts[`${history.mentor_email}_${history.id}`]}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    </React.Fragment>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="10" className="text-center py-20">
                                        <div className="text-lg font-medium">
                                            {searchTerm || statusFilter !== 'all'
                                                ? `No matching counseling history found${statusFilter !== 'all' ? ` with status: ${statusFilter}` : ''}.`
                                                : "No counseling history found."
                                            }
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    {/* Row Expansion Content */}
                    <AnimatePresence>
                        {expandedRow && (
                            <motion.div
                                ref={expansionRef}
                                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                                animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                                transition={{ duration: 0.3 }}
                                className="overflow-hidden border border-teal-500 rounded-md sticky bottom-0 z-5"
                                style={{
                                    position: 'sticky',
                                    bottom: 0,
                                    backgroundColor: 'white',
                                    zIndex: 5
                                }}
                            >
                                <div className="bg-teal-50 px-4 py-3">
                                    {/* Close Button in Header */}
                                    <div className="flex justify-between items-center pb-2">
                                        <h3 className="font-bold text-teal-800 text-md md:text-lg">
                                            Request Details
                                        </h3>
                                        <button
                                            onClick={() => setExpandedRow(null)}
                                            className="flex items-center gap-1 px-2 py-1.5 text-sm bg-gradient-to-br from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg"
                                            title="Close details"
                                        >
                                            <X size={20} />
                                            {/* <span className="hidden lg:block">Close</span> */}
                                        </button>
                                    </div>

                                    {(() => {
                                        const history = histories.find(h => h.id === expandedRow);
                                        if (!history) return null;

                                        return (
                                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <h4 className="font-bold text-teal-800 text-md">Teacher Information</h4>
                                                    <div className="space-y-2 text-sm">
                                                        <p><span className="font-semibold">ID:</span> <span className="ml-0.5">{history.mentor_user_id}</span></p>
                                                        <p><span className="font-semibold">Name:</span> <span className="ml-0.5">{history.mentor_name}</span></p>
                                                        <p><span className="font-semibold">Designation:</span> <span className="ml-0.5">{history.mentor_designation}</span></p>
                                                        <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.mentor_email}`} className="ml-0.5 text-blue-600 font-medium hover:text-blue-800 hover:underline">
                                                            {history.mentor_email}
                                                        </a></p>
                                                        <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.mentor_phone}`} className="ml-0.5 text-blue-600 font-medium hover:text-blue-800">
                                                            {history.mentor_phone}
                                                        </a></p>
                                                        <p><span className="font-semibold">Department:</span> <span className="ml-0.5">{history.mentor_department}</span></p>
                                                    </div>
                                                </div>
                                                <div className="space-y-2">
                                                    <h4 className="font-bold text-teal-800 text-md">Counselling Request Information</h4>
                                                    <div className="space-y-2 text-sm">
                                                        <p><span className="font-semibold">Reason:</span> <span className="ml-0.5">{history.reason}</span></p>
                                                        <p><span className="font-semibold">Title:</span> <span className="ml-0.5">{history.counselling_title}</span></p>
                                                        <p><span className="font-semibold">Details:</span> <span className="ml-0.5">{history.counselling_details}</span></p>
                                                        <p><span className="font-semibold">Requested Send:</span> <span className="ml-0.5">{format(new Date(history.created_at), "MMMM d, yyyy 'at' h:mm a")}</span></p>
                                                        <p className="flex items-center">
                                                            <span className="font-semibold">Status:</span>
                                                            <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold shadow-sm ${history.status === 'pending'
                                                                ? 'bg-yellow-100 text-yellow-800 border border-yellow-400'
                                                                : 'bg-green-100 text-green-800 border border-green-400'
                                                                }`}>
                                                                {history.status === 'pending' ? 'Pending' : 'Accepted'}
                                                            </span>
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Stats and Controls - Only show if there are items to paginate */}
                {filteredHistories.length > itemsPerPage && (
                    <div className="flex flex-col md:flex-row justify-between items-center gap-5 md:gap-3 mt-5 px-4 py-3 bg-white rounded-lg border drop-shadow">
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

            {/* Message Modal */}
            <AnimatePresence>
                {selectedConversation && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.3 }}
                            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50"
                            onClick={closeMessageModal}
                        />

                        <motion.div
                            initial={{ opacity: 0, y: 20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 20, scale: 0.95 }}
                            transition={{
                                type: "spring",
                                damping: 20,
                                stiffness: 300,
                                duration: 0.3
                            }}
                            className="fixed inset-0 flex items-center justify-center z-50 px-2"
                        >
                            <div className="bg-white rounded-xl w-full max-w-2xl h-[90vh]">
                                {selectedConversation && (
                                    <MessageComponent
                                        receiverEmail={selectedConversation.email}
                                        counselingId={selectedConversation.counselingId}
                                        onClose={closeMessageModal}
                                        updateUnreadCount={(key, count) => {
                                            setUnreadCounts(prev => ({ ...prev, [key]: count }));
                                        }}
                                    />
                                )}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CounsellingReports;











// // 🔴 Final code (Another design or style)
// import React, { useContext, useState, useEffect, useRef } from "react";
// import { AuthContext } from "../../../Providers/AuthProviders";
// import useAxiosSecure from "../../../Hooks/useAxiosSecure";
// import { Helmet } from "react-helmet-async";
// import { useQuery } from "@tanstack/react-query";
// import { motion, AnimatePresence } from "framer-motion";
// import MessageComponent from "../../../Shared/MessageCom/MessageComponent";
// import { format } from "date-fns";
// import { MessagesSquare } from "lucide-react";

// const CounsellingReports = () => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const [selectedConversation, setSelectedConversation] = useState(null);
//     const [unreadCounts, setUnreadCounts] = useState({});
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [isSmallScreen, setIsSmallScreen] = useState(false);
//     const tableRef = useRef(null);

//     // // Close expanded row when clicking outside
//     // useEffect(() => {
//     //     const handleClickOutside = (event) => {
//     //         if (expandedRow && tableRef.current && !tableRef.current.contains(event.target)) {
//     //             setExpandedRow(null);
//     //         }
//     //     };

//     //     document.addEventListener('mousedown', handleClickOutside);
//     //     return () => {
//     //         document.removeEventListener('mousedown', handleClickOutside);
//     //     };
//     // }, [expandedRow]);

//     // Check screen size on mount and resize
//     useEffect(() => {
//         const checkScreenSize = () => {
//             setIsSmallScreen(window.innerWidth < 768);
//         };

//         checkScreenSize();
//         window.addEventListener('resize', checkScreenSize);

//         return () => window.removeEventListener('resize', checkScreenSize);
//     }, []);

//     // Function to update status to read
//     const updateStatusToRead = async (counselingId) => {
//         try {
//             await axiosSecure.patch(`/student-counseling-history/${counselingId}/status`);
//             // Refetch to get updated data
//             refetch();
//         } catch (error) {
//             console.error("Error updating status to read:", error);
//         }
//     };

//     const { data: histories = [], isLoading, isError, refetch } = useQuery({
//         queryKey: ['studentCounselingHistory', user?.email],
//         queryFn: async () => {
//             const [historyRes, conversationsRes] = await Promise.all([
//                 axiosSecure.get(`/student-counseling-history/${user.email}`),
//                 axiosSecure.get(`/messages/${user.email}`)
//             ]);

//             // Create mapping of unread counts by mentor_email and counseling_id
//             const countsMap = {};
//             conversationsRes.data.forEach(conv => {
//                 const key = `${conv.participant_email}_${conv.counseling_id}`;
//                 countsMap[key] = conv.unread_count;
//             });
//             setUnreadCounts(countsMap);

//             return historyRes.data.map(history => ({
//                 ...history,
//                 unread_count: countsMap[`${history.mentor_email}_${history.id}`] || 0
//             }));
//         },
//         enabled: !!user?.email
//     });

//     const openMessageModal = (email, counselingId) => {
//         setSelectedConversation({ email, counselingId });
//     };

//     const closeMessageModal = () => {
//         setSelectedConversation(null);
//         refetch();
//     };

//     const toggleRowExpansion = async (id, history, e) => {
//         // Prevent closing when clicking on message button
//         if (e.target.closest('.message-button')) {
//             return;
//         }

//         const newExpandedRow = expandedRow === id ? null : id;
//         setExpandedRow(newExpandedRow);

//         // If expanding a row and it has pending status, update to read
//         if (newExpandedRow === id && history.status === 'pending') {
//             await updateStatusToRead(id);
//         }
//     };

//     if (!user || isLoading) {
//         return (
//             <div className="flex flex-col justify-center items-center min-h-screen">
//                 <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
//                 {/* <p className="mt-3 text-gray-600">Loading profile...</p> */}
//             </div>
//         );
//     }

//     if (isError) {
//         return (
//             <div className="flex justify-center items-center min-h-screen">
//                 <p className="text-red-500">Failed to load counseling history. Please try again later.</p>
//             </div>
//         );
//     }

//     return (
//         <div className="pt-16 pb-8 min-h-screen">
//             <Helmet>
//                 <title>Counseling Report | Smart Mentoring System</title>
//             </Helmet>

//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
//                 Counseling Reports
//             </h2>

//             <div className="px-3">
//                 {/* Table */}
//                 <div className="w-full mx-auto overflow-x-auto max-h-[700px] relative" ref={tableRef}>
//                     <table className="w-full text-sm text-left border border-gray-200">
//                         <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white uppercase sticky top-0 z-10">
//                             <tr>
//                                 <th className="px-3 py-3 border">Teacher ID</th>
//                                 <th className="px-3 py-3 border">Teacher Name</th>
//                                 <th className="px-3 py-3 border">Teacher Email</th>
//                                 <th className="px-3 py-3 border">Teacher Phone</th>
//                                 {/* <th className="px-3 py-3 border">Department</th> */}
//                                 <th className="px-3 py-3 border">Reason</th>
//                                 <th className="px-3 py-3 border">Session</th>
//                                 <th className="px-3 py-3 border">Request Date</th>
//                                 <th className="px-3 py-3 border text-center">Status</th>
//                                 <th className="px-4 py-3 border text-center">Message</th>
//                             </tr>
//                         </thead>
//                         <tbody>
//                             {isLoading ? (
//                                 <tr>
//                                     <td colSpan="9" className="text-center py-8">
//                                         <div className="flex flex-col justify-center items-center gap-3">
//                                             <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
//                                         </div>
//                                     </td>
//                                 </tr>
//                             ) : histories.length > 0 ? (
//                                 histories.map((history) => (
//                                     <React.Fragment key={history.id}>
//                                         <tr
//                                             className={`cursor-pointer transition-colors duration-200 ${expandedRow === history.id
//                                                 ? 'bg-teal-50 border-l-4 border-teal-800'
//                                                 : 'bg-white hover:bg-teal-50'
//                                                 } ${history.status === 'pending' ? 'border-l-4 border-red-600' : ''}`}
//                                             onClick={(e) => toggleRowExpansion(history.id, history, e)}
//                                         >
//                                             <td className="px-3 py-2 border font-medium">{history.mentor_user_id}</td>
//                                             <td className="px-3 py-2 border font-medium">{history.mentor_name}</td>
//                                             <td className="px-3 py-2 border">{history.mentor_email}</td>
//                                             <td className="px-3 py-2 border">{history.mentor_phone}</td>
//                                             {/* <td className="px-3 py-2 border">{history.mentor_department}</td> */}
//                                             <td className="px-3 py-2 border">{history.reason}</td>
//                                             <td className="px-3 py-2 border">{history.counselling_title}</td>
//                                             <td className="px-3 py-2 border">
//                                                 {format(new Date(history.created_at), "MMMM d, yyyy")}
//                                             </td>
//                                             <td className="px-3 py-2 border text-center">
//                                                 <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-bold ${history.status === 'pending'
//                                                     ? 'bg-orange-100 text-orange-800 border border-orange-300'
//                                                     : 'bg-green-100 text-green-800 border border-green-300'
//                                                     }`}>
//                                                     {history.status === 'pending' ? 'Pending' : 'Accepted'}
//                                                 </span>
//                                             </td>
//                                             <td className="px-3 py-2 border text-center">
//                                                 <div className="relative inline-block message-button">
//                                                     <button
//                                                         onClick={(e) => {
//                                                             e.stopPropagation();
//                                                             openMessageModal(history.mentor_email, history.id);
//                                                         }}
//                                                         className="px-2 py-1 bg-gradient-to-tr from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-tl text-white font-semibold rounded-lg transition-colors duration-200"
//                                                         title="Send message"
//                                                     >
//                                                         <MessagesSquare size={22} />
//                                                     </button>

//                                                     {unreadCounts[`${history.mentor_email}_${history.id}`] > 0 && (
//                                                         <div className="absolute -top-2 -right-2 flex items-center justify-center">
//                                                             {/* Ping animation */}
//                                                             <span className="absolute w-5 h-5 bg-red-600 rounded-full opacity-75 animate-ping"></span>

//                                                             {/* Badge count */}
//                                                             <span className="relative bg-red-600 text-white text-[0.75rem] font-semibold rounded-full h-[1.2rem] w-[1.2rem] flex items-center justify-center">
//                                                                 {unreadCounts[`${history.mentor_email}_${history.id}`] > 9
//                                                                     ? "9+"
//                                                                     : unreadCounts[`${history.mentor_email}_${history.id}`]}
//                                                             </span>
//                                                         </div>
//                                                     )}
//                                                 </div>

//                                             </td>
//                                         </tr>
//                                         {expandedRow === history.id && (
//                                             <tr className="bg-teal-50">
//                                                 {/* Content for all screens */}
//                                                 <td
//                                                     colSpan={isSmallScreen ? "3" : "9"}
//                                                     className="px-3 border"
//                                                 >
//                                                     <AnimatePresence>
//                                                         <motion.div
//                                                             initial={{ opacity: 0, height: 0 }}
//                                                             animate={{ opacity: 1, height: 'auto' }}
//                                                             transition={{ duration: 0.2 }}
//                                                             className="overflow-hidden py-3"
//                                                         >
//                                                             <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
//                                                                     <div className="space-y-1">
//                                                                         <h4 className="font-bold text-teal-800">Teacher Information:</h4>
//                                                                         <p><span className="font-semibold">ID:</span> {history.mentor_user_id}</p>
//                                                                         <p><span className="font-semibold">Name:</span> {history.mentor_name}</p>
//                                                                         <p><span className="font-semibold">Designation:</span> {history.mentor_designation}</p>
//                                                                         <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.mentor_email}`} className="text-blue-700 hover:underline">
//                                                                             {history.mentor_email}
//                                                                         </a></p>
//                                                                         <p><span className="font-semibold">Phone:</span> <a href={`mailto:${history.mentor_phone}`} className="text-blue-700">
//                                                                             {history.mentor_phone}
//                                                                         </a></p>
//                                                                         <p><span className="font-semibold">Department:</span> {history.mentor_department}</p>
//                                                                     </div>
//                                                                     <div className="space-y-1">
//                                                                         <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
//                                                                         <p><span className="font-semibold">Reason:</span> {history.reason}</p>
//                                                                         <p><span className="font-semibold">Title:</span> {history.counselling_title}</p>
//                                                                         <p><span className="font-semibold">Details:</span> {history.counselling_details}</p>
//                                                                         <p><span className="font-semibold">Requested Send:</span> {format(new Date(history.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
//                                                                         <p>
//                                                                             <span className="font-semibold">Status:</span>
//                                                                             <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${history.status === 'pending'
//                                                                                 ? 'bg-orange-100 text-orange-800 border border-orange-300'
//                                                                                 : 'bg-green-100 text-green-800 border border-green-300'
//                                                                                 }`}>
//                                                                                 {history.status === 'pending' ? 'Pending' : 'Accepted'}
//                                                                             </span>
//                                                                         </p>
//                                                                     </div>
//                                                                 </div>
//                                                             </div>
//                                                         </motion.div>
//                                                     </AnimatePresence>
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

//             {/* Message Modal */}
//             <AnimatePresence>
//                 {selectedConversation && (
//                     <>
//                         <motion.div
//                             initial={{ opacity: 0 }}
//                             animate={{ opacity: 1 }}
//                             exit={{ opacity: 0 }}
//                             transition={{ duration: 0.3 }}
//                             className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50"
//                             onClick={closeMessageModal}
//                         />

//                         <motion.div
//                             initial={{ opacity: 0, y: 20, scale: 0.95 }}
//                             animate={{ opacity: 1, y: 0, scale: 1 }}
//                             exit={{ opacity: 0, y: 20, scale: 0.95 }}
//                             transition={{
//                                 type: "spring",
//                                 damping: 20,
//                                 stiffness: 300,
//                                 duration: 0.3
//                             }}
//                             className="fixed inset-0 flex items-center justify-center z-50 px-2"
//                         >
//                             <div className="bg-white rounded-xl w-full max-w-2xl h-[90vh]">
//                                 {selectedConversation && (
//                                     <MessageComponent
//                                         receiverEmail={selectedConversation.email}
//                                         counselingId={selectedConversation.counselingId}
//                                         onClose={closeMessageModal}
//                                         updateUnreadCount={(key, count) => {
//                                             setUnreadCounts(prev => ({ ...prev, [key]: count }));
//                                         }}
//                                     />
//                                 )}
//                             </div>
//                         </motion.div>
//                     </>
//                 )}
//             </AnimatePresence>
//         </div>
//     );
// };

// export default CounsellingReports;


// DATE TIME FORMATE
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