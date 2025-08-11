import React, { useState, useEffect, useContext, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { Helmet } from "react-helmet-async";
import { AuthContext } from "../../../Providers/AuthProviders";
import MessageComponent from "../../../Shared/MessageCom/MessageComponent";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { FaSearch, FaTimes } from "react-icons/fa";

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

const CounselingHistory = () => {
  // window.scrollTo(0, 0);
  const { user } = useContext(AuthContext);
  const axiosSecure = useAxiosSecure();
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [expandedRow, setExpandedRow] = useState(null);
  const tableRef = useRef(null);

  // Prevent body scrolling when modal is open
  useEffect(() => {
    const handleTouchMove = (e) => {
      if (selectedConversation) {
        e.preventDefault();
      }
    };

    if (selectedConversation) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('touchmove', handleTouchMove, { passive: false });
    } else {
      document.body.style.overflow = 'auto';
      document.removeEventListener('touchmove', handleTouchMove);
    }

    return () => {
      document.body.style.overflow = 'auto';
      document.removeEventListener('touchmove', handleTouchMove);
    };
  }, [selectedConversation]);

  // Close expanded row when clicking outside
  // useEffect(() => {
  //   const handleClickOutside = (event) => {
  //     if (expandedRow && tableRef.current && !tableRef.current.contains(event.target)) {
  //       setExpandedRow(null);
  //     }
  //   };

  //   document.addEventListener('mousedown', handleClickOutside);
  //   return () => {
  //     document.removeEventListener('mousedown', handleClickOutside);
  //   };
  // }, [expandedRow]);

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
        axiosSecure.get(`/conversations/${user.email}`)
      ]);

      // Create mapping of unread counts by student_email and counseling_id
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

  const handleSearchChange = (e) => {
    setSearchText(e.target.value);
  };

  const handleSearchSubmit = () => {
    setDebouncedSearch(searchText);
  };

  const openMessageModal = (email, counselingId) => {
    setSelectedConversation({ email, counselingId });
  };

  const closeMessageModal = () => {
    setSelectedConversation(null);
    refetch();
  };

  const updateUnreadCount = (email, count) => {
    setUnreadCounts(prev => ({
      ...prev,
      [email]: count
    }));
  };

  const toggleRowExpansion = (id, e) => {
    // Prevent closing when clicking on message button
    if (e.target.closest('.message-button')) {
      return;
    }
    setExpandedRow(expandedRow === id ? null : id);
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
        <title>Counseling History | Smart Mentoring System</title>
      </Helmet>

      <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-4 text-center bg-teal-50 p-1 shadow-md">
        Counseling History
      </h2>

      <div className="px-3 lg:px-4">
        {/* Search Box */}
        {/* <div className="flex justify-end mb-3">
          <div className="flex w-full max-w-xs border border-gray-300 rounded-lg overflow-hidden">
            <input
              type="text"
              value={searchText}
              onChange={handleSearchChange}
              placeholder="Search name, ID or semesters..."
              className="flex-grow px-4 py-2 focus:outline-none placeholder:text-gray-500"
            />
            <button
              onClick={handleSearchSubmit}
              className="px-4 bg-teal-600 hover:bg-teal-700 text-white flex items-center justify-center"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
        </div> */}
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
              className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
            />
          </div>
        </div>

        {/* Table */}
        <div className="w-full mx-auto overflow-x-auto" ref={tableRef}>
          <table className="w-full text-sm text-left border border-gray-200">
            <thead className="bg-teal-800 text-white">
              <tr>
                <th className="px-3 py-3 border">Student Id</th>
                <th className="px-3 py-3 border">Student Name</th>
                <th className="px-3 py-3 border">Email</th>
                <th className="px-3 py-3 border">Phone</th>
                <th className="px-3 py-3 border">Department</th>
                <th className="px-3 py-3 border">Semester</th>
                <th className="px-3 py-3 border">Reason</th>
                <th className="px-3 py-3 border">Session</th>
                <th className="px-4 py-3 border">Message</th>
              </tr>
            </thead>
            <tbody>
              {(isLoading || isTyping) ? (
                <tr>
                  <td colSpan="10" className="text-center py-8">
                    <div className="flex flex-col justify-center items-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
                      <span className="ml-3">Searching...</span>
                    </div>
                  </td>
                </tr>
              ) : histories.length > 0 ? (
                histories.map((history) => (
                  <React.Fragment key={history.id}>
                    <tr
                      className={`cursor-pointer transition-colors duration-200 ${expandedRow === history.id
                        ? 'bg-teal-50 border-l-4 border-teal-500'
                        : 'bg-white hover:bg-teal-50'
                        }`}
                      onClick={(e) => toggleRowExpansion(history.id, e)}
                    >
                      <td className="px-3 py-2 border font-medium">{history.student_user_id}</td>
                      <td className="px-3 py-2 border font-medium">{history.student_name}</td>
                      <td className="px-3 py-2 border">{history.student_email}</td>
                      <td className="px-3 py-2 border">{history.student_phone}</td>
                      <td className="px-3 py-2 border">{history.student_department}</td>
                      <td className="px-3 py-2 border">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800">
                          {history.semester}
                        </span>
                      </td>
                      <td className="px-3 py-2 border">{history.reason}</td>
                      <td className="px-3 py-2 border">{history.counselling_title}</td>
                      <td className="px-2 py-2 border">
                        <div className="relative inline-block message-button">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openMessageModal(history.student_email, history.id);
                            }}
                            className="px-2 py-1 bg-teal-600 hover:bg-teal-500 text-white font-medium message-button rounded-md transition-colors duration-200"
                          >
                            Message
                          </button>
                          {unreadCounts[`${history.student_email}_${history.id}`] > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center">
                              {unreadCounts[`${history.student_email}_${history.id}`] > 9
                                ? '9+'
                                : unreadCounts[`${history.student_email}_${history.id}`]
                              }
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                    {/* {expandedRow === history.id && (
                      <tr className="bg-teal-50">
                        <td colSpan="10" className="px-3 py-3 border">
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                              <h4 className="font-bold text-teal-800 mb-1">Details:</h4>
                              <p className="text-gray-700 whitespace-pre-line">{history.counselling_details}</p>

                              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                  <h4 className="font-bold text-teal-800">Student Information:</h4>
                                  <p><span className="font-semibold">ID:</span> {history.student_user_id}</p>
                                  <p><span className="font-semibold">Name:</span> {history.student_name}</p>
                                  <p><span className="font-semibold">Email:</span> {history.student_email}</p>
                                  <p><span className="font-semibold">Phone:</span> {history.student_phone}</p>
                                </div>
                                <div className="space-y-1">
                                  <h4 className="font-bold text-teal-800">Session Information:</h4>
                                  <p><span className="font-semibold">Department:</span> {history.student_department}</p>
                                  <p><span className="font-semibold">Semester:</span> {history.semester}</p>
                                  <p><span className="font-semibold">Reason:</span> {history.reason}</p>
                                  <p><span className="font-semibold">Session:</span> {history.counselling_title}</p>
                                </div>
                              </div>

                              <div className="mt-5">
                                <h4 className="font-bold text-teal-800 mb-1">Date & Time:</h4>
                                <p>{formatBangladeshDate(history.created_at)} at {formatBangladeshTime(history.created_at)}</p>
                              </div>
                            </div>
                          </motion.div>
                        </td>
                      </tr>
                    )} */}

                    {expandedRow === history.id && (
                      <tr className="bg-teal-50">
                        {/* Content for large screens */}
                        <td
                          colSpan={10}
                          className="px-3 py-3 border hidden md:table-cell"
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
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="space-y-1">
                                    <h4 className="font-bold text-teal-800">Student Information:</h4>
                                    <p><span className="font-semibold">ID:</span> {history.student_user_id}</p>
                                    <p><span className="font-semibold">Name:</span> {history.student_name}</p>
                                    <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.student_email}`} className="text-blue-700 hover:underline">
                                      {history.student_email}
                                    </a></p>
                                    <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.student_phone}`} className="text-blue-700 hover:underline">
                                      {history.student_phone}
                                    </a></p>
                                    <p><span className="font-semibold">Department:</span> {history.student_department}</p>
                                    <p><span className="font-semibold">Semester:</span> {history.semester}</p>
                                  </div>
                                  <div className="space-y-1">
                                    <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
                                    <p><span className="font-semibold">Reason:</span> {history.reason}</p>
                                    <p><span className="font-semibold">Title:</span> {history.counselling_title}</p>
                                    <p><span className="font-semibold">Details:</span> {history.counselling_details}</p>
                                    {/* <p><span className="font-semibold">Date & Time:</span> {formatBangladeshDate(history.request_date)} at {formatBangladeshTime(history.request_date)}</p> */}
                                    <p><span className="font-semibold">Date & Time:</span> {format(new Date(history.created_at), 'MMMM d, yyyy - h:mm a')}</p>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          </motion.div>
                        </td>

                        {/* Content for small screens */}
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
                                    <p><span className="font-semibold">ID:</span> {history.student_user_id}</p>
                                    <p><span className="font-semibold">Name:</span> {history.student_name}</p>
                                    <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.student_email}`} className="text-blue-700 hover:underline">
                                      {history.student_email}
                                    </a></p>
                                    <p><span className="font-semibold">Phone:</span> <a href={`tel:${history.student_phone}`} className="text-blue-700 hover:underline">
                                      {history.student_phone}
                                    </a></p>
                                    <p><span className="font-semibold">Department:</span> {history.student_department}</p>
                                    <p><span className="font-semibold">Semester:</span> {history.semester}</p>
                                  </div>
                                  <div className="space-y-1">
                                    <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
                                    <p><span className="font-semibold">Reason:</span> {history.reason}</p>
                                    <p><span className="font-semibold">Title:</span> {history.counselling_title}</p>
                                    <p><span className="font-semibold">Details:</span> {history.counselling_details}</p>
                                    {/* <p><span className="font-semibold">Date & Time:</span> {formatBangladeshDate(history.request_date)} at {formatBangladeshTime(history.request_date)}</p> */}
                                    <p><span className="font-semibold">Date & Time:</span> {format(new Date(history.created_at), 'MMMM d, yyyy - h:mm a')}</p>
                                  </div>
                                </div>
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
                  <td colSpan="10" className="text-center py-8 text-gray-500">
                    No counseling history found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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
            >
              <div className="bg-white rounded-lg w-full max-w-2xl h-[80vh] flex flex-col">
                {/* 🔴Not Remove */}
                {/* <div className="flex justify-between items-center mb-4"> p-4
                  <h3 className="text-lg font-bold">Counselling Message</h3>
                  <button
                    onClick={closeMessageModal}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div> */}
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
