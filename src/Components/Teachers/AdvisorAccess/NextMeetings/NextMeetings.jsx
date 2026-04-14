import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { FiBook, FiSend, FiCalendar, FiUser, FiChevronDown, FiX, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { FaSearch, FaTimes, FaTimesCircle } from "react-icons/fa";
import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
import useAuth from "../../../../Hooks/useAuth";
import Swal from "sweetalert2";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { Helmet } from "react-helmet-async";
import { X } from "react-feather";
import { GiCheckMark } from "react-icons/gi";
import SearchBar from "../../../../Shared/SearchBar/SearchBar";

// Custom SweetAlert2 configuration
const showAlert = {
    loading: () => {
        return Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Processing<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
            html: 'Please wait while we submit your request.',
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
    },
    success: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: "success",
            iconColor: '#0d9488',
            showConfirmButton: false,
            timer: 2000,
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
    },
    warning: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: 'warning',
            color: '#78350f',
            iconColor: '#d97706',
            confirmButtonText: 'Got it!',
            width: '32rem',
            padding: '2rem',
            customClass: {
                confirmButton: `
                        bg-gradient-to-r from-amber-500 to-amber-600
                        text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
                        transition-all duration-300 focus:outline-none focus:ring-2
                        focus:ring-red-600 focus:ring-opacity-50
                    `,
                popup: 'rounded-2xl shadow-xl border border-white/30',
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#d97706]',
                htmlContainer: 'text-base',
            },
            backdrop: `
                rgba(251,191,36,0.1)
                center top
                no-repeat
            `,
            buttonsStyling: false
        });
    },
    error: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: 'error',
            color: '#9f1d24',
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
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#dc2626]',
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

const NextMeetings = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [selectedMeeting, setSelectedMeeting] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);
    const [studentIdInput, setStudentIdInput] = useState("");
    const [meetingTitles, setMeetingTitles] = useState([]);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [selectedMeetingForModal, setSelectedMeetingForModal] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [isPaginationDropdownOpen, setIsPaginationDropdownOpen] = useState(false);

    const dropdownRef = React.useRef(null);
    const paginationDropdownRef = React.useRef(null);

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        formState: { errors, isSubmitting }
    } = useForm();

    // Prevent background scroll when modal is open
    useEffect(() => {
        if (isModalOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isModalOpen]);

    // Close dropdowns when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
            if (paginationDropdownRef.current && !paginationDropdownRef.current.contains(event.target)) {
                setIsPaginationDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    // Fetch meeting titles based on student ID input
    const { isLoading: isLoadingMeetingTitles } = useQuery({
        queryKey: ['student-meeting-titles', studentIdInput, user?.email],
        queryFn: async () => {
            if (studentIdInput && studentIdInput.length >= 0 && user?.email) {
                const res = await axiosSecure.get(`/student-next-meetings/titles`, {
                    params: {
                        student_id: studentIdInput,
                        mentor_email: user.email
                    }
                });
                setMeetingTitles(res.data || []);
                return res.data;
            }
            setMeetingTitles([]);
            return [];
        },
        enabled: !!user?.email
    });

    // Fetch meeting info when a title is selected
    const { data: meetingInfo, isLoading: isLoadingMeetingInfo } = useQuery({
        queryKey: ['meeting-info', studentIdInput, selectedMeeting?.title, user?.email],
        queryFn: async () => {
            if (studentIdInput && selectedMeeting?.title && user?.email) {
                const res = await axiosSecure.get(`/student-next-meetings/previous`, {
                    params: {
                        student_id: studentIdInput,
                        title: selectedMeeting.title,
                        mentor_email: user.email
                    }
                });
                return res.data?.[0] || null;
            }
            return null;
        },
        enabled: !!selectedMeeting?.title && !!studentIdInput && !!user?.email
    });

    // Update selected meeting when meetingInfo changes
    React.useEffect(() => {
        setSelectedMeeting(meetingInfo);
    }, [meetingInfo]);

    // Fetch next meetings data for the logged-in mentor
    const { data: nextMeetings = [], isLoading: isLoadingNextMeetings, refetch: refetchNextMeetings } = useQuery({
        queryKey: ['student-next-meetings', user?.email],
        queryFn: async () => {
            if (!user?.email) return [];
            const res = await axiosSecure.get(`/student-next-meetings/list/${user.email}`);
            return res.data;
        },
        enabled: !!user?.email
    });

    // Filter next meetings based on search term
    const filteredNextMeetings = nextMeetings.filter(meeting => {
        return searchTerm === "" ||
            meeting.last_meet_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.student_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.student_semester.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.mentor_name.toLowerCase().includes(searchTerm.toLowerCase());
    });

    // Pagination calculations
    const totalItems = filteredNextMeetings.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentMeetings = filteredNextMeetings.slice(startIndex, endIndex);

    // Reset to first page when search term changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, itemsPerPage]);

    const hasInput = studentIdInput || selectedMeeting;

    // Submit form
    const onSubmit = async (data) => {
        if (!selectedMeeting) {
            showAlert.warning("Validation Error", "Please select a meeting");
            return;
        }

        const meetingData = {
            last_meet_title: selectedMeeting.title,
            student_id: selectedMeeting.student_id,
            student_name: selectedMeeting.student_name,
            student_email: selectedMeeting.student_email,
            student_semester: selectedMeeting.semester,
            last_meet_reason: selectedMeeting.reason,
            next_meeting_date: data.next_meeting_date,
            mentor_id: user?.user_id,
            mentor_name: `${user?.first_name} ${user?.last_name}`,
            mentor_email: user?.email
        };

        try {
            showAlert.loading();
            await axiosSecure.post('/student-next-meetings/schedule', meetingData);
            await refetchNextMeetings();
            showAlert.success("Success!", "Next meeting scheduled successfully!");

            reset();
            setSelectedMeeting(null);
            setStudentIdInput("");
            setMeetingTitles([]);
            setIsDropdownOpen(false);
        } catch (error) {
            console.error("Error submitting meeting:", error);
            showAlert.error("Error", error.response?.data?.error || "Failed to schedule next meeting");
        }
    };

    const toggleRowExpansion = (id) => {
        setExpandedRow(expandedRow === id ? null : id);
    };

    const handleRowClick = (meeting) => {
        // For large screens: use row expansion
        // For medium/small screens: use modal
        if (window.innerWidth >= 1024) {
            toggleRowExpansion(meeting.id);
        } else {
            setSelectedMeetingForModal(meeting);
            setIsModalOpen(true);
        }
    };

    const handleCancel = () => {
        reset();
        setSelectedMeeting(null);
        setStudentIdInput("");
        setMeetingTitles([]);
        setIsDropdownOpen(false);

        toast.success("Next Meeting Details Canceled", {
            icon: <FaTimesCircle className="text-red-600 text-lg" />
        });
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedMeetingForModal(null);
    };

    // Pagination functions
    const goToPage = (page) => {
        setCurrentPage(page);
    };

    const nextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(currentPage + 1);
        }
    };

    const prevPage = () => {
        if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
        }
    };

    const handleItemsPerPageChange = (value) => {
        setItemsPerPage(value);
        setCurrentPage(1);
        setIsPaginationDropdownOpen(false);
    };

    // Items per page options
    const itemsPerPageOptions = [10, 20, 30, 40, 50];

    return (
        <div className='grid grid-cols-1 lg:grid-cols-4 gap-5'>
            <Helmet>
                <title>Student Next Meeting | Advisor Access | Smart Mentoring System</title>
            </Helmet>

            {/* Form Section */}
            <div className="container mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-gray/30"
                >
                    {/* Form Title */}
                    <h3 className="text-lg md:text-xl font-bold text-teal-800 mb-5 flex items-center">
                        <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
                            <FiBook className="text-teal-600" />
                        </span>
                        Next Meeting Details
                    </h3>

                    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6">
                        {/* Student ID Input */}
                        <div>
                            <label className="block font-medium mb-2">
                                Student ID <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                    <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                </div>
                                <input
                                    type="text"
                                    value={studentIdInput}
                                    onChange={(e) => {
                                        setStudentIdInput(e.target.value);
                                        setSelectedMeeting(null);
                                        setMeetingTitles([]);
                                        setIsDropdownOpen(false);
                                    }}
                                    className="block w-full pl-14 pr-3 py-3 rounded-lg text-sm md:text-base placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-100 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-transparent"
                                    placeholder="Enter student ID"
                                />
                            </div>
                            {isLoadingMeetingTitles && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    transition={{ duration: 0.3 }}
                                    className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-100 shadow-md"
                                >
                                    <div className="flex justify-center items-center text-teal-700">
                                        <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        <span>Searching for student meetings...</span>
                                    </div>
                                </motion.div>
                            )}
                        </div>

                        {/* Meeting Title Select */}
                        {studentIdInput && (
                            <>
                                {!isLoadingMeetingTitles && (meetingTitles.length > 0 || (meetingTitles.length === 0 && studentIdInput)) && (
                                    <div className="relative" ref={dropdownRef}>
                                        <label className="block font-medium mb-2">
                                            Select Meeting <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                                {/* <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" /> */}
                                                {meetingTitles.length === 0 && studentIdInput ? (
                                                    <X className="h-9 w-9 text-red-600 mr-5 bg-red-100 p-2 rounded-lg backdrop-blur-sm" />
                                                ) : (
                                                    <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                                )}
                                            </div>

                                            {/* Custom select button */}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (studentIdInput && meetingTitles.length > 0) {
                                                        setIsDropdownOpen(!isDropdownOpen);
                                                    }
                                                }}
                                                className={`block w-full pl-14 pr-3 py-3 text-left rounded-lg text-sm md:text-base shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] ${selectedMeeting
                                                    ? "bg-white text-gray-900"
                                                    : meetingTitles.length === 0 && studentIdInput
                                                        ? "bg-red-50 text-red-600"
                                                        : "bg-gray-100 text-gray-500 transition-all duration-100 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-transparent"
                                                    } ${!studentIdInput || meetingTitles.length === 0
                                                        ? "cursor-not-allowed"
                                                        : "cursor-pointer"
                                                    }`}
                                            >
                                                {selectedMeeting
                                                    ? selectedMeeting.title
                                                    : meetingTitles.length === 0 && studentIdInput
                                                        ? "No meetings found for this student ID"
                                                        : "Select a meeting"}
                                                {meetingTitles.length > 0 && (
                                                    <FiChevronDown
                                                        className={`absolute right-3 top-1/2 transform -translate-y-1/2 w-6 h-6 text-gray-500 transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""
                                                            }`}
                                                    />
                                                )}
                                            </button>

                                            {/* Animated dropdown */}
                                            <AnimatePresence>
                                                {isDropdownOpen && meetingTitles.length > 0 && (
                                                    <motion.div
                                                        initial={{ opacity: 0, x: -10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        exit={{ opacity: 0, x: -10 }}
                                                        transition={{ duration: 0.2 }}
                                                        className="absolute bottom-full z-10 mt-1 w-full bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden"
                                                    >
                                                        <div className="max-h-60 overflow-y-auto">
                                                            {isLoadingMeetingTitles ? (
                                                                <div className="px-4 py-2 text-center text-gray-500 italic">
                                                                    Loading meetings...
                                                                </div>
                                                            ) : (
                                                                meetingTitles.map((meeting, index) => (
                                                                    <button
                                                                        key={index}
                                                                        type="button"
                                                                        className={`w-full text-left px-4 py-2 hover:bg-teal-50 transition-colors border-b ${selectedMeeting?.title === meeting.title
                                                                            ? "bg-gradient-to-r from-teal-100/80 to-teal-200/80 text-teal-800 font-medium"
                                                                            : "text-gray-700"
                                                                            }`}
                                                                        onClick={() => {
                                                                            setSelectedMeeting({
                                                                                title: meeting.title,
                                                                                student_id: studentIdInput
                                                                            });
                                                                            setIsDropdownOpen(false);
                                                                        }}
                                                                    >
                                                                        <div className="flex justify-between items-center">
                                                                            <div className="flex flex-col">
                                                                                <span className="font-medium">{meeting.title}</span>
                                                                                <span className="text-xs">
                                                                                    {format(new Date(meeting.created_at), 'MMM d, yyyy')}
                                                                                </span>
                                                                            </div>
                                                                            {selectedMeeting?.title === meeting.title && (
                                                                                <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                                    <GiCheckMark className="h-4 w-4 text-teal-700" />
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </button>
                                                                ))
                                                            )}
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                        {errors.last_meet_title && (
                                            <p className="mt-1 text-sm text-red-600">{errors.last_meet_title.message}</p>
                                        )}
                                    </div>
                                )}
                            </>
                        )}

                        {/* Meeting Info Display */}
                        {isLoadingMeetingInfo ? (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                transition={{ duration: 0.3 }}
                                className="bg-teal-50 p-4 rounded-xl border border-teal-100 shadow-md"
                            >
                                <div className="flex justify-center items-center text-teal-700">
                                    <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    <span>Loading meeting details...</span>
                                </div>
                            </motion.div>
                        ) : selectedMeeting ? (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                transition={{ duration: 0.3 }}
                                className="bg-teal-50 p-4 rounded-xl border border-teal-500 shadow-md"
                            >
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm font-medium italic">
                                    <div>
                                        <p className="text-sm pb-0.5">Student ID</p>
                                        <p className="text-teal-800 truncate">{selectedMeeting.student_id}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm pb-0.5">Student Name</p>
                                        <p className="text-teal-800 whitespace-normal">{selectedMeeting.student_name}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm pb-0.5">Semester</p>
                                        <p className="text-teal-800">{selectedMeeting.semester || "-"}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm pb-0.5">Meeting Reason</p>
                                        <p className="text-teal-800">{selectedMeeting.reason || "-"}</p>
                                    </div>
                                </div>
                            </motion.div>
                        ) : null}

                        {/* Next Meeting Date */}
                        {selectedMeeting && (
                            <div>
                                <label className="block font-medium mb-2 ml-1">
                                    Next Meeting Date <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                        <FiCalendar className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                    </div>
                                    <input
                                        {...register("next_meeting_date", { required: "Meeting date is required" })}
                                        type="date"
                                        className="block w-full pl-14 pr-3 py-3 rounded-lg text-sm md:text-base shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-100 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-transparent"
                                    />
                                </div>
                                {errors.next_meeting_date && (
                                    <p className="mt-1 text-sm text-red-600">{errors.next_meeting_date.message}</p>
                                )}
                            </div>
                        )}

                        {/* Form Buttons */}
                        <div className="flex justify-between gap-3 mt-3">
                            {hasInput &&
                                <motion.button
                                    type="button"
                                    onClick={handleCancel}
                                    whileTap={{ scale: 0.98 }}
                                    className="px-4 py-2 bg-gray-200 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center"
                                >
                                    Cancel
                                </motion.button>
                            }

                            <motion.button
                                type="submit"
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                                disabled={!selectedMeeting || isSubmitting}
                            >
                                {isSubmitting ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <FiSend className="mr-2" />
                                        Schedule Meeting
                                    </>
                                )}
                            </motion.button>
                        </div>
                    </form>
                </motion.div>
            </div>

            {/* Table Section */}
            <div className="lg:col-span-3 bg-white rounded-xl shadow-lg border border-gray-200 p-4 self-start static top-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                    <div className="flex items-center gap-3">
                        <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                        <h3 className="text-lg md:text-xl text-teal-800 font-bold">
                            Next Meetings List
                        </h3>
                    </div>

                    {/* Search Box */}
                    <SearchBar
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search by ID or meetings title"
                        width="w-full md:w-64"
                        focusWidth="w-full md:w-[18rem]"
                    />

                    {/* <div className="w-full md:w-5/12 lg:w-3/12">
                        <div className="relative w-full">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FaSearch className="text-gray-600" />
                            </div>
                            <input
                                type="text"
                                placeholder="Search by ID or meetings Title"
                                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-500 rounded-lg placeholder:text-black focus:outline-none focus:ring-1 focus:ring-teal-700 focus:border-teal-700"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm("")}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                >
                                    <FaTimes className="text-gray-600" />
                                </button>
                            )}
                        </div>
                    </div> */}
                </div>

                {isLoadingNextMeetings ? (
                    <div className="flex justify-center items-center py-40">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                    </div>
                ) : filteredNextMeetings.length === 0 ? (
                    <div className="text-center py-5">
                        <svg className="mx-auto h-12 w-12 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <h4 className="mt-2 text-lg font-medium">
                            {searchTerm
                                ? "No meetings match your search"
                                : "No next meetings scheduled"}
                        </h4>
                        <p className="mt-1">
                            {searchTerm
                                ? "Try adjusting your search"
                                : "Schedule a new meeting to get started"}
                        </p>
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm("")}
                                className="mt-4 px-4 py-2 bg-gradient-to-b from-teal-800 to-gray-900 hover:bg-gradient-to-bl text-white rounded-lg"
                            >
                                Clear Search
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <div className="max-h-[70vh] overflow-y-auto">
                                <table className="min-w-full text-sm border">
                                    <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase whitespace-nowrap tracking-wider sticky top-0 z-10">
                                        <tr>
                                            <th className="px-6 py-3">SL</th>
                                            <th className="px-6 py-3">Student ID</th>
                                            <th className="px-6 py-3">Semester</th>
                                            <th className="px-6 py-3">Mentor</th>
                                            <th className="px-6 py-3">Last Meeting</th>
                                            <th className="px-6 py-3">Next Meeting</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {currentMeetings.map((meeting, index) => (
                                            <React.Fragment key={meeting.id}>
                                                <tr
                                                    className={`cursor-pointer transition-colors duration-200 whitespace-nowrap ${expandedRow === meeting.id
                                                        ? 'bg-teal-50'
                                                        : 'bg-white hover:bg-teal-50'
                                                        }`}
                                                    onClick={() => handleRowClick(meeting)}
                                                >
                                                    <td className={`px-6 py-2.5 ${expandedRow === meeting.id ? 'border-l-4 border-teal-700' : ''
                                                        }`}>{startIndex + index + 1}</td>
                                                    <td className="px-6 py-2.5 text-teal-800 font-semibold">{meeting.student_id}</td>
                                                    <td className="px-6 py-2.5">{meeting.student_semester}</td>
                                                    <td className="px-6 py-2.5">
                                                        <span className="w-40 line-clamp-1">{meeting.mentor_name}</span>
                                                    </td>
                                                    <td className="px-6 py-2.5">
                                                        <span className="w-40 line-clamp-1">{meeting.last_meet_title}</span>
                                                    </td>
                                                    <td className="px-6 py-2.5">
                                                        {format(new Date(meeting.next_meeting_date), 'MMMM d, yyyy')}
                                                    </td>
                                                </tr>

                                                {/* Row expansion for large screens only */}
                                                {expandedRow === meeting.id && (
                                                    <tr className="bg-teal-50 hidden lg:table-row">
                                                        <td colSpan="6" className="px-3 py-3 border">
                                                            <motion.div
                                                                initial={{ opacity: 0, height: 0 }}
                                                                animate={{ opacity: 1, height: 'auto' }}
                                                                exit={{ opacity: 0, height: 0 }}
                                                                transition={{ duration: 0.2 }}
                                                                className="overflow-hidden"
                                                            >
                                                                <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
                                                                            <p><span className="font-semibold">Student ID:</span> {meeting.student_id}</p>
                                                                            <p><span className="font-semibold">Student Name:</span> {meeting.student_name}</p>
                                                                            <p><span className="font-semibold">Student Email:</span> {meeting.student_email}</p>
                                                                            <p><span className="font-semibold">Semester:</span> {meeting.student_semester}</p>
                                                                        </div>
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
                                                                            <p><span className="font-semibold">Last Meeting Title:</span> {meeting.last_meet_title}</p>
                                                                            <p><span className="font-semibold">Meeting Reason:</span> {meeting.last_meet_reason || 'N/A'}</p>
                                                                            <p><span className="font-semibold">Next Meeting Date:</span> {format(new Date(meeting.next_meeting_date), 'MMMM d, yyyy')}</p>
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
                        </div>

                        {/* Pagination Controls */}
                        <div className="flex flex-col sm:flex-row items-center justify-between bg-white p-2 border rounded-lg shadow mt-4 gap-3">
                            {/* Page info */}
                            <div className="text-sm hidden md:block">
                                Showing <strong>{startIndex + 1}</strong> to <strong>{Math.min(endIndex, totalItems)}</strong> of <strong>{totalItems}</strong>
                            </div>

                            {/* Pagination buttons */}
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={prevPage}
                                    disabled={currentPage === 1}
                                    className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                                >
                                    <FiChevronLeft size={16} />
                                </button>

                                {/* Page numbers */}
                                <div className="flex gap-1">
                                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                        let pageNum;
                                        if (totalPages <= 5) {
                                            pageNum = i + 1;
                                        } else if (currentPage <= 3) {
                                            pageNum = i + 1;
                                        } else if (currentPage >= totalPages - 2) {
                                            pageNum = totalPages - 4 + i;
                                        } else {
                                            pageNum = currentPage - 2 + i;
                                        }

                                        return (
                                            <button
                                                key={pageNum}
                                                onClick={() => goToPage(pageNum)}
                                                className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${currentPage === pageNum
                                                    ? 'bg-gradient-to-b from-teal-900 to-gray-950 text-white'
                                                    : 'border border-gray-300 text-gray-600 hover:bg-gray-50'
                                                    }`}
                                            >
                                                {pageNum}
                                            </button>
                                        );
                                    })}
                                </div>

                                <button
                                    onClick={nextPage}
                                    disabled={currentPage === totalPages}
                                    className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                                >
                                    <FiChevronRight size={16} />
                                </button>
                            </div>

                            {/* Items per page dropdown */}
                            <div className="flex items-center gap-2">
                                <div className="relative" ref={paginationDropdownRef}>
                                    <button
                                        type="button"
                                        onClick={() => setIsPaginationDropdownOpen(!isPaginationDropdownOpen)}
                                        className="flex items-center gap-2 px-2 py-1.5 text-sm font-semibold border border-gray-400 rounded-lg shadow-md bg-white hover:bg-gray-50 transition-colors"
                                    >
                                        {itemsPerPage} <span className="hidden lg:block">rows</span>
                                        <FiChevronDown className={`w-4 h-4 transition-transform ${isPaginationDropdownOpen ? 'rotate-180' : ''}`} />
                                    </button>

                                    <AnimatePresence>
                                        {isPaginationDropdownOpen && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -10 }}
                                                className="absolute bottom-full mb-1 left-0 bg-white border border-gray-300 rounded-lg overflow-hidden customized-shadow z-20 min-w-xs"
                                            >
                                                {itemsPerPageOptions.map(option => (
                                                    <button
                                                        key={option}
                                                        type="button"
                                                        onClick={() => handleItemsPerPageChange(option)}
                                                        className={`w-full p-2 text-sm text-center hover:bg-teal-50 transition-colors ${itemsPerPage === option ? 'bg-teal-100 text-teal-800 font-semibold' : 'font-medium'
                                                            }`}
                                                    >
                                                        {option} <span className="hidden lg:block">rows</span>
                                                    </button>
                                                ))}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* Meeting Detail Modal for medium and small screens */}
            <AnimatePresence>
                {isModalOpen && selectedMeetingForModal && (
                    <>
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 pt-20 lg:hidden"
                            onClick={closeModal}
                        >
                            {/* Modal */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                                className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[80vh] border overflow-hidden"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {/* Header */}
                                <div className="bg-gradient-to-br from-teal-900 to-gray-950 text-white px-4 py-2 flex justify-between items-center">
                                    <h3 className="text-lg font-bold">Meeting Details</h3>
                                    <button
                                        onClick={closeModal}
                                        className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                                    >
                                        <FiX className="w-5 h-5" />
                                    </button>
                                </div>

                                {/* Content */}
                                <div className="p-4 overflow-y-auto max-h-[calc(80vh-80px)]">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {/* Student Details */}
                                        <div>
                                            <h4 className="font-bold text-teal-800 mb-2 text-lg">
                                                Student Details
                                            </h4>
                                            <div className="space-y-2 text-sm">
                                                <div className="flex gap-2">
                                                    <span>ID:</span>
                                                    <span className="font-semibold">{selectedMeetingForModal.student_id}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span>Name:</span>
                                                    <span className="font-semibold">{selectedMeetingForModal.student_name}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span>Email:</span>
                                                    <span className="font-semibold">{selectedMeetingForModal.student_email}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span>Semester:</span>
                                                    <span className="font-semibold">{selectedMeetingForModal.student_semester}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Meeting Details */}
                                        <div>
                                            <h4 className="font-bold text-teal-800 mb-2 text-lg">
                                                Meeting Details
                                            </h4>
                                            <div className="space-y-2 text-sm">
                                                <div className="flex gap-2">
                                                    <span>Last Meeting Title:</span>
                                                    <p className="font-semibold">{selectedMeetingForModal.last_meet_title}</p>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span>Meeting Reason:</span>
                                                    <p className="font-semibold">{selectedMeetingForModal.last_meet_reason || 'N/A'}</p>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span>Next Meeting Date:</span>
                                                    <span className="font-semibold">
                                                        {format(new Date(selectedMeetingForModal.next_meeting_date), 'MMMM d, yyyy')}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default NextMeetings;














// import React, { useState } from "react";
// import { useForm } from "react-hook-form";
// import { useQuery } from "@tanstack/react-query";
// import { motion } from "framer-motion";
// import { FiBook, FiSend, FiCalendar } from "react-icons/fi";
// import { FaSearch, FaTimes, FaTimesCircle } from "react-icons/fa";
// import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
// import useAuth from "../../../../Hooks/useAuth";
// import Swal from "sweetalert2";
// import { format } from "date-fns";
// import toast from "react-hot-toast";
// import { Helmet } from "react-helmet-async";

// // Custom SweetAlert2 configuration
// const showAlert = {
//     loading: () => {
//         return Swal.fire({
//             title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Processing<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
//             html: 'Please wait while we submit your request.',
//             icon: 'info',
//             iconColor: '#0d9488',
//             allowOutsideClick: false,
//             showConfirmButton: false,
//             backdrop: `
//                 url("/images/confetti-teal.svg")
//                 rgba(16,185,129,0.1)
//                 no-repeat
//                 center top
//             `,
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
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
//     },
//     success: (title, text) => {
//         Swal.fire({
//             title: title,
//             text: text,
//             icon: "success",
//             iconColor: '#0d9488',
//             showConfirmButton: false,
//             timer: 2000,
//             backdrop: `
//                     url("/images/confetti-teal.svg")
//                     rgba(16,185,129,0.1)
//                     no-repeat
//                     center top
//                 `,
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
//                 htmlContainer: 'text-base',
//             }
//         });
//     },
//     warning: (title, text) => {
//         Swal.fire({
//             title: title,
//             text: text,
//             icon: 'warning',
//             color: '#78350f',
//             iconColor: '#d97706',
//             confirmButtonText: 'Got it!',
//             width: '32rem',
//             padding: '2rem',
//             customClass: {
//                 confirmButton: `
//                         bg-gradient-to-r from-amber-500 to-amber-600
//                         text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
//                         transition-all duration-300 focus:outline-none focus:ring-2
//                         focus:ring-red-600 focus:ring-opacity-50
//                     `,
//                 popup: 'rounded-2xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#d97706]',
//                 htmlContainer: 'text-base',
//             },
//             backdrop: `
//                 rgba(251,191,36,0.1)
//                 center top
//                 no-repeat
//             `,
//             buttonsStyling: false
//         });
//     },
//     error: (title, text) => {
//         Swal.fire({
//             title: title,
//             text: text,
//             icon: 'error',
//             color: '#9f1d24',
//             iconColor: '#dc2626',
//             confirmButtonText: 'Try again',
//             width: '32rem',
//             padding: '2rem',
//             customClass: {
//                 confirmButton: `
//                         bg-gradient-to-r from-red-500 to-red-600 text-sm md:text-base
//                         text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
//                         transition-all duration-300 focus:outline-none focus:ring-2
//                         focus:ring-red-600 focus:ring-opacity-50
//                     `,
//                 popup: 'rounded-2xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#dc2626]',
//                 htmlContainer: 'text-base',
//             },
//             backdrop: `
//                 rgba(226, 55, 68, 0.1)
//                 center top
//                 no-repeat
//             `,
//             buttonsStyling: false
//         });
//     }
// };

// const NextMeetings = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const [selectedMeeting, setSelectedMeeting] = useState(null);
//     const [searchTerm, setSearchTerm] = useState("");
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [meetingTitleInput, setMeetingTitleInput] = useState("");

//     const {
//         register,
//         handleSubmit,
//         reset,
//         setValue,
//         formState: { errors, isSubmitting }
//     } = useForm();

//     // Fetch meeting info based on title input using React Query
//     const { data: meetingInfo, isLoading: isLoadingMeetingInfo } = useQuery({
//         queryKey: ['meeting-info', meetingTitleInput, user?.email],
//         queryFn: async () => {
//             if (meetingTitleInput && meetingTitleInput.length >= 3 && user?.email) {
//                 const res = await axiosSecure.get(`/student-next-meetings/previous/${meetingTitleInput}`, {
//                     params: {
//                         mentor_email: user.email
//                     }
//                 });
//                 return res.data?.[0] || null;
//             }
//             return null;
//         },
//         enabled: !!user?.email
//     });

//     // Update selected meeting when meetingInfo changes
//     React.useEffect(() => {
//         setSelectedMeeting(meetingInfo);
//     }, [meetingInfo]);

//     // Fetch next meetings data for the logged-in mentor
//     const { data: nextMeetings = [], isLoading: isLoadingNextMeetings, refetch: refetchNextMeetings } = useQuery({
//         queryKey: ['student-next-meetings', user?.email],
//         queryFn: async () => {
//             if (!user?.email) return [];
//             const res = await axiosSecure.get(`/student-next-meetings/list/${user.email}`);
//             return res.data;
//         },
//         enabled: !!user?.email
//     });

//     // Filter next meetings based on search term
//     const filteredNextMeetings = nextMeetings.filter(meeting => {
//         return searchTerm === "" ||
//             meeting.last_meet_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.student_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.student_semester.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.mentor_name.toLowerCase().includes(searchTerm.toLowerCase());
//     });

//     const hasInput = selectedMeeting || meetingTitleInput;

//     // Submit form
//     const onSubmit = async (data) => {
//         if (!selectedMeeting) {
//             showAlert.warning("Validation Error", "Please enter a valid meeting title");
//             return;
//         }

//         const meetingData = {
//             last_meet_title: selectedMeeting.title,
//             student_id: selectedMeeting.student_id,
//             student_name: selectedMeeting.student_name,
//             student_email: selectedMeeting.student_email,
//             student_semester: selectedMeeting.semester,
//             last_meet_reason: selectedMeeting.reason,
//             next_meeting_date: data.next_meeting_date,
//             mentor_id: user?.user_id,
//             mentor_name: `${user?.first_name} ${user?.last_name}`,
//             mentor_email: user?.email
//         };

//         try {
//             showAlert.loading();
//             await axiosSecure.post('/student-next-meetings/schedule', meetingData);
//             await refetchNextMeetings();
//             showAlert.success("Success!", "Next meeting scheduled successfully!");

//             reset();
//             setSelectedMeeting(null);
//             setMeetingTitleInput("");
//         } catch (error) {
//             console.error("Error submitting meeting:", error);
//             showAlert.error("Error", error.response?.data?.error || "Failed to schedule next meeting");
//         }
//     };

//     const toggleRowExpansion = (id) => {
//         setExpandedRow(expandedRow === id ? null : id);
//     };

//     const handleCancel = () => {
//         reset();
//         setSelectedMeeting(null);
//         setMeetingTitleInput("");

//         toast.success("Next Meeting Details Canceled", {
//             icon: <FaTimesCircle className="text-red-600 text-lg" />
//         });
//     };

//     return (
//         <div className='grid grid-cols-1 lg:grid-cols-4 gap-5'>
//             <Helmet>
//                 <title>Student Next Meeting | Smart Mentoring System</title>
//             </Helmet>

//             {/* Form Section */}
//             <div className="container mx-auto">
//                 <motion.div
//                     initial={{ opacity: 0, y: 20 }}
//                     animate={{ opacity: 1, y: 0 }}
//                     transition={{ duration: 0.5 }}
//                     className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-gray/30"
//                 >
//                     {/* Form Title */}
//                     <h3 className="text-lg md:text-xl font-bold text-teal-800 mb-5 flex items-center">
//                         <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
//                             <FiBook className="text-teal-600" />
//                         </span>
//                         Next Meeting Details
//                     </h3>

//                     <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6">
//                         {/* Meeting Title */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Last Meeting Title <span className="text-red-500">*</span>
//                             </label>
//                             <div className="relative">
//                                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                     <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                 </div>
//                                 <input
//                                     type="text"
//                                     value={meetingTitleInput}
//                                     onChange={(e) => {
//                                         setMeetingTitleInput(e.target.value);
//                                         setValue("last_meet_title", e.target.value);
//                                     }}
//                                     className="block w-full pl-[60px] pr-3 py-3 rounded-lg text-sm md:text-base placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                     placeholder="Enter meeting title"
//                                 />
//                             </div>
//                             {isLoadingMeetingInfo ? (
//                                 <motion.div
//                                     initial={{ opacity: 0, height: 0 }}
//                                     animate={{ opacity: 1, height: "auto" }}
//                                     transition={{ duration: 0.3 }}
//                                     className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-100 shadow-md"
//                                 >
//                                     <div className="flex justify-center items-center text-teal-700">
//                                         <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                             <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                             <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                         </svg>
//                                         <span>Searching for meeting...</span>
//                                     </div>
//                                 </motion.div>
//                             ) : meetingInfo ? (
//                                 <motion.div
//                                     initial={{ opacity: 0, height: 0 }}
//                                     animate={{ opacity: 1, height: "auto" }}
//                                     transition={{ duration: 0.3 }}
//                                     className="mt-4 md:-mb-1 bg-teal-50 p-4 rounded-xl border border-teal-400 shadow-md"
//                                 >
//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm font-medium italic">
//                                         <div>
//                                             <p className="text-sm pb-0.5">Student ID</p>
//                                             <p className="text-teal-800 truncate">{meetingInfo.student_id}</p>
//                                         </div>
//                                         <div>
//                                             <p className="text-sm pb-0.5">Student Name</p>
//                                             <p className="text-teal-800 whitespace-normal">{meetingInfo.student_name}</p>
//                                         </div>
//                                         <div>
//                                             <p className="text-sm pb-0.5">Semester</p>
//                                             <p className="text-teal-800">{meetingInfo.semester || "-"}</p>
//                                         </div>
//                                         <div>
//                                             <p className="text-sm pb-0.5">Meeting Reason</p>
//                                             <p className="text-teal-800">{meetingInfo.reason || "-"}</p>
//                                         </div>
//                                     </div>
//                                 </motion.div>
//                             ) : meetingTitleInput && meetingTitleInput.length >= 3 ? (
//                                 <motion.div
//                                     initial={{ opacity: 0, height: 0 }}
//                                     animate={{ opacity: 1, height: "auto" }}
//                                     transition={{ duration: 0.3 }}
//                                     className="mt-4 bg-red-50 p-4 rounded-xl border border-red-100 shadow-md"
//                                 >
//                                     <div className="text-red-700 text-center">No meeting found with this title</div>
//                                 </motion.div>
//                             ) : null}
//                         </div>

//                         {/* Next Meeting Date */}
//                         <div>
//                             <label className="block font-medium mb-2 ml-1">
//                                 Next Meeting Date <span className="text-red-500">*</span>
//                             </label>
//                             <div className="relative">
//                                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                     <FiCalendar className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                 </div>
//                                 <input
//                                     {...register("next_meeting_date", { required: "Meeting date is required" })}
//                                     type="date"
//                                     className="block w-full pl-[60px] pr-3 py-3 rounded-lg text-sm md:text-base shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                 />
//                             </div>
//                             {errors.next_meeting_date && (
//                                 <p className="mt-1 text-sm text-red-600">{errors.next_meeting_date.message}</p>
//                             )}
//                         </div>

//                         {/* Form Buttons */}
//                         <div className="flex justify-between gap-3 mt-6">
//                             {hasInput &&
//                                 <motion.button
//                                     type="button"
//                                     onClick={handleCancel}
//                                     whileTap={{ scale: 0.98 }}
//                                     className="px-4 py-2 bg-gray-200 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center"
//                                 >
//                                     Cancel
//                                 </motion.button>
//                             }

//                             <motion.button
//                                 type="submit"
//                                 whileTap={{ scale: 0.98 }}
//                                 className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
//                                 disabled={!selectedMeeting || isSubmitting}
//                             >
//                                 {isSubmitting ? (
//                                     <>
//                                         <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                             <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                             <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                         </svg>
//                                         Processing...
//                                     </>
//                                 ) : (
//                                     <>
//                                         <FiSend className="mr-2" />
//                                         Schedule Meeting
//                                     </>
//                                 )}
//                             </motion.button>
//                         </div>
//                     </form>
//                 </motion.div>
//             </div>

//             {/* Table Section */}
//             <div className="lg:col-span-3 bg-white rounded-xl shadow-lg border border-gray-200 p-4 self-start static top-20">
//                 <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                     <div className="flex items-center gap-3">
//                         <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
//                         <h3 className="text-lg md:text-xl text-teal-800 font-bold">
//                             Next Meetings List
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
//                                 placeholder="Search by ID or meetings Title"
//                                 className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
//                                 value={searchTerm}
//                                 onChange={(e) => setSearchTerm(e.target.value)}
//                             />
//                             {searchTerm && (
//                                 <button
//                                     onClick={() => setSearchTerm("")}
//                                     className="absolute inset-y-0 right-0 pr-3 flex items-center"
//                                 >
//                                     <FaTimes className="text-gray-400 hover:text-gray-600" />
//                                 </button>
//                             )}
//                         </div>
//                     </div>
//                 </div>

//                 {isLoadingNextMeetings ? (
//                     <div className="flex justify-center items-center py-40">
//                         <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
//                     </div>
//                 ) : filteredNextMeetings.length === 0 ? (
//                     <div className="text-center py-12">
//                         <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
//                         </svg>
//                         <h4 className="mt-2 text-lg font-medium text-gray-900">
//                             {searchTerm
//                                 ? "No meetings match your search"
//                                 : "No next meetings scheduled"}
//                         </h4>
//                         <p className="mt-1">
//                             {searchTerm
//                                 ? "Try adjusting your search"
//                                 : "Schedule a new meeting to get started"}
//                         </p>
//                         {searchTerm && (
//                             <button
//                                 onClick={() => setSearchTerm("")}
//                                 className="mt-4 px-4 py-2 bg-teal-800 text-white rounded-lg hover:bg-teal-700"
//                             >
//                                 Clear Search
//                             </button>
//                         )}
//                     </div>
//                 ) : (
//                     <div className="overflow-x-auto">
//                         <div className="max-h-[500px] overflow-y-auto">
//                             <table className="min-w-full text-sm border border-gray-200">
//                                 <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
//                                     <tr>
//                                         <th className="px-6 py-3">SL</th>
//                                         <th className="px-6 py-3">Student ID</th>
//                                         <th className="px-6 py-3">Semester</th>
//                                         <th className="px-6 py-3">Mentor</th>
//                                         <th className="px-6 py-3">Last Meeting</th>
//                                         <th className="px-6 py-3">Next Meeting</th>
//                                     </tr>
//                                 </thead>
//                                 <tbody className="divide-y divide-gray-200">
//                                     {filteredNextMeetings.map((meeting, index) => (
//                                         <React.Fragment key={meeting.id}>
//                                             <tr
//                                                 className={`cursor-pointer transition-colors duration-200 ${expandedRow === meeting.id
//                                                     ? 'bg-teal-50'
//                                                     : 'bg-white hover:bg-teal-50'
//                                                     }`}
//                                                 onClick={() => toggleRowExpansion(meeting.id)}
//                                             >
//                                                 <td className={`px-6 py-2.5 whitespace-nowrap ${expandedRow === meeting.id ? 'border-l-4 border-teal-700' : ''
//                                                     }`}>{index + 1}</td>
//                                                 <td className="px-6 py-2.5 text-teal-800 font-semibold whitespace-nowrap">{meeting.student_id}</td>
//                                                 <td className="px-6 py-2.5 whitespace-nowrap">{meeting.student_semester}</td>
//                                                 <td className="px-6 py-2.5">
//                                                     <span className="w-40 line-clamp-1">{meeting.mentor_name}</span>
//                                                 </td>
//                                                 <td className="px-6 py-2.5">
//                                                     <span className="w-40 line-clamp-1">{meeting.last_meet_title}</span>
//                                                 </td>
//                                                 <td className="px-6 py-2.5 whitespace-nowrap">
//                                                     {format(new Date(meeting.next_meeting_date), 'MMMM d, yyyy')}
//                                                 </td>
//                                             </tr>

//                                             {expandedRow === meeting.id && (
//                                                 <tr className="bg-teal-50">
//                                                     <td colSpan="6" className="px-3 py-3 border">
//                                                         <motion.div
//                                                             initial={{ opacity: 0, height: 0 }}
//                                                             animate={{ opacity: 1, height: 'auto' }}
//                                                             exit={{ opacity: 0, height: 0 }}
//                                                             transition={{ duration: 0.2 }}
//                                                             className="overflow-hidden"
//                                                         >
//                                                             <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                                                                     <div className="space-y-1.5">
//                                                                         <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
//                                                                         <p><span className="font-semibold">Student ID:</span> {meeting.student_id}</p>
//                                                                         <p><span className="font-semibold">Student Name:</span> {meeting.student_name}</p>
//                                                                         <p><span className="font-semibold">Student Email:</span> {meeting.student_email}</p>
//                                                                         <p><span className="font-semibold">Semester:</span> {meeting.student_semester}</p>
//                                                                     </div>
//                                                                     <div className="space-y-1.5">
//                                                                         <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
//                                                                         <p><span className="font-semibold">Last Meeting Title:</span> {meeting.last_meet_title}</p>
//                                                                         <p><span className="font-semibold">Meeting Reason:</span> {meeting.last_meet_reason || 'N/A'}</p>
//                                                                         <p><span className="font-semibold">Next Meeting Date:</span> {format(new Date(meeting.next_meeting_date), 'MMMM d, yyyy')}</p>
//                                                                     </div>
//                                                                 </div>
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
//         </div>
//     );
// };

// export default NextMeetings;






// import React, { useState } from "react";
// import { useForm } from "react-hook-form";
// import { useQuery } from "@tanstack/react-query";
// import { FaSearch, FaCalendarAlt, FaUserGraduate, FaTimes, FaTimesCircle } from "react-icons/fa";
// import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
// import useAuth from "../../../../Hooks/useAuth";
// import Swal from "sweetalert2";
// import { motion } from "framer-motion";
// import { format } from "date-fns";
// import toast from "react-hot-toast";

// const NextMeetings = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const [selectedMeeting, setSelectedMeeting] = useState(null);
//     const [searchTerm, setSearchTerm] = useState("");
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [meetingTitleInput, setMeetingTitleInput] = useState("");

//     const {
//         register,
//         handleSubmit,
//         reset,
//         watch,
//         setValue,
//         formState: { errors }
//     } = useForm();

//     const [focusedFields, setFocusedFields] = useState({
//         title: false,
//         semester: false,
//         reason: false,
//         remarks: false
//     });

//     // Fetch meeting info based on title input using React Query
//     const { data: meetingInfo, isLoading: isLoadingMeetingInfo } = useQuery({
//         queryKey: ['meeting-info', meetingTitleInput, user?.email],
//         queryFn: async () => {
//             if (meetingTitleInput && meetingTitleInput.length >= 3 && user?.email) {
//                 const res = await axiosSecure.get(`/student-next-meetings/previous/${meetingTitleInput}`, {
//                     params: {
//                         mentor_email: user.email
//                     }
//                 });
//                 return res.data?.[0] || null;
//             }
//             return null;
//         },
//         enabled: !!user?.email
//     });

//     // Update selected meeting when meetingInfo changes
//     React.useEffect(() => {
//         setSelectedMeeting(meetingInfo);
//     }, [meetingInfo]);

//     // Fetch next meetings data for the logged-in mentor
//     const { data: nextMeetings = [], isLoading: isLoadingNextMeetings, refetch: refetchNextMeetings } = useQuery({
//         queryKey: ['student-next-meetings', user?.email],
//         queryFn: async () => {
//             if (!user?.email) return [];
//             const res = await axiosSecure.get(`/student-next-meetings/list/${user.email}`);
//             return res.data;
//         },
//         enabled: !!user?.email
//     });

//     // Filter next meetings based on search term
//     const filteredNextMeetings = nextMeetings.filter(meeting => {
//         return searchTerm === "" ||
//             meeting.last_meet_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.student_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.student_semester.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.mentor_name.toLowerCase().includes(searchTerm.toLowerCase());
//     });

//     // Submit form
//     const onSubmit = async (data) => {
//         if (!selectedMeeting) {
//             Swal.fire({
//                 title: 'Error!',
//                 text: 'Please enter a valid meeting title',
//                 icon: 'error',
//                 iconColor: '#d33',
//                 confirmButtonColor: '#d33',
//                 confirmButtonText: 'OK',
//                 backdrop: `
//                 url("/images/confetti-teal.svg")
//                 rgba(248,113,113,0.1)
//                 no-repeat
//                 center top
//             `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-75 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base text-gray-700',
//                     confirmButton: `
//                     bg-red-600 text-white font-medium py-2 px-4 rounded-md
//                     shadow-md hover:shadow-lg transition-all duration-300
//                 `,
//                 }
//             });
//             return;
//         }

//         const meetingData = {
//             last_meet_title: selectedMeeting.title,
//             student_id: selectedMeeting.student_id,
//             student_name: selectedMeeting.student_name,
//             student_email: selectedMeeting.student_email,
//             student_semester: selectedMeeting.semester,
//             last_meet_reason: selectedMeeting.reason,
//             next_meeting_date: data.next_meeting_date,
//             mentor_id: user?.user_id,
//             mentor_name: `${user?.first_name} ${user?.last_name}`,
//             mentor_email: user?.email
//         };

//         // Store the interval ID to clear it later
//         let loadingInterval;

//         try {
//             const loadingSwal = Swal.fire({
//                 title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-800">Scheduling Meeting<span class="dot-animate inline-block w-[2ch] text-teal-800 text-left">.</span></span>',
//                 html: 'Please wait while we schedule the meeting details.',
//                 icon: 'info',
//                 iconColor: '#0d9488',
//                 allowOutsideClick: false,
//                 showConfirmButton: false,
//                 backdrop: `
//                 url("/images/confetti-teal.svg")
//                 rgba(16,185,129,0.1)
//                 no-repeat
//                 center top
//             `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-75 md:scale-100',
//                     htmlContainer: 'text-base text-gray-700',
//                 },
//                 didOpen: () => {
//                     const dotSpan = document.querySelector('.dot-animate');
//                     if (!dotSpan) return;
//                     let dots = 1;
//                     loadingInterval = setInterval(() => {
//                         dots = (dots % 3) + 1;
//                         dotSpan.textContent = '.'.repeat(dots);
//                     }, 400);
//                 }
//             });

//             // Make the API call
//             await axiosSecure.post('/student-next-meetings/schedule', meetingData);
//             await refetchNextMeetings();

//             await loadingSwal.close();

//             // Clear the interval
//             if (loadingInterval) clearInterval(loadingInterval);

//             // Show success message
//             await Swal.fire({
//                 title: "Success!",
//                 text: "Next meeting scheduled successfully!",
//                 icon: "success",
//                 iconColor: '#0d9488',
//                 showConfirmButton: false,
//                 timer: 1500,
//                 backdrop: `
//                 url("/images/confetti-teal.svg")
//                 rgba(16,185,129,0.1)
//                 no-repeat
//                 center top
//             `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-75 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-teal-800',
//                     htmlContainer: 'text-base text-gray-700',
//                 }
//             });

//             reset();
//             setSelectedMeeting(null);
//             setMeetingTitleInput("");
//         } catch (error) {
//             // Clear the interval if it exists
//             if (loadingInterval) clearInterval(loadingInterval);

//             console.error("Error submitting meeting:", error);
//             Swal.fire({
//                 title: 'Error!',
//                 text: error.response?.data?.error || "Failed to schedule next meeting",
//                 icon: 'error',
//                 iconColor: '#d33',
//                 confirmButtonColor: '#d33',
//                 confirmButtonText: 'OK',
//                 backdrop: `
//                 url("/images/confetti-teal.svg")
//                 rgba(248,113,113,0.1)
//                 no-repeat
//                 center top
//             `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-75 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base text-gray-700',
//                     confirmButton: `
//                     bg-red-600 text-white font-medium py-2 px-4 rounded-md
//                     shadow-md hover:shadow-lg transition-all duration-300
//                 `,
//                 }
//             });
//         }
//     };

//     const toggleRowExpansion = (id, e) => {
//         setExpandedRow(expandedRow === id ? null : id);
//     };

//     return (
//         <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
//             {/* Form Section */}
//             <div className="lg:col-span-1 bg-white rounded-xl shadow-lg border border-gray-200 p-4 self-start">
//                 <div className="flex items-center gap-3 mb-5">
//                     <div className="h-7 w-1 bg-teal-600 rounded-full"></div>
//                     <h3 className="text-xl font-bold">
//                         Next Meeting Details
//                     </h3>
//                 </div>

//                 <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
//                     {/* Meeting Title */}
//                     <div className="relative">
//                         <label className="block text-sm font-semibold mb-1">
//                             Last Meeting Title <span className="text-red-500">*</span>
//                         </label>
//                         <input
//                             {...register("last_meet_title", { required: "Meeting title is required" })}
//                             id="last_meet_title"
//                             type="text"
//                             className={`w-full py-1 border-0 border-b-2 placeholder:text-gray-500 ${errors.last_meet_title
//                                 ? "border-red-500"
//                                 : focusedFields.title
//                                     ? "border-teal-500"
//                                     : "border-gray-500"
//                                 } focus:outline-none focus:ring-0 focus:border-teal-500 bg-transparent`}
//                             placeholder="Type meeting title"
//                             value={meetingTitleInput}
//                             onChange={(e) => {
//                                 setMeetingTitleInput(e.target.value);
//                                 setValue("last_meet_title", e.target.value);
//                             }}
//                         />
//                         {errors.last_meet_title && (
//                             <p className="mt-1 text-sm text-red-600">{errors.last_meet_title.message}</p>
//                         )}
//                     </div>

//                     {/* Display meeting details or loading state */}
//                     <div className="mt-4 text-sm">
//                         {isLoadingMeetingInfo ? (
//                             <div className="p-3 bg-gray-50 rounded-lg border-l-4 border-r-4 border-teal-700 flex items-center justify-center">
//                                 <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-teal-700"></div>
//                                 <span className="ml-2">Searching for meeting...</span>
//                             </div>
//                         ) : meetingInfo ? (
//                             <div className="p-4 bg-teal-50 rounded-lg border border-teal-100">
//                                 <h3 className="font-bold text-teal-800 mb-3 flex items-center gap-2">
//                                     <FaUserGraduate /> Meeting Details
//                                 </h3>
//                                 <div className="space-y-2">
//                                     <div className='grid grid-cols-2 gap-3'>
//                                         <dt>Student ID:</dt>
//                                         <dd className="font-medium">{meetingInfo.student_id}</dd>
//                                     </div>
//                                     <div className='grid grid-cols-2 gap-3'>
//                                         <dt>Semester:</dt>
//                                         <dd className="font-medium">{meetingInfo.semester || 'N/A'}</dd>
//                                     </div>
//                                     <div className='grid grid-cols-2 gap-3'>
//                                         <dt>Reason:</dt>
//                                         <dd className="font-medium">{meetingInfo.reason || 'N/A'}</dd>
//                                     </div>
//                                 </div>
//                             </div>
//                         ) : meetingTitleInput && meetingTitleInput.length >= 3 ? (
//                             <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-3 mt-5 rounded">
//                                 <p >No meeting found with this title</p>
//                             </div>
//                         ) : null}
//                     </div>

//                     {/* Next Meeting Date */}
//                     <div className="relative">
//                         <label className="block text-sm font-semibold mb-1">
//                             Next Meeting Date <span className="text-red-500">*</span>
//                         </label>
//                         <div className="relative">
//                             <input
//                                 {...register("next_meeting_date", { required: "Meeting date is required" })}
//                                 id="next_meeting_date"
//                                 type="date"
//                                 className={`w-full pl-7 py-1 border-0 border-b-2 ${errors.next_meeting_date
//                                     ? "border-red-500"
//                                     : focusedFields.title
//                                         ? "border-teal-500"
//                                         : "border-gray-500"
//                                     } focus:outline-none focus:ring-0 focus:border-teal-500 bg-transparent`}
//                             />
//                             <FaCalendarAlt className="absolute left-0 top-2.5 text-gray-500" />
//                         </div>
//                         {errors.next_meeting_date && (
//                             <p className="mt-1 text-sm text-red-600">{errors.next_meeting_date.message}</p>
//                         )}
//                     </div>

//                     {/* Form Actions */}
//                     <div className="flex justify-between gap-4 pt-5">
//                         <button
//                             type="button"
//                             onClick={() => {
//                                 reset();
//                                 setSelectedMeeting(null);
//                                 setMeetingTitleInput("");
//                                 toast.success("Next Meeting Details Canceled", {
//                                     icon: <FaTimesCircle className="text-red-600 text-lg" />
//                                 });
//                             }}
//                             className="px-3 py-2 border border-gray-400 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all duration-100"
//                         >
//                             Cancel
//                         </button>
//                         <button
//                             type="submit"
//                             disabled={!selectedMeeting}
//                             className={`px-3 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white ${selectedMeeting ? 'bg-teal-600 hover:bg-teal-700' : 'bg-gray-400 cursor-not-allowed'} focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all duration-100`}
//                         >
//                             Schedule Meeting
//                         </button>
//                     </div>
//                 </form>
//             </div>

//             {/* Table Section */}
//             <div className="lg:col-span-3 bg-white rounded-xl shadow-lg border border-gray-200 p-4">
//                 <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                     <div className="flex items-center gap-3">
//                         <div className="h-7 w-1 bg-teal-600 rounded-full"></div>
//                         <h3 className="text-xl font-bold">
//                             Next Meetings List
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
//                                 placeholder="Search by ID or meetings Title"
//                                 className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
//                                 value={searchTerm}
//                                 onChange={(e) => setSearchTerm(e.target.value)}
//                             />
//                             {searchTerm && (
//                                 <button
//                                     onClick={() => setSearchTerm("")}
//                                     className="absolute inset-y-0 right-0 pr-3 flex items-center"
//                                 >
//                                     <FaTimes className="text-gray-400 hover:text-gray-600" />
//                                 </button>
//                             )}
//                         </div>
//                     </div>
//                 </div>

//                 {isLoadingNextMeetings ? (
//                     <div className="flex justify-center items-center py-40">
//                         <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
//                     </div>
//                 ) : filteredNextMeetings.length === 0 ? (
//                     <div className="text-center py-12">
//                         <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
//                         </svg>
//                         <h4 className="mt-2 text-lg font-medium text-gray-900">
//                             {searchTerm
//                                 ? "No meetings match your search"
//                                 : "No next meetings scheduled"}
//                         </h4>
//                         <p className="mt-1">
//                             {searchTerm
//                                 ? "Try adjusting your search"
//                                 : "Schedule a new meeting to get started"}
//                         </p>
//                         {searchTerm && (
//                             <button
//                                 onClick={() => setSearchTerm("")}
//                                 className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
//                             >
//                                 Clear Search
//                             </button>
//                         )}
//                     </div>
//                 ) : (
//                     <div className="overflow-x-auto">
//                         <div className="max-h-[540px] overflow-y-auto">
//                             <table className="min-w-full text-sm border border-gray-200">
//                                 <thead className="bg-teal-800 text-white text-left font-semibold uppercase tracking-wider">
//                                     <tr>
//                                         <th className="px-6 py-3">SL</th>
//                                         <th className="px-6 py-3">Student ID</th>
//                                         <th className="px-6 py-3">Semester</th>
//                                         <th className="px-6 py-3">Mentor</th>
//                                         <th className="px-6 py-3">Last Meeting</th>
//                                         <th className="px-6 py-3">Next Meeting</th>
//                                     </tr>
//                                 </thead>
//                                 <tbody className="divide-y divide-gray-200">
//                                     {filteredNextMeetings.map((meeting, index) => (
//                                         <React.Fragment key={meeting.id}>
//                                             <tr
//                                                 className={`cursor-pointer transition-colors duration-200 ${expandedRow === meeting.id
//                                                     ? 'bg-teal-50'
//                                                     : 'bg-white hover:bg-teal-50'
//                                                     }`}
//                                                 onClick={(e) => toggleRowExpansion(meeting.id, e)}
//                                             >
//                                                 <td className={`px-6 py-2.5 whitespace-nowrap ${expandedRow === meeting.id ? 'border-l-4 border-teal-500' : ''
//                                                     }`}>{index + 1}</td>
//                                                 <td className="px-6 py-2.5 text-teal-800 font-semibold whitespace-nowrap">{meeting.student_id}</td>
//                                                 <td className="px-6 py-2.5 whitespace-nowrap">{meeting.student_semester}</td>
//                                                 <td className="px-6 py-2.5">
//                                                     <span className="w-40 line-clamp-1">{meeting.mentor_name}</span>
//                                                 </td>
//                                                 <td className="px-6 py-2.5">
//                                                     <span className="w-40 line-clamp-1">{meeting.last_meet_title}</span>
//                                                 </td>
//                                                 <td className="px-6 py-2.5 whitespace-nowrap">
//                                                     {/* {new Date(meeting.next_meeting_date).toLocaleDateString()} */}
//                                                     {format(new Date(meeting.next_meeting_date), 'MMMM d, yyyy')}
//                                                 </td>
//                                             </tr>

//                                             {expandedRow === meeting.id && (
//                                                 <tr className="bg-teal-50">
//                                                     <td colSpan="6" className="px-3 py-3 border">
//                                                         <motion.div
//                                                             initial={{ opacity: 0, height: 0 }}
//                                                             animate={{ opacity: 1, height: 'auto' }}
//                                                             exit={{ opacity: 0, height: 0 }}
//                                                             transition={{ duration: 0.2 }}
//                                                             className="overflow-hidden"
//                                                         >
//                                                             <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                                                                     <div className="space-y-1.5">
//                                                                         <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
//                                                                         <p><span className="font-semibold">Student ID:</span> {meeting.student_id}</p>
//                                                                         <p><span className="font-semibold">Student Name:</span> {meeting.student_name}</p>
//                                                                         <p><span className="font-semibold">Student Email:</span> {meeting.student_email}</p>
//                                                                         <p><span className="font-semibold">Semester:</span> {meeting.student_semester}</p>
//                                                                     </div>
//                                                                     <div className="space-y-1.5">
//                                                                         <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
//                                                                         <p><span className="font-semibold">Last Meeting Title:</span> {meeting.last_meet_title}</p>
//                                                                         <p><span className="font-semibold">Meeting Reason:</span> {meeting.last_meet_reason || 'N/A'}</p>
//                                                                         <p><span className="font-semibold">Next Meeting Date:</span> {format(new Date(meeting.next_meeting_date), 'MMMM d, yyyy')}</p>
//                                                                         {/* <p><span className="font-semibold">Scheduled On:</span> {format(new Date(meeting.created_at), 'MMMM d, yyyy')}</p> */}
//                                                                     </div>
//                                                                 </div>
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
//         </div>
//     );
// };

// export default NextMeetings;
