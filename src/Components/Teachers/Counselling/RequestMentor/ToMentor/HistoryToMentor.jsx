import React, { useState, useEffect, useContext, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { AuthContext } from "../../../../../Providers/AuthProviders";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";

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
    const [searchText, setSearchText] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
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

    const handleSearchChange = (e) => {
        setSearchText(e.target.value);
    };

    const handleSearchSubmit = () => {
        setDebouncedSearch(searchText);
    };

    const toggleRowExpansion = (id, e) => {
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
                <title>Counseling Request History | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-4 text-center bg-teal-50 p-2 shadow-md">
                Counseling Request History
            </h2>

            <div className="px-4">
                {/* Search Box */}
                <div className="flex justify-end items-center mb-3">
                    <div className="relative w-full max-w-sm group">
                        <label
                            htmlFor="premium-search"
                            className={`absolute left-5 transition-all duration-200 pointer-events-none ${isFocused || searchText
                                ? '-top-3 text-sm bg-gray-100 px-2 rounded-xl'
                                : 'top-1/2 -translate-y-1/2 text-gray-500'
                                }`}
                        >
                            Search name, id or semesters...
                        </label>

                        <div className={`flex shadow-sm rounded-xl overflow-hidden ${isFocused ? 'ring-2 ring-teal-500 border border-teal-500' : 'border border-gray-300'
                            }`}>
                            <input
                                id="premium-search"
                                type="text"
                                value={searchText}
                                onChange={handleSearchChange}
                                onFocus={() => setIsFocused(true)}
                                onBlur={() => setIsFocused(false)}
                                className="flex-grow px-5 py-2.5 focus:outline-none transition-all duration-200"
                            />
                            <button
                                onClick={handleSearchSubmit}
                                className="px-6 bg-teal-600 hover:bg-teal-700 transition-colors duration-200 flex items-center justify-center"
                            >
                                <svg
                                    className="w-5 h-5 text-white"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    viewBox="0 0 24 24"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="w-full mx-auto overflow-x-auto" ref={tableRef}>
                    <table className="w-full text-sm text-left text-gray-700 border border-gray-200">
                        <thead className="bg-teal-600 text-white">
                            <tr>
                                <th className="px-3 py-3 border">Student Id</th>
                                <th className="px-3 py-3 border">Student Name</th>
                                <th className="px-3 py-3 border">Email</th>
                                <th className="px-3 py-3 border">Phone</th>
                                <th className="px-3 py-3 border">Department</th>
                                <th className="px-3 py-3 border">Semester</th>
                                <th className="px-3 py-3 border">Reason</th>
                                <th className="px-3 py-3 border">Session</th>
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
                                            <td className="px-3 py-2 border">{history.student_id}</td>
                                            <td className="px-3 py-2 border">{history.student_name}</td>
                                            <td className="px-3 py-2 border">{history.student_email}</td>
                                            <td className="px-3 py-2 border">{history.student_phone}</td>
                                            <td className="px-3 py-2 border">{history.student_department}</td>
                                            <td className="px-3 py-2 border">{history.student_semester}</td>
                                            <td className="px-3 py-2 border">{history.counselling_reason}</td>
                                            <td className="px-3 py-2 border">{history.counselling_title}</td>
                                        </tr>

                                        {expandedRow === history.id && (
                                            <tr className="bg-teal-50">
                                                <td
                                                    colSpan={10}
                                                    className="px-3 py-3 border hidden md:table-cell lg:table-cell"
                                                >
                                                    {/* Content for large screens */}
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
                                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Student Information:</h4>
                                                                        <p><span className="font-semibold">ID:</span> {history.student_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {history.student_name}</p>
                                                                        <p><span className="font-semibold">Email:</span> {history.student_email}</p>
                                                                        <p><span className="font-semibold">Phone:</span> {history.student_phone}</p>
                                                                        <p><span className="font-semibold">Department:</span> {history.student_department}</p>
                                                                        <p><span className="font-semibold">Semester:</span> {history.student_semester}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Mentor Information:</h4>
                                                                        <p><span className="font-semibold">ID:</span> {history.mentor_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {history.mentor_name}</p>
                                                                        <p><span className="font-semibold">Email:</span> {history.mentor_email}</p>
                                                                        <p><span className="font-semibold">Phone:</span> {history.mentor_phone}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
                                                                        <p><span className="font-semibold">Reason:</span> {history.counselling_reason}</p>
                                                                        <p><span className="font-semibold">Title:</span> {history.counselling_title}</p>
                                                                        <p><span className="font-semibold">Details:</span> {history.counselling_details}</p>
                                                                        <p><span className="font-semibold">Request Date & Time:</span> {formatBangladeshDate(history.request_date)} at {formatBangladeshTime(history.request_date)}</p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    </motion.div>
                                                </td>
                                                <td
                                                    colSpan={4}
                                                    className="px-3 py-3 border table-cell sm:hidden"
                                                >
                                                    {/* Content for small screens */}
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
                                                                        <p><span className="font-semibold">ID:</span> {history.student_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {history.student_name}</p>
                                                                        <p><span className="font-semibold">Email:</span> {history.student_email}</p>
                                                                        <p><span className="font-semibold">Phone:</span> {history.student_phone}</p>
                                                                        <p><span className="font-semibold">Department:</span> {history.student_department}</p>
                                                                        <p><span className="font-semibold">Semester:</span> {history.student_semester}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Mentor Information:</h4>
                                                                        <p><span className="font-semibold">ID:</span> {history.mentor_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {history.mentor_name}</p>
                                                                        <p><span className="font-semibold">Email:</span> {history.mentor_email}</p>
                                                                        <p><span className="font-semibold">Phone:</span> {history.mentor_phone}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
                                                                        <p><span className="font-semibold">Reason:</span> {history.counselling_reason}</p>
                                                                        <p><span className="font-semibold">Title:</span> {history.counselling_title}</p>
                                                                        <p><span className="font-semibold">Details:</span> {history.counselling_details}</p>
                                                                        <p><span className="font-semibold">Request Date & Time:</span> {formatBangladeshDate(history.request_date)} at {formatBangladeshTime(history.request_date)}</p>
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
        </div>
    );
}

export default HistoryToMentor;