import React, { useContext, useState, useEffect, useRef } from "react";
import { AuthContext } from "../../Providers/AuthProviders";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import MessageComponent from "../../Shared/MessageComponent";
import { motion, AnimatePresence } from "framer-motion";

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

const CounsellingReports = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [unreadCounts, setUnreadCounts] = useState({});
    const [expandedRow, setExpandedRow] = useState(null);
    const tableRef = useRef(null);

    // Close expanded row when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (expandedRow && tableRef.current && !tableRef.current.contains(event.target)) {
                setExpandedRow(null);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [expandedRow]);

    const { data: histories = [], isLoading, isError, refetch } = useQuery({
        queryKey: ['studentCounselingHistory', user?.email],
        queryFn: async () => {
            const [historyRes, conversationsRes] = await Promise.all([
                axiosSecure.get(`/student-counseling-history/${user.email}`),
                axiosSecure.get(`/conversations/${user.email}`)
            ]);

            // Create mapping of unread counts by mentor_email and counseling_id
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

    const openMessageModal = (email, counselingId) => {
        setSelectedConversation({ email, counselingId });
    };

    const closeMessageModal = () => {
        setSelectedConversation(null);
        refetch();
    };

    const toggleRowExpansion = (id, e) => {
        // Prevent closing when clicking on message button
        if (e.target.closest('.message-button')) {
            return;
        }
        setExpandedRow(expandedRow === id ? null : id);
    };

    if (!user || isLoading) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                <p className="mt-3 text-gray-600">Loading profile...</p>
            </div>
        );
    }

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
                <title>Counseling Report | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-3 shadow-md">
                Counseling Reports
            </h2>

            <div className="px-4">
                {/* Table */}
                <div className="w-full mx-auto overflow-x-auto" ref={tableRef}>
                    <table className="w-full text-sm text-left text-gray-700 border border-gray-200">
                        <thead className="bg-teal-600 text-white">
                            <tr>
                                <th className="px-3 py-3 border">Mentor Name</th>
                                <th className="px-3 py-3 border">Mentor Email</th>
                                <th className="px-3 py-3 border">Mentor Phone</th>
                                <th className="px-3 py-3 border">Department</th>
                                <th className="px-3 py-3 border">Semester</th>
                                <th className="px-3 py-3 border">Reason</th>
                                <th className="px-3 py-3 border">Session</th>
                                <th className="px-3 py-3 border">Date & Time</th>
                                <th className="px-4 py-3 border">Message</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan="8" className="text-center py-8">
                                        <div className="flex flex-col justify-center items-center gap-3">
                                            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
                                            <span className="ml-3">Loading...</span>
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
                                            <td className="px-3 py-3 border">{history.mentor_name}</td>
                                            <td className="px-3 py-3 border">{history.mentor_email}</td>
                                            <td className="px-3 py-3 border">{history.mentor_phone}</td>
                                            <td className="px-3 py-3 border">{history.student_department}</td>
                                            <td className="px-3 py-3 border">{history.semester}</td>
                                            <td className="px-3 py-3 border">{history.reason}</td>
                                            <td className="px-3 py-3 border">{history.counselling_title}</td>
                                            <td className="px-3 py-3 border">
                                                {formatBangladeshDate(history.created_at)} at {formatBangladeshTime(history.created_at)}
                                            </td>
                                            <td className="px-3 py-3 border">
                                                <div className="relative inline-block message-button">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openMessageModal(history.mentor_email, history.id);
                                                        }}
                                                        className="px-3 py-1.5 bg-teal-500 hover:bg-teal-600 text-white font-medium message-button rounded-md transition-colors duration-200"
                                                    >
                                                        Message
                                                    </button>
                                                    {unreadCounts[`${history.mentor_email}_${history.id}`] > 0 && (
                                                        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                                                            {unreadCounts[`${history.mentor_email}_${history.id}`] > 9
                                                                ? '9+'
                                                                : unreadCounts[`${history.mentor_email}_${history.id}`]
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                        <tr className="bg-teal-50">
                                            <td colSpan="10" className="px-3 py-0 border">
                                                <AnimatePresence>
                                                    {expandedRow === history.id && (
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden py-3"
                                                        >
                                                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                <h4 className="font-bold text-teal-800 mb-1">Details:</h4>
                                                                <p className="text-gray-700 whitespace-pre-line">{history.counselling_details}</p>

                                                                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800 mb-1">Student Information:</h4>
                                                                        <p><span className="font-semibold">ID:</span> {history.student_user_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {history.student_name}</p>
                                                                        <p><span className="font-semibold">Email:</span> {history.student_email}</p>
                                                                        <p><span className="font-semibold">Phone:</span> {history.student_phone}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800 mb-1">Session Information:</h4>
                                                                        <p><span className="font-semibold">Mentor:</span> {history.mentor_name}</p>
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
                                                    )}
                                                </AnimatePresence>
                                            </td>
                                        </tr>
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
                            <div className="bg-gray-200 rounded-lg p-4 w-full max-w-2xl h-[80vh] flex flex-col">
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-lg font-bold">Counselling Message</h3>
                                    <button
                                        onClick={closeMessageModal}
                                        className="text-gray-500 hover:text-gray-700"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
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







// // ⚠️Please don't remove without permission.
// import { useContext, useState, useEffect } from "react";
// import { AuthContext } from "../../Providers/AuthProviders";
// import useAxiosSecure from "../../Hooks/useAxiosSecure";
// import { Helmet } from "react-helmet-async";
// import { useQuery } from "@tanstack/react-query";
// import MessageComponent from "../../Shared/MessageComponent";
// import { motion, AnimatePresence } from "framer-motion";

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

// const CounsellingReports = () => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const [selectedConversation, setSelectedConversation] = useState(null);
//     const [unreadCounts, setUnreadCounts] = useState({});

//     const { data: histories = [], isLoading, isError, refetch } = useQuery({
//         queryKey: ['studentCounselingHistory', user?.email],
//         queryFn: async () => {
//             const [historyRes, conversationsRes] = await Promise.all([
//                 axiosSecure.get(`/student-counseling-history/${user.email}`),
//                 axiosSecure.get(`/conversations/${user.email}`)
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
//         refetch(); // Refresh to update unread counts
//     };

//     const updateUnreadCount = (email, count) => {
//         setUnreadCounts(prev => ({
//             ...prev,
//             [email]: count
//         }));
//     };

//     if (!user || isLoading) {
//         return (
//             <div className="flex flex-col justify-center items-center min-h-screen">
//                 <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
//                 <p className="mt-3 text-gray-600">Loading profile...</p>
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

//             {/* Title */}
//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-3 shadow-md">
//                 Counseling History
//             </h2>

//             {/* Table */}
//             <div className="w-full mx-auto overflow-x-auto px-4">
//                 <table className="w-full text-sm text-left text-gray-700 border border-gray-200">
//                     <thead className="bg-teal-600 text-white">
//                         <tr>
//                             <th className="px-4 py-3 border">Student Id</th>
//                             <th className="px-4 py-3 border">Student Name</th>
//                             <th className="px-4 py-3 border">Email</th>
//                             <th className="px-4 py-3 border">Phone</th>
//                             <th className="px-4 py-3 border">Department</th>
//                             <th className="px-4 py-3 border">Semester</th>
//                             <th className="px-4 py-3 border">Reason</th>
//                             <th className="px-4 py-3 border">Title</th>
//                             <th className="px-4 py-3 border">Details</th>
//                             <th className="px-4 py-3 border">Date & Time</th>
//                             <th className="px-4 py-3 border">Message</th>
//                         </tr>
//                     </thead>
//                     <tbody>
//                         {isLoading ? (
//                             <tr>
//                                 <td colSpan="12" className="text-center py-8">
//                                     <div className="flex justify-center items-center">
//                                         <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
//                                         <span className="ml-3 text-gray-600">Loading...</span>
//                                     </div>
//                                 </td>
//                             </tr>
//                         ) : histories.length > 0 ? (
//                             histories.map((history) => (
//                                 <tr key={history.id} className="bg-white hover:bg-teal-50">
//                                     <td className="px-4 py-3 border">{history.student_user_id}</td>
//                                     <td className="px-4 py-3 border">{history.student_name}</td>
//                                     <td className="px-4 py-3 border">{history.student_email}</td>
//                                     <td className="px-4 py-3 border">{history.student_phone}</td>
//                                     <td className="px-4 py-3 border">{history.student_department}</td>
//                                     <td className="px-4 py-3 border">{history.semester}</td>
//                                     <td className="px-4 py-3 border">{history.reason}</td>
//                                     <td className="px-4 py-3 border">{history.counselling_title}</td>
//                                     <td className="px-4 py-3 border">{history.counselling_details}</td>
//                                     <td className="px-4 py-3 border">
//                                         {formatBangladeshDate(history.created_at)} at {formatBangladeshTime(history.created_at)}
//                                     </td>
//                                     <td className="px-4 py-3 border">
//                                         <div className="relative inline-block">
//                                             <button
//                                                 onClick={() => openMessageModal(history.mentor_email, history.id)}
//                                                 className="text-teal-600 hover:text-teal-800 font-medium"
//                                             >
//                                                 Message
//                                             </button>
//                                             {unreadCounts[`${history.mentor_email}_${history.id}`] > 0 && (
//                                                 <span className="absolute -top-2.5 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center">
//                                                     {unreadCounts[`${history.mentor_email}_${history.id}`] > 9
//                                                         ? '9+'
//                                                         : unreadCounts[`${history.mentor_email}_${history.id}`]
//                                                     }
//                                                 </span>
//                                             )}
//                                         </div>
//                                     </td>
//                                 </tr>
//                             ))
//                         ) : (
//                             <tr>
//                                 <td colSpan="12" className="text-center py-8 text-gray-500">
//                                     No counseling history found.
//                                 </td>
//                             </tr>
//                         )}
//                     </tbody>
//                 </table>
//             </div>

//             {/* Feedback Modal with Framer Motion */}
//             <AnimatePresence>
//                 {selectedConversation && (
//                     <>
//                         <motion.div
//                             initial={{ opacity: 0 }}
//                             animate={{ opacity: 1 }}
//                             exit={{ opacity: 0 }}
//                             transition={{ duration: 0.3 }}
//                             className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40"
//                             onClick={closeMessageModal}
//                         />

//                         <motion.div
//                             initial={{ opacity: 0, y: 20 }}
//                             animate={{ opacity: 1, y: 0 }}
//                             exit={{ opacity: 0, y: 20 }}
//                             transition={{
//                                 type: "spring",
//                                 damping: 25,
//                                 stiffness: 300,
//                                 duration: 0.3
//                             }}
//                             className="fixed inset-0 flex items-center justify-center z-50 px-2"
//                         >
//                             <div className="bg-gray-200 rounded-lg p-4 w-full max-w-2xl h-[80vh] flex flex-col">
//                                 <div className="flex justify-between items-center mb-4">
//                                     <h3 className="text-lg font-bold">Counselling Message</h3>
//                                     <button
//                                         onClick={closeMessageModal}
//                                         className="text-gray-500 hover:text-gray-700"
//                                     >
//                                         <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
//                                         </svg>
//                                     </button>
//                                 </div>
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
// }

// export default CounsellingReports;