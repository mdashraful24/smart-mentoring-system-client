import React, { useState, useEffect, useContext, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { Helmet } from "react-helmet-async";
import { AuthContext } from "../../../Providers/AuthProviders";
import MessageComponent from "../../../Shared/MessageCom/MessageComponent";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { FaSearch, FaTimes } from "react-icons/fa";
import { MessagesSquare, ChevronLeft, ChevronRight, MoreHorizontal, ChevronsUpDown, ArrowUpDown, X } from "lucide-react";
import SearchBar from "../../../Shared/SearchBar/SearchBar";

const CounselingHistory = () => {
  const { user } = useContext(AuthContext);
  const axiosSecure = useAxiosSecure();
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});

  // Row expansion states
  const [expandedRow, setExpandedRow] = useState(null);
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  const [isMediumScreen, setIsMediumScreen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState(null);
  const tableContainerRef = useRef(null);
  const rowRefs = useRef({});

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [showDropdown, setShowDropdown] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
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

  // Disable background scroll when any modal is open
  useEffect(() => {
    const isModalOpen = detailModalOpen || selectedConversation;

    if (isModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [detailModalOpen, selectedConversation]);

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

  const { data: histories = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['teacherCounselingHistory', user?.email, debouncedSearch],
    queryFn: async () => {
      const [historyRes, conversationsRes] = await Promise.all([
        axiosSecure.get(`/counseling-history/${user.email}?search=${debouncedSearch}`),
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
        unread_count: countsMap[`${history.student_email}_${history.id}`] || 0
      }));
    },
    enabled: !!user?.email
  });

  // Status filter handler - 3 click cycle
  const handleStatusFilter = () => {
    setStatusFilter(current => {
      if (current === 'all') return 'pending';
      if (current === 'pending') return 'read';
      return 'all';
    });
  };

  // Filter histories based on status filter
  const filteredHistories = React.useMemo(() => {
    if (statusFilter === 'all') return histories;
    return histories.filter(history => history.status === statusFilter);
  }, [histories, statusFilter]);

  const handleSearchChange = (e) => {
    setSearchText(e.target.value);
  };

  const openMessageModal = (email, counselingId) => {
    setSelectedConversation({ email, counselingId });
  };

  const closeMessageModal = () => {
    setSelectedConversation(null);
    refetch();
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
      return;
    }

    // On larger screens, use the normal expand behavior
    const newExpandedRow = expandedRow === history.id ? null : history.id;
    setExpandedRow(newExpandedRow);
  };

  // Get status display text and style
  const getStatusDisplay = (status) => {
    switch (status) {
      case 'pending':
        return {
          text: 'Pending',
          style: 'bg-yellow-100 text-yellow-800 border border-yellow-400'
        };
      case 'read':
        return {
          text: 'Accepted',
          style: 'bg-green-100 text-green-800 border border-green-400'
        };
      default:
        return {
          text: status,
          style: 'bg-gray-100 text-gray-800 border border-gray-400'
        };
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
    const maxVisiblePages = 3;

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
        <title>List of Course Counseling History | Smart Mentoring System</title>
      </Helmet>

      <div className="px-3 lg:px-4">
        <div className="bg-white rounded-xl customized-shadow border border-gray-200 p-4 self-start">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
            <div className="flex items-center gap-3">
              <div className="h-7 w-1 bg-teal-800 rounded-full"></div>
              <h3 className="text-xl font-bold text-teal-800">
                List of Course Counseling History
              </h3>
            </div>

            {/* Search Box */}
            {/* <div className="w-full md:max-w-xs">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaSearch className="text-gray-600" />
                </div>
                <input
                  type="text"
                  value={searchText}
                  onChange={handleSearchChange}
                  placeholder="Search by id, name or semesters..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-black focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>
            </div> */}

            <SearchBar
              value={searchText}
              onChange={handleSearchChange}
              placeholder="Search by id, name or semesters"
              width="w-full md:w-64"
              focusWidth="w-full md:w-[20rem]"
            />
          </div>

          {/* Table */}
          <div className="w-full mx-auto overflow-x-auto max-h-[72vh] lg:max-h-[74vh] relative" ref={tableContainerRef}>
            <table className="w-full text-sm text-left border border-gray-200">
              <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white uppercase whitespace-nowrap sticky -top-[0.5px] z-10">
                <tr>
                  <th className="px-4 py-3">SL</th>
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Student Email</th>
                  <th className="px-4 py-3 text-center">Semester</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Session</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-center cursor-pointer select-none hover:bg-teal-900 transition-colors duration-200 relative"
                    onClick={handleStatusFilter}
                    title="Click to filter: All → Pending → Read → All"
                  >
                    <div
                      className={`flex items-center justify-center gap-1 transition-all duration-200 ${getStatusFilterColor()}`}
                    >
                      <span>Status</span>
                      <ArrowUpDown size={16} />
                    </div>

                    {(statusFilter === 'pending' || statusFilter === 'read') && (
                      <div
                        className={`absolute bottom-0 left-0 w-full h-1 ${getStatusFilterBarColor()}`}
                      ></div>
                    )}
                  </th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(isLoading || isTyping) ? (
                  <tr>
                    <td colSpan="11" className="text-center py-20">
                      <div className="flex flex-col justify-center items-center gap-3">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
                      </div>
                    </td>
                  </tr>
                ) : currentItems.length > 0 ? (
                  currentItems.map((history, index) => {
                    const statusDisplay = getStatusDisplay(history.status);
                    return (
                      <React.Fragment key={history.id}>
                        <tr
                          ref={el => rowRefs.current[history.id] = el}
                          className={`cursor-pointer transition-all duration-200 whitespace-nowrap group ${expandedRow === history.id
                            ? 'bg-gradient-to-r from-teal-50 to-teal-50 border-l-4 border-teal-800 shadow-inner'
                            : 'bg-white hover:bg-teal-50'
                            }`}
                          onClick={(e) => toggleRowExpansion(history, e)}
                        >
                          <td className="px-4 py-2.5 border-b">
                            {indexOfFirstItem + index + 1}
                          </td>
                          <td className="px-4 py-2.5 border-b text-teal-800 font-bold">{history.student_user_id}</td>
                          <td className="px-4 py-2.5 border-b font-medium">{history.student_name}</td>
                          <td className="px-4 py-2.5 border-b">{history.student_email}</td>
                          <td className="px-4 py-2.5 border-b text-center">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-100 text-teal-900 border border-teal-400">
                              {history.semester}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 font-semibold border-b">{history.reason}</td>
                          <td className="px-4 py-2.5 border-b max-w-xs truncate">{history.counselling_title}</td>
                          <td className="px-4 py-2.5 border-b">
                            {history.created_at ? format(new Date(history.created_at), "MMM d, yyyy") : '—'}
                          </td>
                          <td className="px-4 py-2.5 border-b text-center">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold shadow-sm ${statusDisplay.style}`}>
                              {statusDisplay.text}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 border-b text-center">
                            <div className="relative inline-block no-expand">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openMessageModal(history.student_email, history.id);
                                }}
                                className="relative px-2 py-1 bg-gradient-to-bl from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-tl text-white font-semibold rounded-lg transition-colors duration-200"
                                title="Send message"
                              >
                                <MessagesSquare size={22} />
                              </button>
                              {unreadCounts[`${history.student_email}_${history.id}`] > 0 && (
                                <div className="absolute -top-1.5 -right-2 flex items-center justify-center">
                                  <span className="absolute w-5 h-5 bg-red-600 rounded-full opacity-70 animate-ping"></span>
                                  <span className="relative bg-red-600 text-white text-[0.75rem] font-semibold rounded-full h-[1.2rem] w-[1.2rem] flex items-center justify-center">
                                    {unreadCounts[`${history.student_email}_${history.id}`] > 9
                                      ? '9+'
                                      : unreadCounts[`${history.student_email}_${history.id}`]
                                    }
                                  </span>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* Row Expansion for Large Screens */}
                        {!isSmallScreen && !isMediumScreen && expandedRow === history.id && (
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
                                    <h3 className="text-[1.05rem] font-bold text-teal-800">Request Details</h3>
                                    <button
                                      onClick={() => setExpandedRow(null)}
                                      className="flex items-center gap-1 p-1.5 md:px-3 md:py-2 text-sm bg-gradient-to-br from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-all duration-200 shadow-md hover:shadow-lg no-expand"
                                    >
                                      <X size={16} />
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                      <h4 className="font-bold text-teal-800 mb-1">Student Information</h4>
                                      <p><span className="font-semibold">ID:</span> <span className="ml-0.5">{history.student_user_id}</span></p>
                                      <p><span className="font-semibold">Name:</span> <span className="ml-0.5">{history.student_name}</span></p>
                                      <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.student_email}`} className="ml-0.5 text-blue-600 hover:text-blue-800 hover:underline">
                                        {history.student_email}
                                      </a></p>
                                      <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.student_phone}`} className="ml-0.5 text-blue-600 hover:text-blue-800">
                                        {history.student_phone}
                                      </a></p>
                                      <p><span className="font-semibold">Semester:</span> <span className="ml-0.5">{history.semester}</span></p>
                                      <p><span className="font-semibold">Department:</span> <span className="ml-0.5">{history.student_department}</span></p>
                                    </div>
                                    <div className="space-y-1.5">
                                      <h4 className="font-bold text-teal-800 mb-1">Counselling Request Information</h4>
                                      <p><span className="font-semibold">Reason:</span> <span className="ml-0.5">{history.reason}</span></p>
                                      <p><span className="font-semibold">Title:</span> <span className="ml-0.5">{history.counselling_title}</span></p>
                                      <p><span className="font-semibold">Details:</span> <span className="ml-0.5">{history.counselling_details}</span></p>
                                      <p><span className="font-semibold">Requested Send:</span> <span className="ml-0.5">{format(new Date(history.created_at), "MMM d, yyyy 'at' h:mm a")}</span></p>
                                      <p className="flex items-center">
                                        <span className="font-semibold">Status:</span>
                                        <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold shadow-sm ${statusDisplay.style}`}>
                                          {statusDisplay.text}
                                        </span>
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="11" className="text-base text-center font-semibold py-20">
                      {statusFilter === 'all'
                        ? 'No counseling history found.'
                        : `No ${statusFilter} counseling history found.`
                      }
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Stats and Controls - Only show if data is available */}
          {filteredHistories.length > 0 && (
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
                      <FaTimes size={16} />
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
                        <p><span className="font-semibold mr-1">ID:</span> {selectedHistory.student_user_id}</p>
                        <p><span className="font-semibold mr-1">Name:</span> {selectedHistory.student_name}</p>
                        <p><span className="font-semibold mr-1">Email:</span> {selectedHistory.student_email}</p>
                        <p><span className="font-semibold mr-1">Phone:</span> {selectedHistory.student_phone}</p>
                        <p><span className="font-semibold mr-1">Semester:</span> {selectedHistory.semester}</p>
                        <p><span className="font-semibold mr-1">Department:</span> {selectedHistory.student_department}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-bold text-teal-800 text-md">Counselling Request Information</h4>
                      <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                        <p><span className="font-semibold mr-1">Reason:</span> {selectedHistory.reason}</p>
                        <p><span className="font-semibold mr-1">Title:</span> {selectedHistory.counselling_title}</p>
                        <p><span className="font-semibold mr-1">Details:</span> {selectedHistory.counselling_details}</p>
                        <p><span className="font-semibold mr-1">Requested Send:</span> {format(new Date(selectedHistory.created_at), "MMM d, yyyy 'at' h:mm a")}</p>
                        <p className="flex items-center">
                          <span className="font-semibold mr-1">Status:</span>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold shadow-sm ${getStatusDisplay(selectedHistory.status).style}`}>
                            {getStatusDisplay(selectedHistory.status).text}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Message Modal */}
      <AnimatePresence>
        {selectedConversation && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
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
              onClick={(e) => e.stopPropagation()}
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
}

export default CounselingHistory;








// // 🔴 Final code (Another design or style)
// import React, { useState, useEffect, useContext, useRef } from "react";
// import { useQuery } from "@tanstack/react-query";
// import useAxiosSecure from "../../../Hooks/useAxiosSecure";
// import { Helmet } from "react-helmet-async";
// import { AuthContext } from "../../../Providers/AuthProviders";
// import MessageComponent from "../../../Shared/MessageCom/MessageComponent";
// import { motion, AnimatePresence } from "framer-motion";
// import { format } from "date-fns";
// import { FaSearch } from "react-icons/fa";
// import { MessagesSquare } from "lucide-react";

// const CounselingHistory = () => {
//   const { user } = useContext(AuthContext);
//   const axiosSecure = useAxiosSecure();
//   const [searchText, setSearchText] = useState("");
//   const [debouncedSearch, setDebouncedSearch] = useState("");
//   const [isTyping, setIsTyping] = useState(false);
//   const [isFocused, setIsFocused] = useState(false);
//   const [selectedConversation, setSelectedConversation] = useState(null);
//   const [unreadCounts, setUnreadCounts] = useState({});
//   const [expandedRow, setExpandedRow] = useState(null);
//   const [isSmallScreen, setIsSmallScreen] = useState(false);
//   const tableRef = useRef(null);

//   // Check screen size on mount and resize
//   useEffect(() => {
//     const checkScreenSize = () => {
//       setIsSmallScreen(window.innerWidth < 768);
//     };

//     checkScreenSize();
//     window.addEventListener('resize', checkScreenSize);

//     return () => window.removeEventListener('resize', checkScreenSize);
//   }, []);

//   // // Prevent body scrolling when modal is open
//   // useEffect(() => {
//   //   const handleTouchMove = (e) => {
//   //     if (selectedConversation) {
//   //       e.preventDefault();
//   //     }
//   //   };

//   //   if (selectedConversation) {
//   //     document.body.style.overflow = 'hidden';
//   //     document.addEventListener('touchmove', handleTouchMove, { passive: false });
//   //   } else {
//   //     document.body.style.overflow = 'auto';
//   //     document.removeEventListener('touchmove', handleTouchMove);
//   //   }

//   //   return () => {
//   //     document.body.style.overflow = 'auto';
//   //     document.removeEventListener('touchmove', handleTouchMove);
//   //   };
//   // }, [selectedConversation]);

//   // // Close expanded row when clicking outside
//   // useEffect(() => {
//   //   const handleClickOutside = (event) => {
//   //     if (expandedRow && tableRef.current && !tableRef.current.contains(event.target)) {
//   //       setExpandedRow(null);
//   //     }
//   //   };

//   //   document.addEventListener('mousedown', handleClickOutside);
//   //   return () => {
//   //     document.removeEventListener('mousedown', handleClickOutside);
//   //   };
//   // }, [expandedRow]);

//   // Debounce Effect
//   useEffect(() => {
//     if (searchText) {
//       setIsTyping(true);
//     }

//     const timer = setTimeout(() => {
//       setDebouncedSearch(searchText);
//       setIsTyping(false);
//     }, 400);

//     return () => clearTimeout(timer);
//   }, [searchText]);

//   const { data: histories = [], isLoading, isError, refetch } = useQuery({
//     queryKey: ['teacherCounselingHistory', user?.email, debouncedSearch],
//     queryFn: async () => {
//       const [historyRes, conversationsRes] = await Promise.all([
//         axiosSecure.get(`/counseling-history/${user.email}?search=${debouncedSearch}`),
//         axiosSecure.get(`/messages/${user.email}`) // /conversations/ {if any problem then use this api}
//       ]);

//       // Create mapping of unread counts by student_email and counseling_id
//       const countsMap = {};
//       conversationsRes.data.forEach(conv => {
//         const key = `${conv.participant_email}_${conv.counseling_id}`;
//         countsMap[key] = conv.unread_count;
//       });
//       setUnreadCounts(countsMap);

//       return historyRes.data.map(history => ({
//         ...history,
//         unread_count: countsMap[`${history.student_email}_${history.id}`] || 0
//       }));
//     },
//     enabled: !!user?.email
//   });

//   const handleSearchChange = (e) => {
//     setSearchText(e.target.value);
//   };

//   const handleSearchSubmit = () => {
//     setDebouncedSearch(searchText);
//   };

//   const openMessageModal = (email, counselingId) => {
//     setSelectedConversation({ email, counselingId });
//   };

//   const closeMessageModal = () => {
//     setSelectedConversation(null);
//     refetch();
//   };

//   const updateUnreadCount = (email, count) => {
//     setUnreadCounts(prev => ({
//       ...prev,
//       [email]: count
//     }));
//   };

//   const toggleRowExpansion = (id, e) => {
//     // Prevent closing when clicking on message button
//     if (e.target.closest('.message-button')) {
//       return;
//     }
//     setExpandedRow(expandedRow === id ? null : id);
//   };

//   if (isError) {
//     return (
//       <div className="flex justify-center items-center min-h-screen">
//         <p className="text-red-500">Failed to load counseling history. Please try again later.</p>
//       </div>
//     );
//   }

//   return (
//     <div className="pt-16 pb-8 min-h-screen">
//       <Helmet>
//         <title>Course Counseling History | Smart Mentoring System</title>
//       </Helmet>

//       <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-4 text-center bg-teal-50 p-1 shadow-md">
//         Counseling History
//       </h2>

//       <div className="px-3">
//         {/* Search Box */}
//         <div className="flex justify-end mb-3">
//           <div className="relative w-full md:max-w-xs">
//             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//               <FaSearch className="text-gray-500" />
//             </div>
//             <input
//               type="text"
//               value={searchText}
//               onChange={handleSearchChange}
//               placeholder="Search name, ID or semesters..."
//               className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
//             />
//           </div>
//         </div>

//         {/* Table */}
//         <div className="w-full mx-auto overflow-x-auto max-h-[700px] relative" ref={tableRef}>
//           <table className="w-full text-sm text-left border border-gray-200 whitespace-nowrap">
//             <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white uppercase sticky top-0 z-10">
//               <tr>
//                 <th className="px-3 py-3 border">ID</th>
//                 <th className="px-3 py-3 border">Name</th>
//                 <th className="px-3 py-3 border">Email</th>
//                 {/* <th className="px-3 py-3 border">Phone</th> */}
//                 {/* <th className="px-3 py-3 border">Department</th> */}
//                 <th className="px-3 py-3 border text-center">Semester</th>
//                 <th className="px-3 py-3 border">Reason</th>
//                 <th className="px-3 py-3 border">Session</th>
//                 <th className="px-3 py-3 border text-center">Action</th>
//               </tr>
//             </thead>
//             <tbody>
//               {(isLoading || isTyping) ? (
//                 <tr>
//                   <td colSpan="10" className="text-center py-12">
//                     <div className="flex flex-col justify-center items-center gap-3">
//                       <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
//                       <span className="ml-3">Searching...</span>
//                     </div>
//                   </td>
//                 </tr>
//               ) : histories.length > 0 ? (
//                 histories.map((history) => (
//                   <React.Fragment key={history.id}>
//                     <tr
//                       className={`cursor-pointer transition-colors duration-200 ${expandedRow === history.id
//                         ? 'bg-teal-50 border-l-4 border-teal-700'
//                         : 'bg-white hover:bg-teal-50'
//                         }`}
//                       onClick={(e) => toggleRowExpansion(history.id, e)}
//                     >
//                       <td className="px-3 py-2 border font-medium">{history.student_user_id}</td>
//                       <td className="px-3 py-2 border font-medium">{history.student_name}</td>
//                       <td className="px-3 py-2 border">{history.student_email}</td>
//                       {/* <td className="px-3 py-2 border">{history.student_phone}</td> */}
//                       {/* <td className="px-3 py-2 border">{history.student_department}</td> */}
//                       <td className="px-3 py-2 border text-center">
//                         <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-900">
//                           {history.semester}
//                         </span>
//                       </td>
//                       <td className="px-3 py-2 border">{history.reason}</td>
//                       <td className="px-3 py-2 border truncate">{history.counselling_title}</td>
//                       <td className="px-3 py-2 border text-center">
//                         <div className="relative inline-block message-button">
//                           <button
//                             onClick={(e) => {
//                               e.stopPropagation();
//                               openMessageModal(history.student_email, history.id);
//                             }}
//                             className="relative px-2 py-1 bg-gradient-to-bl from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-tl text-white font-semibold rounded-lg transition-colors duration-200"
//                             title="Send message"
//                           >
//                             <MessagesSquare size={22}/>
//                           </button>
//                           {unreadCounts[`${history.student_email}_${history.id}`] > 0 && (
//                             <div className="absolute -top-1.5 -right-2 flex items-center justify-center">
//                               {/* ping effect */}
//                               <span className="absolute w-5 h-5 bg-red-600 rounded-full opacity-70 animate-ping"></span>

//                               {/* badge */}
//                               <span className="relative bg-red-600 text-white text-[0.75rem] font-semibold rounded-full h-[1.2rem] w-[1.2rem] flex items-center justify-center">
//                                 {unreadCounts[`${history.student_email}_${history.id}`] > 9
//                                   ? '9+'
//                                   : unreadCounts[`${history.student_email}_${history.id}`]
//                                 }
//                               </span>
//                             </div>
//                           )}
//                         </div>
//                       </td>
//                     </tr>
//                     {/* {expandedRow === history.id && (
//                       <tr className="bg-teal-50">
//                         <td colSpan="10" className="px-3 py-3 border">
//                           <motion.div
//                             initial={{ opacity: 0, height: 0 }}
//                             animate={{ opacity: 1, height: 'auto' }}
//                             transition={{ duration: 0.2 }}
//                             className="overflow-hidden"
//                           >
//                             <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                               <h4 className="font-bold text-teal-800 mb-1">Details:</h4>
//                               <p className="text-gray-700 whitespace-pre-line">{history.counselling_details}</p>

//                               <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
//                                 <div className="space-y-1">
//                                   <h4 className="font-bold text-teal-800">Student Information:</h4>
//                                   <p><span className="font-semibold">ID:</span> {history.student_user_id}</p>
//                                   <p><span className="font-semibold">Name:</span> {history.student_name}</p>
//                                   <p><span className="font-semibold">Email:</span> {history.student_email}</p>
//                                   <p><span className="font-semibold">Phone:</span> {history.student_phone}</p>
//                                 </div>
//                                 <div className="space-y-1">
//                                   <h4 className="font-bold text-teal-800">Session Information:</h4>
//                                   <p><span className="font-semibold">Department:</span> {history.student_department}</p>
//                                   <p><span className="font-semibold">Semester:</span> {history.semester}</p>
//                                   <p><span className="font-semibold">Reason:</span> {history.reason}</p>
//                                   <p><span className="font-semibold">Session:</span> {history.counselling_title}</p>
//                                 </div>
//                               </div>

//                               <div className="mt-5">
//                                 <h4 className="font-bold text-teal-800 mb-1">Requested Timestamp:</h4>
//                               </div>
//                             </div>
//                           </motion.div>
//                         </td>
//                       </tr>
//                     )} */}

//                     {expandedRow === history.id && (
//                       <tr className="bg-teal-50">
//                         {/* Content for all screens */}
//                         <td
//                           colSpan={isSmallScreen ? "4" : "9"}
//                           className="px-3 py-3 border"
//                         >
//                           <motion.div
//                             initial={{ opacity: 0, height: 0 }}
//                             animate={{ opacity: 1, height: 'auto' }}
//                             transition={{ duration: 0.2 }}
//                             className="overflow-hidden"
//                           >
//                             <motion.div
//                               initial={{ opacity: 0, height: 0 }}
//                               animate={{ opacity: 1, height: 'auto' }}
//                               transition={{ duration: 0.2 }}
//                               className="overflow-hidden"
//                             >
//                               <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                                   <div className="space-y-1">
//                                     <h4 className="font-bold text-teal-800">Student Information:</h4>
//                                     <p><span className="font-semibold">ID:</span> {history.student_user_id}</p>
//                                     <p><span className="font-semibold">Name:</span> {history.student_name}</p>
//                                     <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.student_email}`} className="text-blue-700 hover:underline">
//                                       {history.student_email}
//                                     </a></p>
//                                     <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.student_phone}`} className="text-blue-700 hover:underline">
//                                       {history.student_phone}
//                                     </a></p>
//                                     <p><span className="font-semibold">Semester:</span> {history.semester}</p>
//                                     <p><span className="font-semibold">Department:</span> {history.student_department}</p>
//                                   </div>
//                                   <div className="space-y-1">
//                                     <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
//                                     <p><span className="font-semibold">Reason:</span> {history.reason}</p>
//                                     <p><span className="font-semibold">Title:</span> {history.counselling_title}</p>
//                                     <p><span className="font-semibold">Details:</span> {history.counselling_details}</p>
//                                     <p><span className="font-semibold">Requested Timestamp:</span> {format(new Date(history.created_at), "MMM d, yyyy 'at' h:mm a")}</p>
//                                   </div>
//                                 </div>
//                               </div>
//                             </motion.div>
//                           </motion.div>
//                         </td>
//                       </tr>
//                     )}
//                   </React.Fragment>
//                 ))
//               ) : (
//                 <tr>
//                   <td colSpan="10" className="text-base text-center py-8">
//                     No counseling history found.
//                   </td>
//                 </tr>
//               )}
//             </tbody>
//           </table>
//         </div>
//       </div>

//       {/* Message Modal */}
//       <AnimatePresence>
//         {selectedConversation && (
//           <>
//             <motion.div
//               initial={{ opacity: 0 }}
//               animate={{ opacity: 1 }}
//               exit={{ opacity: 0 }}
//               transition={{ duration: 0.2 }}
//               className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50"
//               onClick={closeMessageModal}
//             />

//             <motion.div
//               initial={{ opacity: 0, y: 20, scale: 0.95 }}
//               animate={{ opacity: 1, y: 0, scale: 1 }}
//               exit={{ opacity: 0, y: 20, scale: 0.95 }}
//               transition={{
//                 type: "spring",
//                 damping: 20,
//                 stiffness: 300,
//                 duration: 0.3
//               }}
//               className="fixed inset-0 flex items-center justify-center z-50 px-2"
//             >
//               <div className="bg-white rounded-xl w-full max-w-2xl h-[90vh]">
//                 {selectedConversation && (
//                   <MessageComponent
//                     receiverEmail={selectedConversation.email}
//                     counselingId={selectedConversation.counselingId}
//                     onClose={closeMessageModal}
//                     updateUnreadCount={(key, count) => {
//                       setUnreadCounts(prev => ({ ...prev, [key]: count }));
//                     }}
//                   />
//                 )}
//               </div>
//             </motion.div>
//           </>
//         )}
//       </AnimatePresence>
//     </div>
//   );
// }

// export default CounselingHistory;
