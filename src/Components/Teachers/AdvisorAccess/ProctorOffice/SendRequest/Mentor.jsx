import { Helmet } from "react-helmet-async";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiUser, FiBook, FiMessageSquare, FiSend, FiAlertTriangle, FiChevronDown, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import Swal from "sweetalert2";
import useAuth from "../../../../../Hooks/useAuth";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import DropdownButton from "../../../Counselling/DropdownButton";
import DropdownList from "../../../Counselling/DropdownList";
import { FaSearch, FaTimes, FaTimesCircle } from "react-icons/fa";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import toast from "react-hot-toast";
import SearchBar from "../../../../../Shared/SearchBar/SearchBar";

// Customize showAlert configuration
const showAlert = {
    loading: () => {
        return Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Submitting<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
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
                htmlContainer: 'text-base text-gray-700'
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
                htmlContainer: 'text-base text-gray-700'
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
                htmlContainer: 'text-base text-gray-700',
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
                htmlContainer: 'text-base text-gray-700',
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

const Mentor = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [studentId, setStudentId] = useState("");
    const [studentName, setStudentName] = useState("");
    const [studentData, setStudentData] = useState(null);
    const [showReasonDropdown, setShowReasonDropdown] = useState(false);
    const [selectedReason, setSelectedReason] = useState("");
    const [students, setStudents] = useState([]);
    const [error, setError] = useState(null);
    const [isStudentIdFocused, setIsStudentIdFocused] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [requestsTitle, setRequestsTitle] = useState("");
    const [requestsDetails, setRequestsDetails] = useState("");
    const [isTitleFocused, setIsTitleFocused] = useState(false);
    const [isDetailsFocused, setIsDetailsFocused] = useState(false);
    const [searchingStudent, setSearchingStudent] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);
    const [selectedRequestForModal, setSelectedRequestForModal] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [isPaginationDropdownOpen, setIsPaginationDropdownOpen] = useState(false);
    const paginationDropdownRef = React.useRef(null);

    // Fetch requests data
    const { data: requests = [], isLoading: isLoadingRequests, refetch: refetchRequests } = useQuery({
        queryKey: ['requests-from-proctor', user?.email, searchTerm],
        queryFn: async () => {
            if (!user?.email) return [];
            const res = await axiosSecure.get(`/mentor-requests-from-proctor/${user.email}`, {
                params: { search: searchTerm }
            });
            return res.data;
        },
        enabled: !!user?.email
    });

    const reasons = [
        "Academic Performance Review",
        "Departmental Policy Discussion",
        "Graduation Requirements",
        "Academic Probation",
        "Scholarship Consideration",
        "Research Opportunities",
        "Departmental Activities",
        "Special Permission Request",
        "Curriculum Feedback",
        "Other Departmental Matters"
    ];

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

    // Close pagination dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (paginationDropdownRef.current && !paginationDropdownRef.current.contains(event.target)) {
                setIsPaginationDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const fetchStudents = async () => {
        try {
            const response = await axiosSecure.get("/users");
            const studentUsers = response.data.filter(user => user.role === "student");
            setStudents(studentUsers);
        } catch (err) {
            console.error("Error fetching students:", err);
            setError("Failed to load student data");
            showAlert.error("Error", "Failed to load student data");
        }
    };

    useEffect(() => {
        fetchStudents(); // Initial fetch
    }, [axiosSecure]);

    useEffect(() => {
        if (studentId && students.length > 0) {
            setSearchingStudent(true);
            const foundStudent = students.find(student =>
                student.role === "student" &&
                student.user_id === studentId
            );

            const timer = setTimeout(() => {
                if (foundStudent) {
                    const firstName = foundStudent.first_name || '';
                    const lastName = foundStudent.last_name || '';
                    const fullName = [firstName, lastName].filter(name => name && name.trim()).join(' ').trim();

                    setStudentName(fullName || "Not found");
                    setStudentData(foundStudent);
                } else {
                    setStudentName("Student not found");
                    setStudentData(null);
                }
                setSearchingStudent(false);
            }, 500);

            return () => clearTimeout(timer);
        } else {
            setStudentName("");
            setStudentData(null);
            setSearchingStudent(false);
        }
    }, [studentId, students]);

    // Cancel button disable
    const hasInput = studentId || selectedReason || requestsTitle || requestsDetails || submitting;

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!studentId || !selectedReason || !requestsTitle || !requestsDetails) {
            showAlert.warning("Incomplete Form", "Please fill all required fields");
            return;
        }

        try {
            setSubmitting(true);
            showAlert.loading();

            const requestData = {
                student_id: studentData?.user_id,
                student_name: studentName,
                student_email: studentData?.email,
                student_phone: studentData?.phone_number,
                student_semester: studentData?.semester,
                student_department: studentData?.department,
                mentor_id: studentData?.mentor_id,
                mentor_name: studentData?.mentor_name,
                mentor_email: studentData?.mentor_email,
                mentor_phone: studentData?.mentor_phone,
                mentor_designation: studentData?.mentor_designation,
                mentor_department: studentData?.mentor_department,
                proctor_id: user?.user_id || user?.id,
                proctor_name: `${user?.first_name} ${user?.last_name}`,
                proctor_email: user?.email,
                proctor_phone: user?.phone_number,
                proctor_designation: user?.designation,
                query_reason: selectedReason,
                query_title: requestsTitle,
                query_details: requestsDetails,
                status: 'pending'
            };

            await axiosSecure.post("/mentor/requests-from-proctor", requestData);
            showAlert.success("Success!", "Request submitted successfully!");
            refetchRequests();

            // Reset form
            setStudentId("");
            setSelectedReason("");
            setRequestsTitle("");
            setRequestsDetails("");
            setIsTitleFocused(false);
            setIsDetailsFocused(false);
        } catch (err) {
            console.error("Error submitting request:", err);
            showAlert.error("Error", "Failed to submit request. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const toggleRowExpansion = (id) => {
        setExpandedRow(expandedRow === id ? null : id);
    };

    const handleRowClick = (request) => {
        // For large screens: use row expansion
        // For medium/small screens: use modal
        if (window.innerWidth >= 1024) {
            toggleRowExpansion(request.id);
        } else {
            setSelectedRequestForModal(request);
            setIsModalOpen(true);
        }
    };

    const handleCancel = () => {
        setStudentId("");
        setStudentName("");
        setStudentData(null);
        setSelectedReason("");
        setRequestsTitle("");
        setRequestsDetails("");
        setIsStudentIdFocused(false);
        setIsTitleFocused(false);
        setIsDetailsFocused(false);
        setError(null);

        toast.success("Request canceled", {
            icon: <FaTimesCircle className="text-red-600 text-lg" />
        });
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedRequestForModal(null);
    };

    // Pagination functions
    const filteredRequests = requests.filter(request => {
        return searchTerm === "" ||
            request.query_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.student_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.student_semester.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.query_reason.toLowerCase().includes(searchTerm.toLowerCase());
    });

    // Pagination calculations
    const totalItems = filteredRequests.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentRequests = filteredRequests.slice(startIndex, endIndex);

    // Reset to first page when search term changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, itemsPerPage]);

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
                <title>Mentor | Request From Proctor Office | Advisor Access | Smart Mentoring System</title>
            </Helmet>

            <div className="container mx-auto">
                {/* Error */}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-red-50/80 backdrop-blur-sm border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-l-lg shadow-sm"
                        role="alert"
                    >
                        <div className="flex items-center">
                            <FiX className="h-5 w-5 mr-2" />
                            <p className="font-medium">{error}</p>
                        </div>
                    </motion.div>
                )}

                {/* Mentoring Form */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-white/90 backdrop-blur-sm p-4 rounded-xl customized-shadow"
                >
                    {/* Form Title */}
                    <h3 className="flex items-center text-lg md:text-xl font-bold text-teal-800 mb-5">
                        <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
                            <FiBook className="text-teal-600" />
                        </span>
                        Request Mentoring Session
                    </h3>

                    <div className="grid grid-cols-1">
                        <div>
                            {/* Student ID */}
                            <div className="mb-6">
                                <label className="block font-medium mb-2">
                                    Student ID <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                    </div>
                                    <input
                                        type="text"
                                        value={studentId}
                                        onChange={(e) => setStudentId(e.target.value)}
                                        onFocus={() => setIsStudentIdFocused(true)}
                                        onBlur={() => setIsStudentIdFocused(false)}
                                        className="block w-full pl-[60px] pr-3 py-3 rounded-lg placeholder:text-gray-800 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-100 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        placeholder={!isStudentIdFocused && studentId === "" ? "Enter student id" : ""}
                                    />
                                </div>
                                {searchingStudent ? (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        transition={{ duration: 0.3 }}
                                        className="mt-4 bg-teal-50 p-4 rounded-lg border border-teal-100 customized-shadow italic"
                                    >
                                        <div className="flex justify-center items-center text-teal-700">
                                            <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            <span>Searching for student...</span>
                                        </div>
                                    </motion.div>
                                ) : studentId && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        transition={{ duration: 0.3 }}
                                        className={`mt-4 md:-mb-1 p-3 rounded-lg border customized-shadow ${studentData ? 'bg-teal-50 border-teal-200' : 'bg-red-50 border-red-200 italic'
                                            }`}
                                    >
                                        {studentData ? (
                                            // Student found - show student and mentor information
                                            <>
                                                <div className="mb-3 pb-1 border-b border-teal-500 italic">
                                                    <h4 className="font-semibold text-teal-800 text-center">
                                                        Student Information
                                                    </h4>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm font-medium italic break-all">
                                                    <div>
                                                        <p className="pb-0.5 text-xs">Name</p>
                                                        <p className="text-teal-800 font-semibold">{studentName}</p>
                                                    </div>
                                                    <div>
                                                        <p className="pb-0.5 text-xs">Current Semester</p>
                                                        <p className={`font-semibold ${studentData?.semester ? "text-teal-800" : "text-red-600"}`}>
                                                            {studentData?.semester || "Not found"}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="pb-0.5 text-xs">Email</p>
                                                        <p className={`font-semibold ${studentData?.email ? "text-teal-800" : "text-red-600"}`}>
                                                            {studentData?.email || "Not found"}
                                                        </p>
                                                    </div>
                                                </div>
                                                {/* Show warning if critical data is missing */}
                                                {(!studentData?.email || !studentData?.semester) && (
                                                    <div className="md:col-span-3 mt-4 p-2 bg-amber-50 border border-amber-200 rounded-lg italic">
                                                        <div className="flex items-center text-amber-700">
                                                            <FiAlertTriangle className="h-4 w-4 mr-2 flex-shrink-0" />
                                                            <p className="text-sm">
                                                                {!studentData?.email || !studentData?.semester
                                                                    ? "Student information are missing. Please contact the administration."
                                                                    : "Student information is incomplete."}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}

                                                <div className="mb-3 mt-3.5 pb-1 border-b border-teal-500 italic">
                                                    <h4 className="font-semibold text-teal-800 text-center">
                                                        Mentor Information
                                                    </h4>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm font-medium italic break-all">
                                                    <div>
                                                        <p className="pb-0.5 text-xs">Name</p>
                                                        <p className={`font-semibold ${studentData?.mentor_name ? "text-teal-800" : "text-red-600"}`}>
                                                            {studentData?.mentor_name || "Not assigned"}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="pb-0.5 text-xs">Id</p>
                                                        <p className={`font-semibold ${studentData?.mentor_id ? "text-teal-800" : "text-red-600"}`}>
                                                            {studentData?.mentor_id || "Not assigned"}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="pb-0.5 text-xs">Email</p>
                                                        <p className={`font-semibold ${studentData?.mentor_email ? "text-teal-800" : "text-red-600"}`}>
                                                            {studentData?.mentor_email || "Not assigned"}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="italic">
                                                    <p className="pb-0.5 text-xs font-medium mt-5">Department</p>
                                                    <p className={`text-sm font-semibold whitespace-normal truncate break-all ${studentData?.department ? "text-teal-800" : "text-red-600"}`}>
                                                        {studentData?.department || "Not found"}
                                                    </p>
                                                </div>

                                                {/* Show warning if critical data is missing */}
                                                {(!studentData?.mentor_name || !studentData?.mentor_email || !studentData?.mentor_id) && (
                                                    <div className="md:col-span-3 mt-4 p-2 bg-amber-50 border border-amber-200 rounded-lg italic">
                                                        <div className="flex items-center text-amber-700">
                                                            <FiAlertTriangle className="h-4 w-4 mr-2 flex-shrink-0" />
                                                            <p className="text-sm">
                                                                {!studentData?.mentor_name && !studentData?.mentor_email || !studentData?.mentor_id
                                                                    ? "Mentor not assigned. Please contact the administration."
                                                                    : "Mentor information is incomplete."}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            // Student not found - show error message
                                            <>
                                                <div className="mb-2">
                                                    <h4 className="font-semibold text-red-700 flex justify-center items-center">
                                                        <FiAlertTriangle className="text-lg mr-2" />
                                                        Student Not Found
                                                    </h4>
                                                </div>
                                                <div className="text-center">
                                                    <p className="text-sm text-red-600 mt-1">
                                                        No student found with this ID. Please check the Student ID and try again or please contact the administration.
                                                    </p>
                                                </div>
                                            </>
                                        )}
                                    </motion.div>
                                )}
                            </div>

                            {/* Requests Reason */}
                            <div className="mb-6">
                                <label className="block font-medium mb-2 ml-1">
                                    Requests Reason <span className="text-red-500">*</span>
                                </label>
                                <div onClick={() => setShowReasonDropdown(true)}>
                                    <DropdownButton
                                        isOpen={showReasonDropdown}
                                        onClick={() => { }}
                                        selectedValue={selectedReason}
                                        placeholder="Select Requests Reason"
                                        icon={<FiMessageSquare />}
                                    />
                                </div>
                                <DropdownList
                                    items={reasons}
                                    isVisible={showReasonDropdown}
                                    onSelect={(reason) => {
                                        setSelectedReason(reason);
                                    }}
                                    onClose={() => setShowReasonDropdown(false)}
                                    selectedValue={selectedReason}
                                    title="Select Requests Reason"
                                />
                            </div>
                        </div>

                        {/* Requests Title */}
                        <div>
                            {/* Requests Title */}
                            <div className="mb-6">
                                <label className="block font-medium mb-2">
                                    Requests Title <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                    </div>
                                    <input
                                        type="text"
                                        value={requestsTitle}
                                        onChange={(e) => setRequestsTitle(e.target.value)}
                                        onFocus={() => setIsTitleFocused(true)}
                                        onBlur={() => setIsTitleFocused(false)}
                                        className="block w-full pl-14 pr-3 py-3 rounded-lg placeholder:text-gray-800 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-100 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        placeholder={!isTitleFocused && requestsTitle === "" ? "Enter a title for mentoring request" : ""}
                                    />
                                </div>
                            </div>

                            {/* Requests Details */}
                            <div className="mb-8">
                                <label className="block font-medium mb-2">
                                    Requests Details <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <div className="absolute top-2 left-3">
                                        <FiMessageSquare className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                    </div>
                                    <textarea
                                        rows={4}
                                        value={requestsDetails}
                                        onChange={(e) => setRequestsDetails(e.target.value)}
                                        onFocus={() => setIsDetailsFocused(true)}
                                        onBlur={() => setIsDetailsFocused(false)}
                                        className="block w-full pl-14 pr-3 py-3 rounded-lg placeholder:text-gray-800 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-100 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        placeholder={!isDetailsFocused && requestsDetails === "" ? "Describe mentoring request in detail" : ""}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-between gap-3">
                        {hasInput &&
                            <motion.button
                                type="button"
                                onClick={handleCancel}
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-1.5 bg-gray-200 text-gray-800 font-medium border border-gray-300 rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </motion.button>
                        }

                        <motion.button
                            onClick={handleSubmit}
                            whileTap={{ scale: 0.99 }}
                            className="px-4 py-1.5 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                            disabled={
                                !studentId ||
                                !selectedReason ||
                                !requestsTitle ||
                                !requestsDetails ||
                                submitting ||
                                (studentId && !studentData)
                            }
                        >
                            {submitting ? (
                                <>
                                    <svg
                                        className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                    >
                                        <circle
                                            className="opacity-25"
                                            cx="12"
                                            cy="12"
                                            r="10"
                                            stroke="currentColor"
                                            strokeWidth="4"
                                        ></circle>
                                        <path
                                            className="opacity-75"
                                            fill="currentColor"
                                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                        ></path>
                                    </svg>
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <FiSend className="mr-2" />
                                    Submit Request
                                </>
                            )}
                        </motion.button>
                    </div>
                </motion.div>
            </div>

            {/* Table Section */}
            <div className="lg:col-span-3 bg-white rounded-xl customized-shadow p-4 self-start static top-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                    <div className="flex items-center gap-3">
                        <div className="h-7 w-1 bg-teal-800 rounded-full"></div>
                        <h3 className="text-lg md:text-xl text-teal-800 font-bold">
                            List of Requests
                        </h3>
                    </div>

                    {/* Search Box */}
                    <SearchBar
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search by ID or requests title"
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
                                placeholder="Search by ID or requests title"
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

                {isLoadingRequests ? (
                    <div className="flex justify-center items-center py-40">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                    </div>
                ) : filteredRequests.length === 0 ? (
                    <div className="text-center py-5">
                        <svg className="mx-auto h-12 w-12 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <h4 className="mt-2 text-lg font-medium">
                            {searchTerm
                                ? "No requests match your search"
                                : "No requests submitted yet"}
                        </h4>
                        <p className="mt-1">
                            {searchTerm
                                ? "Try adjusting your search"
                                : "Submit a new request to get started"}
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
                                            <th className="px-6 py-3">Request Title</th>
                                            <th className="px-6 py-3">Reason</th>
                                            <th className="px-6 py-3">Date</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {currentRequests.map((request, index) => (
                                            <React.Fragment key={request.id}>
                                                <tr
                                                    className={`cursor-pointer transition-colors duration-200 whitespace-nowrap ${expandedRow === request.id
                                                        ? 'bg-teal-50'
                                                        : 'bg-white hover:bg-teal-50'
                                                        }`}
                                                    onClick={() => handleRowClick(request)}
                                                >
                                                    <td className={`px-6 py-2.5 ${expandedRow === request.id ? 'border-l-4 border-teal-700' : ''
                                                        }`}>{startIndex + index + 1}</td>
                                                    <td className="px-6 py-2.5 text-teal-800 font-semibold">{request.student_id}</td>
                                                    <td className="px-6 py-2.5">{request.student_semester}</td>
                                                    <td className="px-6 py-2.5">
                                                        <span className="w-40 line-clamp-1">{request.query_title}</span>
                                                    </td>
                                                    <td className="px-6 py-2.5">
                                                        <span className="w-40 line-clamp-1">{request.query_reason}</span>
                                                    </td>
                                                    <td className="px-6 py-2.5">
                                                        {format(new Date(request.created_at), 'MMMM d, yyyy')}
                                                    </td>
                                                </tr>

                                                {/* Row expansion for large screens only */}
                                                {expandedRow === request.id && (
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
                                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
                                                                            <p><span className="font-semibold">ID:</span> {request.student_id}</p>
                                                                            <p><span className="font-semibold">Name:</span> {request.student_name}</p>
                                                                            <p><span className="font-semibold">Email:</span> {request.student_email}</p>
                                                                            <p><span className="font-semibold">Semester:</span> {request.student_semester}</p>
                                                                            <p><span className="font-semibold">Department:</span> {request.student_department}</p>
                                                                        </div>
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Mentor Details:</h4>
                                                                            <p><span className="font-semibold">ID:</span> {request.mentor_id}</p>
                                                                            <p><span className="font-semibold">Name:</span> {request.mentor_name}</p>
                                                                            <p><span className="font-semibold">Designation:</span> {request.mentor_designation}</p>
                                                                            <p><span className="font-semibold">Email:</span> {request.mentor_email}</p>
                                                                            <p><span className="font-semibold">Phone:</span> {request.mentor_phone}</p>
                                                                            <p><span className="font-semibold">Department:</span> {request.mentor_department}</p>
                                                                        </div>
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
                                                                            <p><span className="font-semibold">Request Title:</span> {request.query_title}</p>
                                                                            <p><span className="font-semibold">Request Reason:</span> {request.query_reason}</p>
                                                                            <p><span className="font-semibold">Submitted Date:</span> {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}</p>
                                                                            <p className="mt-2"><span className="font-semibold">Details:</span></p>
                                                                            <p className="bg-teal-100 shadow p-2 rounded">{request.query_details}</p>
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
                                        className="flex items-center gap-1 p-2 text-sm font-semibold border border-gray-400 rounded-lg shadow-md bg-white hover:bg-gray-50 transition-colors"
                                    >
                                        {itemsPerPage} <span className="hidden lg:block">rows</span>
                                        <FiChevronDown className={`w-4 h-4 transition-transform ${isPaginationDropdownOpen ? 'rotate-180' : ''}`} />
                                    </button>

                                    <AnimatePresence>
                                        {isPaginationDropdownOpen && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                                transition={{ duration: 0.2 }}
                                                className="absolute bottom-full mb-2 left-0 w-full bg-white border border-teal-500 rounded-lg customized-shadow z-20 overflow-hidden"
                                            >
                                                {itemsPerPageOptions.map(option => (
                                                    <button
                                                        key={option}
                                                        onClick={() => handleItemsPerPageChange(option)}
                                                        className={`w-full flex justify-center gap-1 px-3 py-2 text-sm text-center hover:bg-teal-50 transition-colors duration-150 ${itemsPerPage === option
                                                            ? 'bg-teal-100 text-teal-800 font-semibold'
                                                            : 'font-medium'
                                                            }`}
                                                    >
                                                        {option}
                                                        <span className="hidden lg:block">rows</span>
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

            {/* Request Detail Modal for medium and small screens */}
            <AnimatePresence>
                {isModalOpen && selectedRequestForModal && (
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
                                    <h3 className="text-lg font-bold">Request Details</h3>
                                    <button
                                        onClick={closeModal}
                                        className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                                    >
                                        <FiX className="w-5 h-5" />
                                    </button>
                                </div>

                                {/* Content */}
                                <div className="p-4 overflow-y-auto max-h-[calc(80vh-80px)]">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {/* Student Details */}
                                        <div>
                                            <h4 className="font-bold text-teal-800 mb-2 text-lg">
                                                Student Details
                                            </h4>
                                            <div className="space-y-2 text-sm">
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">ID:</span>
                                                    <span>{selectedRequestForModal.student_id}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">Name:</span>
                                                    <span>{selectedRequestForModal.student_name}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">Email:</span>
                                                    <span>{selectedRequestForModal.student_email}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">Semester:</span>
                                                    <span>{selectedRequestForModal.student_semester}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">Department:</span>
                                                    <span>{selectedRequestForModal.student_department}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Mentor Details */}
                                        <div>
                                            <h4 className="font-bold text-teal-800 mb-2 text-lg">
                                                Mentor Details
                                            </h4>
                                            <div className="space-y-2 text-sm">
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">ID:</span>
                                                    <span>{selectedRequestForModal.mentor_id}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">Name:</span>
                                                    <span>{selectedRequestForModal.mentor_name}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">Email:</span>
                                                    <span>{selectedRequestForModal.mentor_email}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">Designation:</span>
                                                    <span>{selectedRequestForModal.mentor_designation}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Request Details */}
                                        <div className="md:col-span-2">
                                            <h4 className="font-bold text-teal-800 mb-2 text-lg">
                                                Request Details
                                            </h4>
                                            <div className="space-y-2 text-sm">
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">Request Title:</span>
                                                    <span>{selectedRequestForModal.query_title}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">Request Reason:</span>
                                                    <span>{selectedRequestForModal.query_reason}</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="font-semibold">Submitted Date:</span>
                                                    <span>{format(new Date(selectedRequestForModal.created_at), 'MMMM d, yyyy, h:mm a')}</span>
                                                </div>
                                                <div>
                                                    <p className="font-semibold mb-1">Details:</p>
                                                    <p className="bg-teal-50 p-3 rounded-lg border border-teal-100">
                                                        {selectedRequestForModal.query_details}
                                                    </p>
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

export default Mentor;












// import { Helmet } from "react-helmet-async";
// import React, { useState, useEffect } from "react";
// import { motion } from "framer-motion";
// import { FiX, FiUser, FiBook, FiMessageSquare, FiSend, FiAlertTriangle } from "react-icons/fi";
// import Swal from "sweetalert2";
// import useAuth from "../../../../../Hooks/useAuth";
// import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
// import DropdownButton from "../../../Counselling/DropdownButton";
// import DropdownList from "../../../Counselling/DropdownList";
// import { FaSearch, FaTimes, FaTimesCircle } from "react-icons/fa";
// import { useQuery } from "@tanstack/react-query";
// import { format } from "date-fns";
// import toast from "react-hot-toast";

// // Customize showAlert configuration
// const showAlert = {
//     loading: () => {
//         return Swal.fire({
//             title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Submitting<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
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
//                 htmlContainer: 'text-base text-gray-700'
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
//                 htmlContainer: 'text-base text-gray-700'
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
//                 htmlContainer: 'text-base text-gray-700',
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
//                 htmlContainer: 'text-base text-gray-700',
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

// const Mentor = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const [studentId, setStudentId] = useState("");
//     const [studentName, setStudentName] = useState("");
//     const [studentData, setStudentData] = useState(null);
//     const [showReasonDropdown, setShowReasonDropdown] = useState(false);
//     const [selectedReason, setSelectedReason] = useState("");
//     const [students, setStudents] = useState([]);
//     const [error, setError] = useState(null);
//     const [isStudentIdFocused, setIsStudentIdFocused] = useState(false);
//     const [submitting, setSubmitting] = useState(false);
//     const [requestsTitle, setRequestsTitle] = useState("");
//     const [requestsDetails, setRequestsDetails] = useState("");
//     const [isTitleFocused, setIsTitleFocused] = useState(false);
//     const [isDetailsFocused, setIsDetailsFocused] = useState(false);
//     const [searchingStudent, setSearchingStudent] = useState(false);
//     const [searchTerm, setSearchTerm] = useState("");
//     const [expandedRow, setExpandedRow] = useState(null);

//     // Fetch requests data
//     const { data: requests = [], isLoading: isLoadingRequests, refetch: refetchRequests } = useQuery({
//         queryKey: ['requests-from-proctor', user?.email, searchTerm],
//         queryFn: async () => {
//             if (!user?.email) return [];
//             const res = await axiosSecure.get(`/mentor-requests-from-proctor/${user.email}`, {
//                 params: { search: searchTerm }
//             });
//             return res.data;
//         },
//         enabled: !!user?.email
//     });

//     const reasons = [
//         "Academic Performance Review",
//         "Departmental Policy Discussion",
//         "Graduation Requirements",
//         "Academic Probation",
//         "Scholarship Consideration",
//         "Research Opportunities",
//         "Departmental Activities",
//         "Special Permission Request",
//         "Curriculum Feedback",
//         "Other Departmental Matters"
//     ];

//     const fetchStudents = async () => {
//         try {
//             const response = await axiosSecure.get("/users");
//             const studentUsers = response.data.filter(user => user.role === "student");
//             setStudents(studentUsers);
//         } catch (err) {
//             console.error("Error fetching students:", err);
//             setError("Failed to load student data");
//             showAlert.error("Error", "Failed to load student data");
//         }
//     };

//     useEffect(() => {
//         fetchStudents(); // Initial fetch
//     }, [axiosSecure]);

//     useEffect(() => {
//         if (studentId && students.length > 0) {
//             setSearchingStudent(true);
//             const foundStudent = students.find(student =>
//                 student.role === "student" &&
//                 student.user_id === studentId
//             );

//             const timer = setTimeout(() => {
//                 if (foundStudent) {
//                     const firstName = foundStudent.first_name || '';
//                     const lastName = foundStudent.last_name || '';
//                     const fullName = [firstName, lastName].filter(name => name && name.trim()).join(' ').trim();

//                     setStudentName(fullName || "Not found");
//                     setStudentData(foundStudent);
//                 } else {
//                     setStudentName("Student not found");
//                     setStudentData(null);
//                 }
//                 setSearchingStudent(false);
//             }, 500);

//             return () => clearTimeout(timer);
//         } else {
//             setStudentName("");
//             setStudentData(null);
//             setSearchingStudent(false);
//         }
//     }, [studentId, students]);

//     // Cancel button disable
//     const hasInput = studentId || selectedReason || requestsTitle || requestsDetails || submitting;

//     const handleSubmit = async (e) => {
//         e.preventDefault();

//         if (!studentId || !selectedReason || !requestsTitle || !requestsDetails) {
//             showAlert.warning("Incomplete Form", "Please fill all required fields");
//             // window.scrollTo({ top: 0, behavior: 'smooth' });
//             return;
//         }

//         try {
//             setSubmitting(true);
//             showAlert.loading();

//             const requestData = {
//                 student_id: studentData?.user_id,
//                 student_name: studentName,
//                 student_email: studentData?.email,
//                 student_phone: studentData?.phone_number,
//                 student_semester: studentData?.semester,
//                 student_department: studentData?.department,
//                 mentor_id: studentData?.mentor_id,
//                 mentor_name: studentData?.mentor_name,
//                 mentor_email: studentData?.mentor_email,
//                 mentor_phone: studentData?.mentor_phone,
//                 mentor_designation: studentData?.mentor_designation,
//                 mentor_department: studentData?.mentor_department,
//                 proctor_id: user?.user_id || user?.id,
//                 proctor_name: `${user?.first_name} ${user?.last_name}`,
//                 proctor_email: user?.email,
//                 proctor_phone: user?.phone_number,
//                 proctor_designation: user?.designation,
//                 query_reason: selectedReason,
//                 query_title: requestsTitle,
//                 query_details: requestsDetails,
//                 status: 'pending'
//             };

//             // console.log("Request data: ", requestData);

//             await axiosSecure.post("/mentor/requests-from-proctor", requestData);
//             showAlert.success("Success!", "Request submitted successfully!");
//             refetchRequests();

//             // Reset form
//             setStudentId("");
//             setSelectedReason("");
//             setRequestsTitle("");
//             setRequestsDetails("");
//             setIsTitleFocused(false);
//             setIsDetailsFocused(false);

//             // window.scrollTo({ top: 0, behavior: 'smooth' });
//         } catch (err) {
//             console.error("Error submitting request:", err);
//             showAlert.error("Error", "Failed to submit request. Please try again.");
//         } finally {
//             setSubmitting(false);
//         }
//     };

//     const toggleRowExpansion = (id) => {
//         setExpandedRow(expandedRow === id ? null : id);
//     };

//     const handleCancel = () => {
//         setStudentId("");
//         setStudentName("");
//         setStudentData(null);
//         setSelectedReason("");
//         setRequestsTitle("");
//         setRequestsDetails("");
//         setIsStudentIdFocused(false);
//         setIsTitleFocused(false);
//         setIsDetailsFocused(false);
//         setError(null);

//         toast.success("Request canceled", {
//             icon: <FaTimesCircle className="text-red-600 text-lg" />
//         });
//     };

//     return (
//         <div className='grid grid-cols-1 lg:grid-cols-4 gap-5'>
//             <Helmet>
//                 <title>Mentor | Request From Proctor Office | Advisor Access | Smart Mentoring System</title>
//             </Helmet>

//             <div className="container mx-auto">
//                 {/* Error */}
//                 {error && (
//                     <motion.div
//                         initial={{ opacity: 0, y: -10 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         className="bg-red-50/80 backdrop-blur-sm border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-l-lg shadow-sm"
//                         role="alert"
//                     >
//                         <div className="flex items-center">
//                             <FiX className="h-5 w-5 mr-2" />
//                             <p className="font-medium">{error}</p>
//                         </div>
//                     </motion.div>
//                 )}

//                 {/* Mentoring Form */}
//                 <motion.div
//                     initial={{ opacity: 0, y: 20 }}
//                     animate={{ opacity: 1, y: 0 }}
//                     transition={{ duration: 0.5 }}
//                     className="bg-white/90 backdrop-blur-sm p-4 rounded-xl customized-shadow"
//                 >
//                     {/* Form Title */}
//                     <h3 className="flex items-center text-lg md:text-xl font-bold text-teal-800 mb-5">
//                         <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
//                             <FiBook className="text-teal-600" />
//                         </span>
//                         Request Mentoring Session
//                     </h3>

//                     <div className="grid grid-cols-1">
//                         <div>
//                             {/* Student ID */}
//                             <div className="mb-6">
//                                 <label className="block font-medium mb-2">
//                                     Student ID <span className="text-red-500">*</span>
//                                 </label>
//                                 <div className="relative">
//                                     <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                         <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                     </div>
//                                     <input
//                                         type="text"
//                                         value={studentId}
//                                         onChange={(e) => setStudentId(e.target.value)}
//                                         onFocus={() => setIsStudentIdFocused(true)}
//                                         onBlur={() => setIsStudentIdFocused(false)}
//                                         className="block w-full pl-[60px] pr-3 py-3 rounded-lg placeholder:text-gray-800 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-100 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                         placeholder={!isStudentIdFocused && studentId === "" ? "Enter student id" : ""}
//                                     />
//                                 </div>
//                                 {searchingStudent ? (
//                                     <motion.div
//                                         initial={{ opacity: 0, height: 0 }}
//                                         animate={{ opacity: 1, height: "auto" }}
//                                         transition={{ duration: 0.3 }}
//                                         className="mt-4 bg-teal-50 p-4 rounded-lg border border-teal-100 customized-shadow italic"
//                                     >
//                                         <div className="flex justify-center items-center text-teal-700">
//                                             <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                             </svg>
//                                             <span>Searching for student...</span>
//                                         </div>
//                                     </motion.div>
//                                 ) : studentId && (
//                                     <motion.div
//                                         initial={{ opacity: 0, height: 0 }}
//                                         animate={{ opacity: 1, height: "auto" }}
//                                         transition={{ duration: 0.3 }}
//                                         className={`mt-4 md:-mb-1 p-3 rounded-lg border customized-shadow ${studentData ? 'bg-teal-50 border-teal-200' : 'bg-red-50 border-red-200 italic'
//                                             }`}
//                                     >
//                                         {studentData ? (
//                                             // Student found - show student and mentor information
//                                             <>
//                                                 <div className="mb-3 pb-1 border-b border-teal-500 italic">
//                                                     <h4 className="font-semibold text-teal-800 text-center">
//                                                         Student Information
//                                                     </h4>
//                                                 </div>
//                                                 <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm font-medium italic break-all">
//                                                     <div>
//                                                         <p className="pb-0.5 text-xs">Name</p>
//                                                         <p className="text-teal-800 font-semibold">{studentName}</p>
//                                                     </div>
//                                                     <div>
//                                                         <p className="pb-0.5 text-xs">Current Semester</p>
//                                                         <p className={`font-semibold ${studentData?.semester ? "text-teal-800" : "text-red-600"}`}>
//                                                             {studentData?.semester || "Not found"}
//                                                         </p>
//                                                     </div>
//                                                     <div>
//                                                         <p className="pb-0.5 text-xs">Email</p>
//                                                         <p className={`font-semibold ${studentData?.email ? "text-teal-800" : "text-red-600"}`}>
//                                                             {studentData?.email || "Not found"}
//                                                         </p>
//                                                     </div>
//                                                 </div>
//                                                 {/* Show warning if critical data is missing */}
//                                                 {(!studentData?.email || !studentData?.semester) && (
//                                                     <div className="md:col-span-3 mt-4 p-2 bg-amber-50 border border-amber-200 rounded-lg italic">
//                                                         <div className="flex items-center text-amber-700">
//                                                             <FiAlertTriangle className="h-4 w-4 mr-2 flex-shrink-0" />
//                                                             <p className="text-sm">
//                                                                 {!studentData?.email || !studentData?.semester
//                                                                     ? "Student information are missing. Please contact the administration."
//                                                                     : "Student information is incomplete."}
//                                                             </p>
//                                                         </div>
//                                                     </div>
//                                                 )}

//                                                 <div className="mb-3 mt-3.5 pb-1 border-b border-teal-500 italic">
//                                                     <h4 className="font-semibold text-teal-800 text-center">
//                                                         Mentor Information
//                                                     </h4>
//                                                 </div>
//                                                 <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm font-medium italic break-all">
//                                                     <div>
//                                                         <p className="pb-0.5 text-xs">Name</p>
//                                                         <p className={`font-semibold ${studentData?.mentor_name ? "text-teal-800" : "text-red-600"}`}>
//                                                             {studentData?.mentor_name || "Not assigned"}
//                                                         </p>
//                                                     </div>
//                                                     <div>
//                                                         <p className="pb-0.5 text-xs">Id</p>
//                                                         <p className={`font-semibold ${studentData?.mentor_id ? "text-teal-800" : "text-red-600"}`}>
//                                                             {studentData?.mentor_id || "Not assigned"}
//                                                         </p>
//                                                     </div>
//                                                     <div>
//                                                         <p className="pb-0.5 text-xs">Email</p>
//                                                         <p className={`font-semibold ${studentData?.mentor_email ? "text-teal-800" : "text-red-600"}`}>
//                                                             {studentData?.mentor_email || "Not assigned"}
//                                                         </p>
//                                                     </div>
//                                                 </div>
//                                                 <div className="italic">
//                                                     <p className="pb-0.5 text-xs font-medium mt-5">Department</p>
//                                                     <p className={`text-sm font-semibold whitespace-normal truncate break-all ${studentData?.department ? "text-teal-800" : "text-red-600"}`}>
//                                                         {studentData?.department || "Not found"}
//                                                     </p>
//                                                 </div>

//                                                 {/* Show warning if critical data is missing */}
//                                                 {(!studentData?.mentor_name || !studentData?.mentor_email || !studentData?.mentor_id) && (
//                                                     <div className="md:col-span-3 mt-4 p-2 bg-amber-50 border border-amber-200 rounded-lg italic">
//                                                         <div className="flex items-center text-amber-700">
//                                                             <FiAlertTriangle className="h-4 w-4 mr-2 flex-shrink-0" />
//                                                             <p className="text-sm">
//                                                                 {!studentData?.mentor_name && !studentData?.mentor_email || !studentData?.mentor_id
//                                                                     ? "Mentor not assigned. Please contact the administration."
//                                                                     : "Mentor information is incomplete."}
//                                                             </p>
//                                                         </div>
//                                                     </div>
//                                                 )}
//                                             </>
//                                         ) : (
//                                             // Student not found - show error message
//                                             <>
//                                                 <div className="mb-2">
//                                                     <h4 className="font-semibold text-red-700 flex justify-center items-center">
//                                                         <FiAlertTriangle className="text-lg mr-2" />
//                                                         Student Not Found
//                                                     </h4>
//                                                 </div>
//                                                 <div className="text-center">
//                                                     <p className="text-sm text-red-600 mt-1">
//                                                         No student found with this ID. Please check the Student ID and try again or please contact the administration.
//                                                     </p>
//                                                 </div>
//                                             </>
//                                         )}
//                                     </motion.div>
//                                 )}
//                             </div>

//                             {/* Requests Reason */}
//                             <div className="mb-6">
//                                 <label className="block font-medium mb-2 ml-1">
//                                     Requests Reason <span className="text-red-500">*</span>
//                                 </label>
//                                 <div onClick={() => setShowReasonDropdown(true)}>
//                                     <DropdownButton
//                                         isOpen={showReasonDropdown}
//                                         onClick={() => { }}
//                                         selectedValue={selectedReason}
//                                         placeholder="Select Requests Reason"
//                                         icon={<FiMessageSquare />}
//                                     />
//                                 </div>
//                                 <DropdownList
//                                     items={reasons}
//                                     isVisible={showReasonDropdown}
//                                     onSelect={(reason) => {
//                                         setSelectedReason(reason);
//                                     }}
//                                     onClose={() => setShowReasonDropdown(false)}
//                                     selectedValue={selectedReason}
//                                     title="Select Requests Reason"
//                                 />
//                             </div>
//                         </div>

//                         {/* Requests Title */}
//                         <div>
//                             {/* Requests Title */}
//                             <div className="mb-6">
//                                 <label className="block font-medium mb-2">
//                                     Requests Title <span className="text-red-500">*</span>
//                                 </label>
//                                 <div className="relative">
//                                     <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                         <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                     </div>
//                                     <input
//                                         type="text"
//                                         value={requestsTitle}
//                                         onChange={(e) => setRequestsTitle(e.target.value)}
//                                         onFocus={() => setIsTitleFocused(true)}
//                                         onBlur={() => setIsTitleFocused(false)}
//                                         className="block w-full pl-14 pr-3 py-3 rounded-lg placeholder:text-gray-800 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-100 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                         placeholder={!isTitleFocused && requestsTitle === "" ? "Enter a title for mentoring request" : ""}
//                                     />
//                                 </div>
//                             </div>

//                             {/* Requests Details */}
//                             <div className="mb-8">
//                                 <label className="block font-medium mb-2">
//                                     Requests Details <span className="text-red-500">*</span>
//                                 </label>
//                                 <div className="relative">
//                                     <div className="absolute top-2 left-3">
//                                         <FiMessageSquare className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                     </div>
//                                     <textarea
//                                         rows={4}
//                                         value={requestsDetails}
//                                         onChange={(e) => setRequestsDetails(e.target.value)}
//                                         onFocus={() => setIsDetailsFocused(true)}
//                                         onBlur={() => setIsDetailsFocused(false)}
//                                         className="block w-full pl-14 pr-3 py-3 rounded-lg placeholder:text-gray-800 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-100 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                         placeholder={!isDetailsFocused && requestsDetails === "" ? "Describe mentoring request in detail" : ""}
//                                     />
//                                 </div>
//                             </div>
//                         </div>
//                     </div>

//                     {/* Submit Button */}
//                     <div className="flex justify-between gap-3">
//                         {hasInput &&
//                             <motion.button
//                                 type="button"
//                                 onClick={handleCancel}
//                                 whileTap={{ scale: 0.98 }}
//                                 className="px-4 py-1.5 bg-gray-200 text-gray-800 font-medium border border-gray-300 rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
//                             >
//                                 Cancel
//                             </motion.button>
//                         }

//                         <motion.button
//                             onClick={handleSubmit}
//                             whileTap={{ scale: 0.99 }}
//                             className="px-4 py-1.5 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
//                             disabled={
//                                 !studentId ||
//                                 !selectedReason ||
//                                 !requestsTitle ||
//                                 !requestsDetails ||
//                                 submitting ||
//                                 (studentId && !studentData)
//                             }
//                         >
//                             {submitting ? (
//                                 <>
//                                     <svg
//                                         className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
//                                         xmlns="http://www.w3.org/2000/svg"
//                                         fill="none"
//                                         viewBox="0 0 24 24"
//                                     >
//                                         <circle
//                                             className="opacity-25"
//                                             cx="12"
//                                             cy="12"
//                                             r="10"
//                                             stroke="currentColor"
//                                             strokeWidth="4"
//                                         ></circle>
//                                         <path
//                                             className="opacity-75"
//                                             fill="currentColor"
//                                             d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
//                                         ></path>
//                                     </svg>
//                                     Processing...
//                                 </>
//                             ) : (
//                                 <>
//                                     <FiSend className="mr-2" />
//                                     Submit Request
//                                 </>
//                             )}
//                         </motion.button>
//                     </div>
//                 </motion.div>
//             </div>

//             {/* Table Section */}
//             <div className="lg:col-span-3 bg-white rounded-xl customized-shadow p-4 self-start sticky top-20">
//                 <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                     <div className="flex items-center gap-3">
//                         <div className="h-7 w-1 bg-teal-800 rounded-full"></div>
//                         <h3 className="text-lg md:text-xl text-teal-800 font-bold">
//                             List of Requests
//                         </h3>
//                     </div>

//                     {/* Search Box */}
//                     <div className="w-full md:max-w-xs">
//                         <div className="relative w-full">
//                             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                 <FaSearch className="text-gray-600" />
//                             </div>
//                             <input
//                                 type="text"
//                                 placeholder="Search by ID or requests title"
//                                 className="w-full pl-9 pr-2 py-2 bg-gray-50 border border-gray-500 rounded-lg placeholder:text-black focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
//                                 value={searchTerm}
//                                 onChange={(e) => setSearchTerm(e.target.value)}
//                             />
//                             {/* {searchTerm && (
//                                 <button
//                                     onClick={() => setSearchTerm("")}
//                                     className="absolute inset-y-0 right-0 pr-3 flex items-center"
//                                 >
//                                     <FaTimes className="text-gray-600" />
//                                 </button>
//                             )} */}
//                         </div>
//                     </div>
//                 </div>

//                 {isLoadingRequests ? (
//                     <div className="flex justify-center items-center py-40">
//                         <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
//                     </div>
//                 ) : requests.length === 0 ? (
//                     <div className="text-center py-5">
//                         <svg className="mx-auto h-12 w-12 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
//                         </svg>
//                         <h4 className="mt-2 text-lg font-medium">
//                             {searchTerm
//                                 ? "No requests match your search"
//                                 : "No requests submitted yet"}
//                         </h4>
//                         <p className="mt-1">
//                             {searchTerm
//                                 ? "Try adjusting your search"
//                                 : "Submit a new request to get started"}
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
//                         <div className="max-h-[60vh] overflow-y-auto">
//                             <table className="min-w-full text-sm border">
//                                 <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase whitespace-nowrap tracking-wider sticky top-0 z-10">
//                                     <tr>
//                                         <th className="px-6 py-3">SL</th>
//                                         <th className="px-6 py-3">Student ID</th>
//                                         <th className="px-6 py-3">Semester</th>
//                                         <th className="px-6 py-3">Request Title</th>
//                                         <th className="px-6 py-3">Reason</th>
//                                         <th className="px-6 py-3">Date</th>
//                                     </tr>
//                                 </thead>
//                                 <tbody className="divide-y divide-gray-200">
//                                     {requests.map((request, index) => (
//                                         <React.Fragment key={request.id}>
//                                             <tr
//                                                 className={`cursor-pointer transition-colors duration-200 whitespace-nowrap ${expandedRow === request.id
//                                                     ? 'bg-teal-50'
//                                                     : 'bg-white hover:bg-teal-50'
//                                                     }`}
//                                                 onClick={() => toggleRowExpansion(request.id)}
//                                             >
//                                                 <td className={`px-6 py-2.5 ${expandedRow === request.id ? 'border-l-4 border-teal-700' : ''
//                                                     }`}>{index + 1}</td>
//                                                 <td className="px-6 py-2.5 text-teal-800 font-semibold">{request.student_id}</td>
//                                                 <td className="px-6 py-2.5">{request.student_semester}</td>
//                                                 <td className="px-6 py-2.5 max-w-20 truncate">{request.query_title}</td>
//                                                 <td className="px-6 py-2.5 max-w-20 truncate">{request.query_reason}</td>
//                                                 <td className="px-6 py-2.5">
//                                                     {format(new Date(request.created_at), 'MMMM d, yyyy')}
//                                                 </td>
//                                             </tr>

//                                             {expandedRow === request.id && (
//                                                 <tr className="bg-teal-50">
//                                                     {/* Content for large screens */}
//                                                     <td colSpan="6" className="px-3 py-3 border hidden md:table-cell">
//                                                         <motion.div
//                                                             initial={{ opacity: 0, height: 0 }}
//                                                             animate={{ opacity: 1, height: 'auto' }}
//                                                             exit={{ opacity: 0, height: 0 }}
//                                                             transition={{ duration: 0.2 }}
//                                                             className="overflow-hidden"
//                                                         >
//                                                             <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
//                                                                     <div className="space-y-1.5">
//                                                                         <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
//                                                                         <p><span className="font-semibold">ID:</span> {request.student_id}</p>
//                                                                         <p><span className="font-semibold">Name:</span> {request.student_name}</p>
//                                                                         <p><span className="font-semibold">Email:</span> {request.student_email}</p>
//                                                                         <p><span className="font-semibold">Semester:</span> {request.student_semester}</p>
//                                                                         <p><span className="font-semibold">Department:</span> {request.student_department}</p>
//                                                                     </div>
//                                                                     <div className="space-y-1.5">
//                                                                         <h4 className="font-bold text-teal-800 mb-1">Mentor Details:</h4>
//                                                                         <p><span className="font-semibold">ID:</span> {request.mentor_id}</p>
//                                                                         <p><span className="font-semibold">Name:</span> {request.mentor_name}</p>
//                                                                         <p><span className="font-semibold">Designation:</span> {request.mentor_designation}</p>
//                                                                         <p><span className="font-semibold">Email:</span> {request.mentor_email}</p>
//                                                                         <p><span className="font-semibold">Phone:</span> {request.mentor_phone}</p>
//                                                                         <p><span className="font-semibold">Department:</span> {request.mentor_department}</p>
//                                                                     </div>
//                                                                     <div className="space-y-1.5">
//                                                                         <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
//                                                                         <p><span className="font-semibold">Request Title:</span> {request.query_title}</p>
//                                                                         <p><span className="font-semibold">Request Reason:</span> {request.query_reason}</p>
//                                                                         <p><span className="font-semibold">Submitted Date:</span> {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}</p>
//                                                                         <p className="mt-2"><span className="font-semibold">Details:</span></p>
//                                                                         <p className="bg-teal-100 shadow p-2 rounded">{request.query_details}</p>
//                                                                     </div>
//                                                                 </div>
//                                                             </div>
//                                                         </motion.div>
//                                                     </td>

//                                                     {/* Content for small screens */}
//                                                     <td colSpan="4" className="px-3 py-3 border table-cell sm:hidden">
//                                                         <motion.div
//                                                             initial={{ opacity: 0, height: 0 }}
//                                                             animate={{ opacity: 1, height: 'auto' }}
//                                                             exit={{ opacity: 0, height: 0 }}
//                                                             transition={{ duration: 0.2 }}
//                                                             className="overflow-hidden"
//                                                         >
//                                                             <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                 <div className="grid grid-cols-1 gap-4">
//                                                                     <div className="space-y-1.5">
//                                                                         <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
//                                                                         <p><span className="font-semibold">ID:</span> {request.student_id}</p>
//                                                                         <p><span className="font-semibold">Name:</span> {request.student_name}</p>
//                                                                         <p><span className="font-semibold">Email:</span> {request.student_email}</p>
//                                                                         <p><span className="font-semibold">Semester:</span> {request.student_semester}</p>
//                                                                         <p><span className="font-semibold">Department:</span> {request.student_department}</p>
//                                                                     </div>
//                                                                     <div className="space-y-1.5">
//                                                                         <h4 className="font-bold text-teal-800 mb-1">Mentor Details:</h4>
//                                                                         <p><span className="font-semibold">ID:</span> {request.mentor_id}</p>
//                                                                         <p><span className="font-semibold">Name:</span> {request.mentor_name}</p>
//                                                                         <p><span className="font-semibold">Email:</span> {request.mentor_email}</p>
//                                                                         <p><span className="font-semibold">Phone:</span> {request.mentor_phone}</p>
//                                                                     </div>
//                                                                     <div className="space-y-1.5">
//                                                                         <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
//                                                                         <p><span className="font-semibold">Request Title:</span> {request.query_title}</p>
//                                                                         <p><span className="font-semibold">Request Reason:</span> {request.query_reason}</p>
//                                                                         <p><span className="font-semibold">Submitted Date:</span> {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}</p>
//                                                                         <p className="mt-2"><span className="font-semibold">Details:</span></p>
//                                                                         <p className="bg-teal-100 shadow p-2 rounded">{request.query_details}</p>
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

// export default Mentor;