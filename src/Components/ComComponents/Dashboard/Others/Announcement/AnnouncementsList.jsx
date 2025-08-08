import { Helmet } from "react-helmet-async";
import useAuth from "../../../../../Hooks/useAuth";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import { useQuery } from "@tanstack/react-query";
import { FaSearch, FaTimes, FaChevronDown } from "react-icons/fa";
import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import Swal from "sweetalert2";
import { format } from "date-fns";
import { FiCheck } from "react-icons/fi";
import { useNavigate } from "react-router-dom";

const AnnouncementsList = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [searchTerm, setSearchTerm] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [sortConfig, setSortConfig] = useState({
        key: 'created_at',
        key: 'updated_at',
        direction: 'desc'
    });
    const navigate = useNavigate();

    // Fetch all announcements without any filters
    const { data: allAnnouncements = [], isLoading, isError, refetch } = useQuery({
        queryKey: ['announcer-announcements', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/announcer-announcements/${user?.email}`);
            return res.data;
        },
        enabled: !!user?.email,
    });

    // Handle sorting
    const requestSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    // Apply sorting, filtering, and search
    const announcements = useMemo(() => {
        let filteredAnnouncements = [...allAnnouncements];

        // Apply priority filter
        if (priorityFilter) {
            filteredAnnouncements = filteredAnnouncements.filter(
                announcement => announcement.priority === priorityFilter
            );
        }

        // Apply search term
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filteredAnnouncements = filteredAnnouncements.filter(announcement =>
                announcement.announcement_title.toLowerCase().includes(term) ||
                announcement.announcement_text.toLowerCase().includes(term) ||
                announcement.priority.toLowerCase().includes(term)
            )
        }

        // Apply sorting
        if (sortConfig.key) {
            filteredAnnouncements.sort((a, b) => {
                // Special case for priority sorting
                if (sortConfig.key === 'priority') {
                    const priorityOrder = { 'urgent': 1, 'high': 2, 'normal': 3 };
                    const aPriority = priorityOrder[a.priority] || 4;
                    const bPriority = priorityOrder[b.priority] || 4;

                    if (aPriority < bPriority) {
                        return sortConfig.direction === 'asc' ? -1 : 1;
                    }
                    if (aPriority > bPriority) {
                        return sortConfig.direction === 'asc' ? 1 : -1;
                    }
                    return 0;
                }

                // Special case for date fields
                if (sortConfig.key === 'created_at' || sortConfig.key === 'updated_at') {
                    const dateA = new Date(a[sortConfig.key]);
                    const dateB = new Date(b[sortConfig.key]);
                    return sortConfig.direction === 'asc'
                        ? dateA - dateB
                        : dateB - dateA;
                }

                // Default sorting for other fields
                if (a[sortConfig.key] < b[sortConfig.key]) {
                    return sortConfig.direction === 'asc' ? -1 : 1;
                }
                if (a[sortConfig.key] > b[sortConfig.key]) {
                    return sortConfig.direction === 'asc' ? 1 : -1;
                }
                return 0;
            });
        }

        return filteredAnnouncements;
    }, [allAnnouncements, priorityFilter, searchTerm, sortConfig]);

    const handleDelete = async (id) => {
        // Show confirmation dialog
        const confirmResult = await Swal.fire({
            title: 'Are you sure?',
            text: "You won't be able to revert this!",
            icon: 'question',
            iconColor: '#0d9488',
            showCancelButton: true,
            confirmButtonColor: '#0d9488',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Yes, delete it!',
            backdrop: `
                        url("/images/confetti-teal.svg")
                        rgba(16,185,129,0.1)
                        no-repeat
                        center top
                        `,
            customClass: {
                popup: 'rounded-xl shadow-xl border border-white/30',
                title: 'text-2xl font-bold text-teal-800',
                htmlContainer: 'text-base',
                confirmButton: `
                                bg-gradient-to-r from-teal-600 to-teal-500
                                text-white font-medium py-2 px-4 rounded-md
                                shadow-md hover:shadow-lg transition-all duration-300
                            `,
                cancelButton: `
                                py-2 px-4 rounded-md transition-colors
                            `
            },
        });

        if (confirmResult.isConfirmed) {
            // Show loading modal
            Swal.fire({
                title: 'Deleting...',
                html: 'Please wait while we delete your announcement',
                allowOutsideClick: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });

            try {
                // Make DELETE request
                await axiosSecure.delete(`/announcements/${id}`);

                // Close loading modal
                Swal.close();

                // Show success message
                await Swal.fire(
                    'Deleted!',
                    'Your announcement has been deleted.',
                    'success'
                );

                // Refresh data
                refetch();
            } catch (error) {
                // Close loading modal
                Swal.close();

                // Show error message
                await Swal.fire(
                    'Error!',
                    error.response?.data?.message || 'Failed to delete announcement',
                    'error'
                );
            }
        }
    };

    // Toggle row expansion
    const toggleRowExpansion = (id) => {
        setExpandedRow(expandedRow === id ? null : id);
    };

    // Priority options for filter dropdown
    const priorityOptions = ["urgent", "high", "normal"];

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm("");
        setPriorityFilter("");
    };

    // // Sort indicator component
    // const SortIndicator = ({ sortKey }) => {
    //     if (sortConfig.key !== sortKey) return <FaSort className="text-gray-300" />;
    //     return sortConfig.direction === 'asc' ? <FaSortUp /> : <FaSortDown />;
    // };

    return (
        <div className='pt-20 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>List of Announcement | Smart Mentoring System</title>
            </Helmet>

            <div className="px-3 lg:px-4">
                <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-600 rounded-full"></div>
                            <h3 className="text-xl font-bold">
                                List of Your Announcements
                            </h3>
                        </div>

                        <div className="flex flex-col md:flex-row justify-end items-center gap-5 w-full lg:w-5/12">
                            {/* Priority Filter Dropdown */}
                            <div className="w-full md:w-4/12 lg:w-48">
                                <div className="relative font-medium">
                                    <button
                                        onClick={() => setDropdownOpen(!dropdownOpen)}
                                        className="w-full flex items-center justify-between px-4 py-2 border border-gray-400 rounded-lg bg-white text-gray-700 hover:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                                    >
                                        {priorityFilter ? (
                                            <span className="capitalize">{priorityFilter} Priority</span>
                                        ) : (
                                            <span>Filter by priority</span>
                                        )}
                                        <FaChevronDown className={`ml-2 transition-transform ${dropdownOpen ? 'transform rotate-180' : ''}`} />
                                    </button>
                                    {dropdownOpen && (
                                        <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg py-1">
                                            <div
                                                className={`px-4 py-2 hover:bg-teal-50 cursor-pointer flex items-center justify-between ${!priorityFilter ? "bg-teal-50 text-teal-700" : "text-gray-700"}`}
                                                onClick={() => {
                                                    setPriorityFilter("");
                                                    setDropdownOpen(false);
                                                }}
                                            >
                                                All Priorities
                                                {!priorityFilter && (
                                                    <FiCheck className="h-4 w-4 text-teal-600" />
                                                )}
                                            </div>
                                            {priorityOptions.map((option) => (
                                                <div
                                                    key={option}
                                                    className={`px-4 py-2 hover:bg-teal-50 cursor-pointer capitalize flex items-center justify-between ${priorityFilter === option ? "bg-teal-50 text-teal-700" : "text-gray-700"}`}
                                                    onClick={() => {
                                                        setPriorityFilter(option);
                                                        setDropdownOpen(false);
                                                    }}
                                                >
                                                    {option} Priority
                                                    {priorityFilter === option && (
                                                        <FiCheck className="h-4 w-4 text-teal-600" />
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Search Box */}
                            <div className="w-full md:w-8/12 lg:w-6/12">
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <FaSearch className="text-gray-500" />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search by announcements title or priority"
                                        className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                    {searchTerm && (
                                        <button
                                            onClick={() => setSearchTerm("")}
                                            className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                        >
                                            <FaTimes className="text-gray-400 hover:text-gray-600" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center items-center h-96">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
                        </div>
                    ) : isError ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium text-gray-900">Failed to load announcements</h4>
                            <p className="mt-1">Please try again later</p>
                        </div>
                    ) : announcements.length === 0 ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium text-gray-900">
                                {searchTerm || priorityFilter
                                    ? "No announcements match your criteria"
                                    : "No announcements found"}
                            </h4>
                            <p className="mt-1">
                                {searchTerm || priorityFilter
                                    ? "Try adjusting your search or filter"
                                    : "Create a new announcement to get started"}
                            </p>
                            {(searchTerm || priorityFilter) && (
                                <button
                                    onClick={clearFilters}
                                    className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
                                >
                                    Clear All Filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="max-h-[800px] overflow-y-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-teal-800 text-sm text-left text-white font-medium uppercase tracking-wider">
                                    <tr>
                                        <th className="px-6 py-3">SL</th>
                                        <th className="px-6 py-3">Title</th>
                                        <th className="px-6 py-3">Priority</th>
                                        <th className="px-6 py-3">Created At</th>
                                        <th className="px-6 py-3">Updated At</th>
                                        <th className="px-6 py-3">Edit</th>
                                        <th className="px-6 py-3">Delete</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200 text-sm">
                                    {announcements.map((announcement, index) => (
                                        <React.Fragment key={announcement.id}>
                                            <tr
                                                className={`cursor-pointer transition-colors duration-200 ${expandedRow === announcement.id
                                                    ? 'bg-teal-50'
                                                    : 'bg-white hover:bg-teal-50'
                                                    }`}
                                                onClick={() => toggleRowExpansion(announcement.id)}
                                            >
                                                <td className={`px-6 py-2 whitespace-nowrap ${expandedRow === announcement.id ? 'border-l-4 border-teal-500' : ''
                                                    }`}>{index + 1}</td>
                                                <td className="px-6 py-2 font-medium whitespace-nowrap">{announcement.announcement_title}</td>
                                                <td className="px-6 py-2 whitespace-nowrap">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold capitalize rounded-full 
                                                        ${announcement.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                                                            announcement.priority === 'high' ? 'bg-blue-100 text-blue-800' :
                                                                'bg-green-100 text-green-800'}`}>
                                                        {announcement.priority}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-2 whitespace-nowrap">
                                                    {format(new Date(announcement.created_at), "MMMM d, yyyy")}
                                                </td>
                                                <td className="px-6 py-2 whitespace-nowrap">
                                                    {format(new Date(announcement.updated_at), "MMMM d, yyyy")}
                                                </td>
                                                <td className="px-6 py-2 whitespace-nowrap">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            navigate(`/announcements-list/announcements/${announcement.id}`);
                                                        }}
                                                        className="text-blue-600 hover:text-blue-700 font-semibold bg-blue-100 px-2 py-1 rounded-sm"
                                                        title="Edit"
                                                    >
                                                        Edit
                                                    </button>
                                                </td>
                                                <td className="px-6 py-2 whitespace-nowrap">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleDelete(announcement.id);
                                                        }}
                                                        className="text-red-600 hover:text-red-700 font-semibold bg-red-100 px-2 py-1 rounded-sm"
                                                        title="Delete"
                                                    >
                                                        Delete
                                                    </button>
                                                </td>
                                            </tr>

                                            {expandedRow === announcement.id && (
                                                <tr className="bg-teal-50">
                                                    <td colSpan="7" className="px-3 py-3 border">
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            exit={{ opacity: 0, height: 0 }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                <h4 className="font-bold text-teal-800 mb-2">Announcement Details:</h4>
                                                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                                                    <div className="space-y-1.5">
                                                                        <p><span className="font-semibold">Created By:</span> {announcement.announcer_name}</p>
                                                                        <p><span className="font-semibold">Department:</span> {announcement.announcer_department}</p>
                                                                        <p><span className="font-semibold">Priority:</span>
                                                                            <span className={`ml-2 px-2 inline-flex text-xs leading-5 font-semibold capitalize rounded-full 
                                                                                ${announcement.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                                                                                    announcement.priority === 'high' ? 'bg-blue-100 text-blue-800' :
                                                                                        'bg-green-100 text-green-800'}`}>
                                                                                {announcement.priority}
                                                                            </span>
                                                                        </p>
                                                                        <p><span className="font-semibold">Created:</span> {format(new Date(announcement.created_at), 'MMMM d, yyyy - h:mm a')}</p>
                                                                        <p><span className="font-semibold">Last Updated:</span> {format(new Date(announcement.updated_at), 'MMMM d, yyyy - h:mm a')}</p>
                                                                    </div>
                                                                    <div>
                                                                        <div className="prose prose-sm max-w-none lg:-mt-7">
                                                                            <h4 className="text-teal-900">Full Content:</h4>
                                                                            <div className="whitespace-pre-line leading-relaxed text-gray-900">
                                                                                {announcement.announcement_text}
                                                                            </div>
                                                                        </div>
                                                                    </div>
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
                    )}
                </div>
            </div>
        </div>
    );
};

export default AnnouncementsList;