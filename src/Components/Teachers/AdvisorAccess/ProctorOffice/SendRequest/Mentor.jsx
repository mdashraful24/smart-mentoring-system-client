import { Helmet } from "react-helmet-async";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FiX, FiUser, FiBook, FiMessageSquare, FiSend, FiAlertTriangle } from "react-icons/fi";
import Swal from "sweetalert2";
import useAuth from "../../../../../Hooks/useAuth";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import DropdownButton from "../../../Counselling/DropdownButton";
import DropdownList from "../../../Counselling/DropdownList";
import { FaSearch, FaTimes, FaTimesCircle } from "react-icons/fa";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { showAlert } from "../../../../../Utilities/alertConfig";

// Customize showAlert configuration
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
            // window.scrollTo({ top: 0, behavior: 'smooth' });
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

            // console.log("Request data: ", requestData);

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

            // window.scrollTo({ top: 0, behavior: 'smooth' });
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
                                        <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm" />
                                    </div>
                                    <input
                                        type="text"
                                        value={studentId}
                                        onChange={(e) => setStudentId(e.target.value)}
                                        onFocus={() => setIsStudentIdFocused(true)}
                                        onBlur={() => setIsStudentIdFocused(false)}
                                        className="block w-full pl-[60px] pr-3 py-3 rounded-lg placeholder:text-gray-500 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        placeholder={!isStudentIdFocused && studentId === "" ? "Enter Student ID" : ""}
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
                                        className={`mt-4 md:-mb-1 p-4 rounded-lg border customized-shadow ${studentData ? 'bg-teal-50 border-teal-200' : 'bg-red-50 border-red-200 italic'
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
                                        <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm" />
                                    </div>
                                    <input
                                        type="text"
                                        value={requestsTitle}
                                        onChange={(e) => setRequestsTitle(e.target.value)}
                                        onFocus={() => setIsTitleFocused(true)}
                                        onBlur={() => setIsTitleFocused(false)}
                                        className="block w-full pl-14 pr-3 py-3 rounded-lg placeholder:text-gray-500 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        placeholder={!isTitleFocused && requestsTitle === "" ? "Enter a title for Mentoring Request" : ""}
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
                                        <FiMessageSquare className="h-9 w-9 text-teal-600 mr-5 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm" />
                                    </div>
                                    <textarea
                                        rows={4}
                                        value={requestsDetails}
                                        onChange={(e) => setRequestsDetails(e.target.value)}
                                        onFocus={() => setIsDetailsFocused(true)}
                                        onBlur={() => setIsDetailsFocused(false)}
                                        className="block w-full pl-14 pr-3 py-3 rounded-lg placeholder:text-gray-500 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        placeholder={!isDetailsFocused && requestsDetails === "" ? "Describe mentoring request in detail" : ""}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-between gap-3 mt-3">
                        {hasInput &&
                            <motion.button
                                type="button"
                                onClick={handleCancel}
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </motion.button>
                        }

                        <motion.button
                            onClick={handleSubmit}
                            whileTap={{ scale: 0.99 }}
                            className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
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
            <div className="lg:col-span-3 bg-white rounded-xl customized-shadow p-4 self-start sticky top-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                    <div className="flex items-center gap-3">
                        <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                        <h3 className="text-lg md:text-xl text-teal-800 font-bold">
                            Request List
                        </h3>
                    </div>

                    {/* Search Box */}
                    <div className="w-full md:w-5/12 lg:w-3/12">
                        <div className="relative w-full">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FaSearch className="text-gray-500" />
                            </div>
                            <input
                                type="text"
                                placeholder="Search by ID or requests Title"
                                className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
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

                {isLoadingRequests ? (
                    <div className="flex justify-center items-center py-40">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                    </div>
                ) : requests.length === 0 ? (
                    <div className="text-center py-5">
                        <svg className="mx-auto h-12 w-12 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <h4 className="mt-2 text-lg font-medium text-gray-900">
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
                                className="mt-4 px-4 py-2 bg-teal-800 text-white rounded-lg hover:bg-teal-700"
                            >
                                Clear Search
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <div className="max-h-[500px] overflow-y-auto">
                            <table className="min-w-full text-sm border border-gray-200 whitespace-nowrap">
                                <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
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
                                    {requests.map((request, index) => (
                                        <React.Fragment key={request.id}>
                                            <tr
                                                className={`cursor-pointer transition-colors duration-200 ${expandedRow === request.id
                                                    ? 'bg-teal-50'
                                                    : 'bg-white hover:bg-teal-50'
                                                    }`}
                                                onClick={() => toggleRowExpansion(request.id)}
                                            >
                                                <td className={`px-6 py-2.5 ${expandedRow === request.id ? 'border-l-4 border-teal-700' : ''
                                                    }`}>{index + 1}</td>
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

                                            {expandedRow === request.id && (
                                                <tr className="bg-teal-50">
                                                    {/* Content for large screens */}
                                                    <td colSpan="6" className="px-3 py-3 border hidden md:table-cell">
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            exit={{ opacity: 0, height: 0 }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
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

                                                    {/* Content for small screens */}
                                                    <td colSpan="4" className="px-3 py-3 border table-cell sm:hidden">
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            exit={{ opacity: 0, height: 0 }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                <div className="grid grid-cols-1 gap-4">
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
                                                                        <p><span className="font-semibold">Email:</span> {request.mentor_email}</p>
                                                                        <p><span className="font-semibold">Phone:</span> {request.mentor_phone}</p>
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
                )}
            </div>
        </div>
    );
};

export default Mentor;
