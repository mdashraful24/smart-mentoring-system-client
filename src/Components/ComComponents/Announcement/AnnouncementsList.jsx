import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { FaSearch, FaTimes, FaChevronDown, FaFile } from "react-icons/fa";
import { GiCheckMark } from "react-icons/gi";
import React, { useState, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Swal from "sweetalert2";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import SearchBar from "../../../Shared/SearchBar/SearchBar";

const AnnouncementsList = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [searchTerm, setSearchTerm] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [sortConfig, setSortConfig] = useState({
        key: 'recent_date',
        direction: 'desc'
    });
    const navigate = useNavigate();

    const { data: allAnnouncements = [], isLoading, isError, refetch } = useQuery({
        queryKey: ['announcer-announcements', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/announcer-announcements/${user?.email}`);
            return res.data;
        },
        enabled: !!user?.email,
    });

    // table 'th' sorting
    const requestSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const announcements = useMemo(() => {
        let filteredAnnouncements = [...allAnnouncements];

        if (priorityFilter) {
            filteredAnnouncements = filteredAnnouncements.filter(
                announcement => announcement.priority === priorityFilter
            );
        }

        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filteredAnnouncements = filteredAnnouncements.filter(announcement =>
                announcement.announcement_title.toLowerCase().includes(term) ||
                announcement.announcement_text.toLowerCase().includes(term) ||
                announcement.priority.toLowerCase().includes(term)
            );
        }

        if (sortConfig.key) {
            filteredAnnouncements.sort((a, b) => {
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

                if (sortConfig.key === 'recent_date') {
                    const aCreated = new Date(a.created_at);
                    const aUpdated = new Date(a.updated_at);
                    const aRecent = aCreated > aUpdated ? aCreated : aUpdated;

                    const bCreated = new Date(b.created_at);
                    const bUpdated = new Date(b.updated_at);
                    const bRecent = bCreated > bUpdated ? bCreated : bUpdated;

                    return sortConfig.direction === 'asc'
                        ? aRecent - bRecent
                        : bRecent - aRecent;
                }

                if (sortConfig.key === 'created_at' || sortConfig.key === 'updated_at') {
                    const dateA = new Date(a[sortConfig.key]);
                    const dateB = new Date(b[sortConfig.key]);
                    return sortConfig.direction === 'asc'
                        ? dateA - dateB
                        : dateB - dateA;
                }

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
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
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
            Swal.fire({
                title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Deleting<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
                html: 'Please wait while we delete your announcement',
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
                    icon: 'scale-90 md:scale-100',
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
                await axiosSecure.delete(`/announcements/${id}`);
                Swal.close();
                await Swal.fire({
                    title: "Deleted!",
                    text: "Your announcement has been deleted.",
                    icon: "success",
                    iconColor: '#0d9488',
                    showConfirmButton: false,
                    timer: 1500,
                    backdrop: `
                            url("/images/confetti-teal.svg")
                            rgba(16,185,129,0.1)
                            no-repeat
                            center top
                        `,
                    customClass: {
                        popup: 'rounded-xl shadow-xl border border-white/30',
                        icon: 'scale-90 md:scale-100',
                        title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
                        htmlContainer: 'text-base',
                    }
                });

                refetch();
            } catch (error) {
                // Swal.close();
                await Swal.fire({
                    title: 'Error!',
                    text: error?.response?.data?.message || 'Failed to delete announcement',
                    icon: 'error',
                    iconColor: '#d33',
                    confirmButtonColor: '#d33',
                    confirmButtonText: 'OK',
                    backdrop: `
                            url("/images/confetti-teal.svg")
                            rgba(248,113,113,0.1)
                            no-repeat
                            center top
                        `,
                    customClass: {
                        popup: 'rounded-xl shadow-xl border border-white/30',
                        icon: 'scale-90 md:scale-100',
                        title: 'text-xl md:text-2xl font-bold text-[#d33]',
                        htmlContainer: 'text-base',
                        confirmButton: `
                                    bg-red-600 text-white font-medium py-2 px-4 rounded-md
                                    shadow-md hover:shadow-lg transition-all duration-300
                                `,
                    }
                });
            }
        }
    };

    const toggleRowExpansion = (id) => {
        setExpandedRow(expandedRow === id ? null : id);
    };

    const priorityOptions = ["urgent", "high", "normal"];

    const clearFilters = () => {
        setSearchTerm("");
        setPriorityFilter("");
    };

    return (
        <div className='pt-20 pb-8 min-h-screen'>
            <Helmet>
                <title>List of Announcement | Smart Mentoring System</title>
            </Helmet>

            <div className="px-3 lg:px-4">
                <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                            <h3 className="text-xl font-bold">
                                List of Your Announcements
                            </h3>
                        </div>

                        {allAnnouncements.length > 0 && (
                            <div className="flex flex-col md:flex-row justify-end items-center gap-5 w-full lg:w-5/12">
                                <div className="w-full md:w-4/12 lg:max-w-52">
                                    <div className="relative">
                                        <button
                                            onClick={() => setDropdownOpen(!dropdownOpen)}
                                            className={`w-full flex items-center justify-between px-4 py-2 rounded-xl text-left border 
                                            ${dropdownOpen ? 'border-teal-600 ring-1 ring-teal-600'
                                                    : 'border-gray-500'} ${priorityFilter ? 'bg-gray-50'
                                                        : 'bg-gray-50'} transition-all duration-200 
                                                `}
                                        >
                                            {priorityFilter ? (
                                                <span className="capitalize font-medium">{priorityFilter} Priority</span>
                                            ) : (
                                                <span className="text-gray-600">Filter by priority</span>
                                            )}
                                            <FaChevronDown className={`ml-2 text-gray-600 transition-transform ${dropdownOpen ? 'transform rotate-180' : ''}`} />
                                        </button>
                                        {/* Dropdown */}
                                        <AnimatePresence>
                                            {dropdownOpen && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -10 }}
                                                    transition={{ duration: 0.2, ease: "easeOut" }}
                                                    className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] overflow-hidden">
                                                    <div
                                                        className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer flex items-center justify-between ${!priorityFilter ? "bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-800 font-semibold" : "text-gray-800"}`}
                                                        onClick={() => {
                                                            setPriorityFilter("");
                                                            setDropdownOpen(false);
                                                        }}
                                                    >
                                                        <span className="flex items-center">
                                                            <span className="w-2 h-2 rounded-full mr-3 bg-gray-700 animate-pulse"></span>
                                                            All Priorities
                                                        </span>
                                                        {!priorityFilter && (
                                                            <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                            </span>
                                                        )}
                                                    </div>
                                                    {priorityOptions.map((option) => (
                                                        <motion.div
                                                            key={option}
                                                            className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer capitalize flex items-center justify-between ${priorityFilter === option ? "bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-800 font-semibold" : "text-gray-800"}`}
                                                            onClick={() => {
                                                                setPriorityFilter(option);
                                                                setDropdownOpen(false);
                                                            }}
                                                        >
                                                            <div className="flex items-center">
                                                                <span
                                                                    className={`w-2 h-2 rounded-full mr-3 ${option === 'urgent'
                                                                        ? 'bg-red-600 animate-pulse'
                                                                        : option === 'high'
                                                                            ? 'bg-blue-600 animate-pulse'
                                                                            : option === 'normal'
                                                                                ? 'bg-green-600 animate-pulse'
                                                                                : ''
                                                                        }`}
                                                                ></span>
                                                                <span className="capitalize">
                                                                    {option} priority
                                                                </span>
                                                            </div>
                                                            {priorityFilter === option && (
                                                                <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                    <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                </span>
                                                            )}
                                                        </motion.div>
                                                    ))}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>

                                {/* Search Bar */}
                                <SearchBar
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Search by announcements title or priority"
                                    width="w-full md:w-8/12 lg:w-[23rem]"
                                    focusWidth="w-full md:w-10/12 lg:w-[30rem]"
                                />
                                {/* <div className="w-full md:w-8/12 lg:w-6/12">
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FaSearch className="text-gray-600" />
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="Search by announcements title or priority"
                                            className="w-full pl-10 pr-4 py-2 border border-gray-500 rounded-lg placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                        {searchTerm && (
                                            <button
                                                onClick={() => setSearchTerm("")}
                                                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                            >
                                                <FaTimes className="text-gray-500 hover:text-gray-600" />
                                            </button>
                                        )}
                                    </div>
                                </div> */}
                            </div>
                        )}
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center items-center h-96">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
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
                            <svg className="mx-auto h-12 w-12 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                                    className="mt-4 p-2 bg-gradient-to-r from-teal-700 via-teal-800 to-teal-900 hover:bg-gradient-to-br text-sm text-white font-medium rounded-lg"
                                >
                                    Clear All Filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="max-h-[500px] md:max-h-[550px] lg:max-h-[700px] overflow-y-auto relative">
                            <table className="min-w-full divide-y divide-gray-200 whitespace-nowrap">
                                <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-left text-white font-medium uppercase tracking-wider sticky top-0 z-10">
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
                                                <td className={`px-6 py-2 ${expandedRow === announcement.id ? 'border-l-4 border-teal-700' : ''
                                                    }`}>{index + 1}</td>
                                                <td className="px-6 py-2 font-medium max-w-xs truncate">{announcement.announcement_title}</td>
                                                <td className="px-6 py-2">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold capitalize rounded-full 
                                                        ${announcement.priority === 'urgent' ? 'bg-red-100 text-red-700' :
                                                            announcement.priority === 'high' ? 'bg-blue-100 text-blue-700' :
                                                                'bg-green-100 text-green-700'}`}>
                                                        {announcement.priority}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-2">
                                                    {format(new Date(announcement.created_at), "MMMM d, yyyy")}
                                                </td>
                                                <td className="px-6 py-2">
                                                    {format(new Date(announcement.updated_at), "MMMM d, yyyy")}
                                                </td>
                                                <td className="px-6 py-2">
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
                                                <td className="px-6 py-2">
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
                                                                <h4 className="font-bold text-teal-800 mb-2">Announcement Creation Details:</h4>
                                                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                                                    <div className="space-y-1.5">
                                                                        <p><span className="font-semibold">Name:</span> {announcement.announcer_name}</p>
                                                                        <p><span className="font-semibold">Designation:</span> {announcement.announcer_designation}</p>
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
                                                                        <div className="max-w-none lg:-mt-7">
                                                                            <strong className="text-teal-900">Full Content:</strong>
                                                                            <div className="whitespace-pre-line leading-relaxed text-gray-900 mt-1 text-justify">
                                                                                {announcement.announcement_text}
                                                                            </div>
                                                                        </div>

                                                                        {announcement.file_name &&
                                                                            <div>
                                                                                <div className="flex items-center rounded-lg my-3">
                                                                                    <FaFile className="w-4 h-4 text-teal-700 mr-2" />
                                                                                    <span className="text-sm font-medium text-teal-800">{announcement.file_name}</span>
                                                                                </div>
                                                                            </div>
                                                                        }

                                                                        <div>
                                                                            <p><span className="font-semibold">Expiration Date:</span> {format(new Date(announcement?.last_date), 'MMMM d, yyyy')}</p>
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