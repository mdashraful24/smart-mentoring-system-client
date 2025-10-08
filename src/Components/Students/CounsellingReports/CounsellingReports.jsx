import React, { useContext, useState, useEffect, useRef } from "react";
import { AuthContext } from "../../../Providers/AuthProviders";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import MessageComponent from "../../../Shared/MessageCom/MessageComponent";
import { format } from "date-fns";

const CounsellingReports = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [unreadCounts, setUnreadCounts] = useState({});
    const [expandedRow, setExpandedRow] = useState(null);
    const tableRef = useRef(null);

    // // Close expanded row when clicking outside
    // useEffect(() => {
    //     const handleClickOutside = (event) => {
    //         if (expandedRow && tableRef.current && !tableRef.current.contains(event.target)) {
    //             setExpandedRow(null);
    //         }
    //     };

    //     document.addEventListener('mousedown', handleClickOutside);
    //     return () => {
    //         document.removeEventListener('mousedown', handleClickOutside);
    //     };
    // }, [expandedRow]);

    const { data: histories = [], isLoading, isError, refetch } = useQuery({
        queryKey: ['studentCounselingHistory', user?.email],
        queryFn: async () => {
            const [historyRes, conversationsRes] = await Promise.all([
                axiosSecure.get(`/student-counseling-history/${user.email}`),
                axiosSecure.get(`/messages/${user.email}`) // /conversations/ {if any problem then use this api}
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
                {/* <p className="mt-3 text-gray-600">Loading profile...</p> */}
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

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Counseling Reports
            </h2>

            <div className="px-3">
                {/* Table */}
                <div className="w-full mx-auto overflow-x-auto max-h-[700px] relative" ref={tableRef}>
                    <table className="w-full text-sm text-left border border-gray-200">
                        <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white sticky top-0 z-10">
                            <tr>
                                <th className="px-3 py-3 border">Mentor Name</th>
                                <th className="px-3 py-3 border">Mentor Email</th>
                                <th className="px-3 py-3 border">Mentor Phone</th>
                                {/* <th className="px-3 py-3 border">Department</th> */}
                                <th className="px-3 py-3 border">Reason</th>
                                <th className="px-3 py-3 border">Session</th>
                                <th className="px-3 py-3 border">Request Date</th>
                                <th className="px-4 py-3 border">Message</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan="8" className="text-center py-8">
                                        <div className="flex flex-col justify-center items-center gap-3">
                                            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
                                        </div>
                                    </td>
                                </tr>
                            ) : histories.length > 0 ? (
                                histories.map((history) => (
                                    <React.Fragment key={history.id}>
                                        <tr
                                            className={`cursor-pointer transition-colors duration-200 ${expandedRow === history.id
                                                ? 'bg-teal-50 border-l-4 border-teal-800'
                                                : 'bg-white hover:bg-teal-50'
                                                }`}
                                            onClick={(e) => toggleRowExpansion(history.id, e)}
                                        >
                                            <td className="px-3 py-2 border font-medium">{history.mentor_name}</td>
                                            <td className="px-3 py-2 border">{history.mentor_email}</td>
                                            <td className="px-3 py-2 border">{history.mentor_phone}</td>
                                            {/* <td className="px-3 py-2 border">{history.mentor_department}</td> */}
                                            <td className="px-3 py-2 border">{history.reason}</td>
                                            <td className="px-3 py-2 border">{history.counselling_title}</td>
                                            <td className="px-3 py-2 border">
                                                {format(new Date(history.created_at), "MMMM d, yyyy")}
                                            </td>
                                            <td className="px-3 py-2 border">
                                                <div className="relative inline-block message-button">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openMessageModal(history.mentor_email, history.id);
                                                        }}
                                                        className="px-2 py-1 bg-gradient-to-tr from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-tl text-white font-semibold message-button rounded-lg transition-colors duration-200"
                                                        title="Send message"
                                                    >
                                                        Message
                                                    </button>
                                                    {unreadCounts[`${history.mentor_email}_${history.id}`] > 0 && (
                                                        <span className="absolute -top-1.5 -right-2 bg-red-500 text-white  text-[0.8rem] font-semibold rounded-full h-[1.2rem] w-[1.2rem] flex items-center justify-center">
                                                            {unreadCounts[`${history.mentor_email}_${history.id}`] > 9
                                                                ? '9+'
                                                                : unreadCounts[`${history.mentor_email}_${history.id}`]
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                        {expandedRow === history.id && (
                                            <tr className="bg-teal-50">
                                                {/* Content for large screens */}
                                                <td colSpan="10" className="px-3 py-0 border hidden md:table-cell">
                                                    <AnimatePresence>
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden py-3"
                                                        >
                                                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Mentor Information:</h4>
                                                                        <p><span className="font-semibold">Employee ID:</span> {history.mentor_user_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {history.mentor_name}</p>
                                                                        <p><span className="font-semibold">Designation:</span> {history.mentor_designation}</p>
                                                                        <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.mentor_email}`} className="text-blue-700 hover:underline">
                                                                            {history.mentor_email}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Phone:</span> <a href={`mailto:${history.mentor_phone}`} className="text-blue-700">
                                                                            {history.mentor_phone}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Department:</span> {history.mentor_department}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
                                                                        <p><span className="font-semibold">Reason:</span> {history.reason}</p>
                                                                        <p><span className="font-semibold">Title:</span> {history.counselling_title}</p>
                                                                        <p><span className="font-semibold">Details:</span> {history.counselling_details}</p>
                                                                        <p><span className="font-semibold">Requested Timestamp:</span> {format(new Date(history.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    </AnimatePresence>
                                                </td>

                                                {/* Content for small screens */}
                                                <td colSpan="4" className="px-3 py-0 border table-cell sm:hidden">
                                                    <AnimatePresence>
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden py-3"
                                                        >
                                                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Mentor Information:</h4>
                                                                        <p><span className="font-semibold">Employee ID:</span> {history.mentor_user_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {history.mentor_name}</p>
                                                                        <p><span className="font-semibold">Designation:</span> {history.mentor_designation}</p>
                                                                        <p><span className="font-semibold">Email:</span> <a href={`mailto:${history.mentor_email}`} className="text-blue-700 hover:underline">
                                                                            {history.mentor_email}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Phone:</span> <a href={`mailto:${history.mentor_phone}`} className="text-blue-700">
                                                                            {history.mentor_phone}
                                                                        </a></p>
                                                                        <p><span className="font-semibold">Department:</span> {history.mentor_department}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
                                                                        <p><span className="font-semibold">Reason:</span> {history.reason}</p>
                                                                        <p><span className="font-semibold">Title:</span> {history.counselling_title}</p>
                                                                        <p><span className="font-semibold">Details:</span> {history.counselling_details}</p>
                                                                        <p><span className="font-semibold">Requested Timestamp:</span> {format(new Date(history.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    </AnimatePresence>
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