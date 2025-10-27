import { Helmet } from "react-helmet-async";
import { useParams } from "react-router-dom";
import { FiUser, FiBook, FiSend, FiChevronDown, FiFile } from "react-icons/fi";
import { FaSearch, FaTimes, FaPaperclip, FaEye, FaDownload } from "react-icons/fa";
import React, { useState, useRef, useEffect } from "react";
import { GiCheckMark } from "react-icons/gi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";

const MeetingWithCourseTeacher = () => {
    const { studentId } = useParams();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewFile, setPreviewFile] = useState(null);
    const fileInputRef = useRef(null);
    const [expandedRow, setExpandedRow] = useState(null);
    const [selectedTeacher, setSelectedTeacher] = useState(null);
    const [isSmallScreen, setIsSmallScreen] = useState(false);

    // Check screen size on mount and resize
    useEffect(() => {
        const checkScreenSize = () => {
            setIsSmallScreen(window.innerWidth < 768);
        };

        checkScreenSize();
        window.addEventListener('resize', checkScreenSize);

        return () => window.removeEventListener('resize', checkScreenSize);
    }, []);

    // React Hook Form initialization
    const {
        register,
        handleSubmit,
        setValue,
        watch,
        reset,
        formState: { errors },
    } = useForm({
        defaultValues: {
            semester: '',
            reason: '',
            remarks: '',
            title: ''
        }
    });

    const [dropdownOpen, setDropdownOpen] = useState({
        semester: false,
        reason: false,
        teacher: false
    });

    const dropdownRefs = {
        semester: useRef(null),
        reason: useRef(null),
        teacher: useRef(null)
    };

    // Helper function to format names safely
    const formatName = (person) => {
        if (!person) return "Not found";

        const firstName = person.first_name || '';
        const lastName = person.last_name || '';

        // Filter out empty strings and join with space
        return [firstName, lastName]
            .filter(name => name && name.trim())
            .join(' ')
            .trim() || "Not found";
    };

    // Handle click outside dropdown
    useEffect(() => {
        const handleClickOutside = (event) => {
            Object.keys(dropdownRefs).forEach(key => {
                if (dropdownRefs[key].current && !dropdownRefs[key].current.contains(event.target)) {
                    setDropdownOpen(prev => ({ ...prev, [key]: false }));
                }
            });
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [watch]);

    // Fetch student data using studentId from params
    const { data: studentData, isLoading: studentLoading } = useQuery({
        queryKey: ['studentData', studentId],
        queryFn: async () => {
            const response = await axiosSecure.get(`/users/by-user-id/${studentId}`);
            return response.data;
        },
        enabled: !!studentId
    });

    // Fetch course teachers data based on student's department
    const { data: teachers = [], isLoading: teachersLoading } = useQuery({
        queryKey: ['courseTeachers', studentData?.department],
        queryFn: async () => {
            const response = await axiosSecure.get('/users/teachers');
            return response.data;
        },
        enabled: !!studentData?.department
    });

    const currentYear = new Date().getFullYear();
    const semesterOptions = [
        `Fall ${currentYear + 1}`,
        `Summer ${currentYear + 1}`,
        `Spring ${currentYear + 1}`,
        `Fall ${currentYear}`,
        `Summer ${currentYear}`,
        `Spring ${currentYear}`,
    ];

    const reasonOptions = [
        "Course Consultation",
        "Academic Advice",
        "Research Collaboration",
        "Grade Discussion",
        "Course Material",
        "Other Academic Matter"
    ];

    // Handle file download
    const handleDownloadFile = async (meetingId, fileName) => {
        try {
            const response = await axiosSecure.get(
                `/teacher-meetings/${meetingId}/file`,
                {
                    responseType: 'blob'
                }
            );

            const blob = new Blob([response.data], {
                type: response.headers['content-type']
            });

            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName || 'meeting_attachment';
            document.body.appendChild(a);
            a.click();

            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Error downloading file:', error);
            Swal.fire({
                title: 'Download Failed!',
                text: 'Could not download the file. Please try again later.',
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
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                                bg-red-600 text-white font-medium py-2 px-4 rounded-md
                                shadow-md hover:shadow-lg transition-all duration-300
                            `,
                }
            });
        }
    };

    // Fetch meetings data for the specific student
    const { data: meetings = [], isLoading: meetingsLoading, isError } = useQuery({
        queryKey: ['teacherMeetings', studentId],
        queryFn: async () => {
            const response = await axiosSecure.get(`/teacher-meetings/student/${studentId}`);
            return response.data;
        },
        enabled: !!studentId,
        refetchOnWindowFocus: false,
    });

    // Filter meetings based on search term
    const filteredMeetings = meetings.filter(meeting => {
        return searchTerm === "" ||
            meeting.semester.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.title.toLowerCase().includes(searchTerm.toLowerCase());
    });

    // Handle dropdown selection
    const handleSelect = (field, value) => {
        setValue(field, value, { shouldValidate: true });
        setDropdownOpen(prev => ({ ...prev, [field]: false }));
    };

    // Handle teacher selection
    const handleTeacherSelect = (teacher) => {
        setSelectedTeacher(teacher);
        setDropdownOpen(prev => ({ ...prev, teacher: false }));
    };

    // Toggle dropdown
    const toggleDropdown = (field) => {
        setDropdownOpen(prev => ({
            ...prev,
            [field]: !prev[field]
        }));
    };

    // Handle file selection
    const handleFileChange = (event) => {
        const file = event.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                Swal.fire({
                    title: 'File too large',
                    text: "Please select a file smaller than 5MB",
                    icon: 'warning',
                    iconColor: '#d97706',
                    confirmButtonText: 'OK',
                    backdrop: `
                            url("/images/confetti-teal.svg")
                            rgba(251,191,36,0.1)
                            no-repeat
                            center top
                        `,
                    customClass: {
                        popup: 'rounded-xl shadow-xl border border-white/30',
                        icon: 'scale-90 md:scale-100',
                        title: 'text-xl md:text-2xl font-bold text-amber-600',
                        htmlContainer: 'text-base',
                        confirmButton: `
                                    bg-amber-600 text-white font-medium py-2 px-4 rounded-md
                                    shadow-md hover:shadow-lg transition-all duration-300
                                `,
                    }
                });
                return;
            }
            setSelectedFile(file);
        }
    };

    // Remove selected file
    const removeFile = () => {
        setSelectedFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // Format file size
    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        const size = (bytes / Math.pow(k, i)).toFixed(1);
        return `${size} ${sizes[i]}`;
    };

    // Handle form cancel
    const handleFormCancel = () => {
        reset();
        setSelectedFile(null);
        setSelectedTeacher(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // Form submission handler
    const onSubmit = async (data) => {
        if (!selectedTeacher) {
            Swal.fire({
                title: 'Teacher Required!',
                text: "Please select a teacher to schedule the meeting.",
                icon: 'warning',
                iconColor: '#d97706',
                confirmButtonText: 'OK',
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    title: 'text-xl md:text-2xl font-bold text-amber-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                            bg-amber-600 text-white font-medium py-2 px-4 rounded-md
                            shadow-md hover:shadow-lg transition-all duration-300
                        `,
                }
            });
            return;
        }

        if (!studentData) {
            Swal.fire({
                title: 'Student Data Missing!',
                text: "Student information not found. Please try again.",
                icon: 'error',
                iconColor: '#d33',
                confirmButtonText: 'OK',
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                            bg-red-600 text-white font-medium py-2 px-4 rounded-md
                            shadow-md hover:shadow-lg transition-all duration-300
                        `,
                }
            });
            return;
        }

        setIsSubmitting(true);

        Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Scheduling<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
            html: 'Please wait while we scheduled meeting and mail sent to teacher',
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
            const formData = new FormData();
            formData.append('title', data.title);
            formData.append('semester', data.semester);
            formData.append('reason', data.reason);
            formData.append('remarks', data.remarks);
            formData.append('teacherId', selectedTeacher.user_id);
            formData.append('teacherEmail', selectedTeacher.email);
            formData.append('teacherName', formatName(selectedTeacher));

            // Add student information from studentData
            formData.append('studentId', studentId);
            formData.append('studentName', formatName(studentData));
            formData.append('studentEmail', studentData?.email || '');
            formData.append('studentPhone', studentData?.phone_number || '');
            formData.append('studentDepartment', studentData?.department || '');
            formData.append('studentSemester', studentData?.semester || '');

            if (selectedFile) {
                formData.append('file', selectedFile);
            }

            const response = await axiosSecure.post('/teacher-meetings', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            Swal.fire({
                title: "Success!",
                text: "Meeting scheduled successfully and mail sent to teacher!",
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
                    title: 'text-xl md:text-2xl font-bold text-teal-600',
                    htmlContainer: 'text-base',
                }
            });

            queryClient.invalidateQueries(['teacherMeetings', studentId]);
            handleFormCancel();
        } catch (error) {
            console.error("Error scheduling meeting:", error);
            Swal.fire({
                title: 'Error!',
                text: error.response?.data?.error || "Failed to schedule meeting",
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
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                                bg-red-600 text-white font-medium py-2 px-4 rounded-md
                                shadow-md hover:shadow-lg transition-all duration-300
                            `,
                }
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Watch form values for dropdown display
    const formValues = watch();

    const toggleRowExpansion = (id, e) => {
        setExpandedRow(expandedRow === id ? null : id);
    };

    return (
        <div className='pt-16 pb-8 min-h-screen'>
            <Helmet>
                <title>Meeting With Course Teacher | Student Monitoring | Advisor Access | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Meeting With Course Teacher
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 px-3">
                {/* Form Section */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30"
                >
                    {/* Form Title */}
                    <h3 className="text-lg md:text-xl font-bold text-teal-800 mb-5 flex items-center">
                        <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
                            <FiBook className="text-teal-600" />
                        </span>
                        Schedule Meeting with Teacher
                    </h3>

                    {/* Student Info */}
                    {studentLoading ? (
                        <div className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5">
                            <div className="flex justify-center items-center py-4">
                                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-teal-700"></div>
                                <span className="ml-2 text-teal-700">Loading student data...</span>
                            </div>
                        </div>
                    ) : studentData ? (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            transition={{ duration: 0.3 }}
                            className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5 italic break-all"
                        >
                            <div className="mb-3 pb-2 border-b border-teal-500">
                                <h4 className="font-semibold text-teal-800 flex items-center">
                                    <FiUser className="text-2xl text-teal-600 mr-2 bg-teal-100/90 p-1 rounded-md backdrop-blur-sm" />
                                    Student Information
                                </h4>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm font-medium italic break-all">
                                <div>
                                    <p className="text-xs pb-0.5">Name</p>
                                    <p className="text-teal-800 font-semibold">{formatName(studentData)}</p>
                                </div>
                                <div>
                                    <p className="text-xs pb-0.5">ID</p>
                                    <p className={`font-semibold ${studentData?.user_id ? "text-teal-800" : "text-red-600"}`}>
                                        {studentData?.user_id || "Not found"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs pb-0.5">Current Semester</p>
                                    <p className={`font-semibold ${studentData?.semester ? "text-teal-800" : "text-red-600"}`}>
                                        {studentData?.semester || "Not found"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs pb-0.5">Email</p>
                                    <p className={`font-semibold ${studentData?.email ? "text-teal-800" : "text-red-600"}`}>
                                        {studentData?.email || "Not found"}
                                    </p>
                                </div>
                                <div className="md:col-span-2">
                                    <p className="text-xs pb-0.5">Department</p>
                                    <p className={`font-semibold ${studentData?.department ? "text-teal-800" : "text-red-600"}`}>
                                        {studentData?.department || "Not found"}
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            transition={{ duration: 0.3 }}
                            className="mt-4 bg-red-50 p-4 rounded-xl border border-red-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5"
                        >
                            <div className="text-center text-red-600">
                                <FiUser className="mx-auto h-8 w-8 mb-2" />
                                <p className="font-semibold">Student not found</p>
                                <p className="text-sm">Student ID: {studentId}</p>
                            </div>
                        </motion.div>
                    )}

                    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-5">
                        {/* Teacher Selection */}
                        <div>
                            <label className="block font-medium mb-2">
                                Select Teacher <span className="text-red-500">*</span>
                            </label>
                            <div className="relative" ref={dropdownRefs.teacher}>
                                <button
                                    type="button"
                                    onClick={() => toggleDropdown('teacher')}
                                    className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                    disabled={!studentData}
                                >
                                    <div className="flex items-center">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                        </div>
                                        <span className="truncate capitalize pl-12">
                                            {selectedTeacher ?
                                                formatName(selectedTeacher) :
                                                <span className="text-gray-600">Select Teacher</span>
                                            }
                                        </span>
                                    </div>
                                    <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.teacher ? 'transform rotate-180' : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {dropdownOpen.teacher && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 10 }}
                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                            className="absolute z-20 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto mt-1"
                                        >
                                            {teachersLoading ? (
                                                <div className="px-4 py-3 text-center">
                                                    Loading teachers...
                                                </div>
                                            ) : teachers.length > 0 ? (
                                                teachers.map((teacher) => (
                                                    <div
                                                        key={teacher.user_id}
                                                        onClick={() => handleTeacherSelect(teacher)}
                                                        className={`px-4 py-3 hover:bg-teal-50 cursor-pointer border-b border-gray-100 last:border-b-0 ${selectedTeacher?.user_id === teacher.user_id ? 'bg-teal-50' : ''
                                                            }`}
                                                    >
                                                        <div className="flex justify-between items-center">
                                                            <div className="flex-1">
                                                                <div className="font-medium">
                                                                    {formatName(teacher)}
                                                                </div>
                                                                <div className="text-sm mt-1">
                                                                    <p>Department: {teacher.department || 'Not specified'}</p>
                                                                    <p>Designation: {teacher.designation || 'Not specified'}</p>
                                                                    <p className="truncate">Email: {teacher.email || 'Not specified'}</p>
                                                                </div>
                                                            </div>
                                                            {selectedTeacher?.user_id === teacher.user_id && (
                                                                <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] ml-2">
                                                                    <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="px-4 py-3 text-center">
                                                    No teachers available
                                                </div>
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* Title Field */}
                        <div>
                            <label className="block font-medium mb-2">
                                Meeting Title <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    {...register("title", { required: true })}
                                    className="block w-full pl-3 pr-3 py-3 rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                    placeholder="Enter meeting title"
                                    required
                                    disabled={!studentData}
                                />
                            </div>
                        </div>

                        {/* Reason Selection */}
                        <div>
                            <label className="block font-medium mb-2">
                                Reason for Meeting <span className="text-red-500">*</span>
                            </label>
                            <div className="relative" ref={dropdownRefs.reason}>
                                <button
                                    type="button"
                                    onClick={() => toggleDropdown('reason')}
                                    className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                    disabled={!studentData}
                                >
                                    <div className="flex items-center">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                        </div>
                                        <span className="truncate capitalize pl-12">
                                            {formValues.reason || <span className="text-gray-600">Select Reason</span>}
                                        </span>
                                    </div>
                                    <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.reason ? 'transform rotate-180' : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {dropdownOpen.reason && (
                                        <motion.div
                                            initial={{ opacity: 0, x: 10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 10 }}
                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                            className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto">
                                            {reasonOptions.length > 0 ? (
                                                reasonOptions.map((option) => (
                                                    <div
                                                        key={option}
                                                        onClick={() => handleSelect('reason', option)}
                                                        className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${formValues.reason === option ? 'bg-teal-50' : ''}`}
                                                    >
                                                        <div className="flex justify-between items-center">
                                                            <span>
                                                                {option}
                                                            </span>
                                                            {formValues.reason === option && (
                                                                <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                    <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="px-4 py-2 text-gray-500">No reasons available</div>
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* Remarks Field */}
                        <div>
                            <label className="block font-medium mb-2">
                                Remarks/Comments <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                {...register("remarks", { required: true })}
                                rows={4}
                                className="block w-full px-3 py-3 rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                placeholder="Enter remarks or comments"
                                required
                                disabled={!studentData}
                            />
                        </div>

                        {/* File Upload Field */}
                        <div>
                            <label className="block font-medium mb-2">
                                Attach File (Optional)
                            </label>
                            <div className="relative">
                                <label className={`flex flex-row justify-start w-full p-2 border-2 border-dashed border-gray-500 rounded-lg cursor-pointer hover:border-teal-500 transition-colors duration-300 ${!studentData ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                    <div className="flex items-center justify-start gap-3">
                                        <FiFile className="h-6 w-6 text-teal-700 mb-2" />
                                        <div className="text-xs font-medium italic space-y-1">
                                            <p>
                                                {selectedFile ? (
                                                    <span className="text-teal-800">{selectedFile.name}</span>
                                                ) : (
                                                    <span>Click to upload file</span>
                                                )}
                                            </p>
                                            <p>
                                                {selectedFile ? (
                                                    formatFileSize(selectedFile.size)
                                                ) : (
                                                    <span>PDF, DOC, DOCX, JPG, PNG (max 5MB)</span>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileChange}
                                        className="hidden"
                                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                        disabled={!studentData}
                                    />
                                </label>
                                {selectedFile && (
                                    <div className="flex justify-between items-center mt-2 space-x-2 text-sm">
                                        <button
                                            type="button"
                                            onClick={removeFile}
                                            className="flex items-center text-red-600 hover:text-red-700"
                                        >
                                            <FaTimes className="mr-1" /> Remove
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPreviewFile(selectedFile)}
                                            className="flex items-center text-teal-700 hover:text-teal-800"
                                        >
                                            <FaEye className="mr-1" /> Preview
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Form Buttons */}
                        <div className="flex justify-between gap-3 mt-3">
                            <motion.button
                                type="button"
                                onClick={handleFormCancel}
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-2 bg-gray-200 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center"
                                disabled={!studentData}
                            >
                                Cancel
                            </motion.button>

                            <motion.button
                                type="submit"
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                                disabled={!studentData || !selectedTeacher || !formValues.title || !formValues.reason || !formValues.remarks || !formValues.semester || isSubmitting}
                            >
                                {isSubmitting ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Scheduling...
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

                {/* Table Section */}
                <div className="lg:col-span-3 bg-white rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30 p-4 self-start sticky top-20">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                            <h3 className="text-xl font-bold text-teal-800">
                                Meeting List with Course Teacher
                            </h3>
                        </div>

                        {/* Search Box */}
                        <div className="w-full md:w-5/12 lg:w-3/12">
                            <div className="relative w-full">
                                <div className="absolute left-3 top-3 flex items-center cursor-pointer">
                                    <FaSearch className="text-gray-500" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search by semester or reason..."
                                    className="w-full pl-10 pr-3 py-2 border border-gray-500 rounded-lg bg-gray-50 placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    {meetingsLoading ? (
                        <div className="flex justify-center items-center h-96">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                        </div>
                    ) : isError ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium">Failed to load meetings</h4>
                            <p className="mt-1">Please try again later</p>
                        </div>
                    ) : filteredMeetings.length === 0 ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-teal-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium">
                                {searchTerm
                                    ? "No meetings match your search"
                                    : "No meetings scheduled"}
                            </h4>
                            <p className="mt-1">
                                {searchTerm
                                    ? "Try adjusting your search"
                                    : "Schedule a new meeting to get started"}
                            </p>
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm("")}
                                    className="mt-4 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br focus:ring-1 focus:outline-none focus:ring-teal-300 dark:focus:ring-teal-800 font-medium rounded-lg text-sm px-4 py-2 text-center"
                                >
                                    Clear Search
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-y-auto">
                            <div className="max-h-[630px] overflow-y-auto">
                                <table className="min-w-full text-sm border border-gray-200">
                                    <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
                                        <tr>
                                            <th className="px-6 py-3">SL</th>
                                            <th className="px-6 py-3">Teacher</th>
                                            <th className="px-6 py-3">Semester</th>
                                            <th className="px-6 py-3">Title</th>
                                            <th className="px-6 py-3">Reason</th>
                                            <th className="px-6 py-3">Remarks</th>
                                            <th className="px-6 py-3">Attachment</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {filteredMeetings.map((meeting, index) => (
                                            <React.Fragment key={meeting.id}>
                                                <tr
                                                    key={meeting.id}
                                                    className={`cursor-pointer transition-colors duration-200 ${expandedRow === meeting.id
                                                        ? 'bg-teal-50'
                                                        : 'bg-white hover:bg-teal-50'
                                                        }`}
                                                    onClick={(e) => toggleRowExpansion(meeting.id, e)}
                                                >
                                                    <td className={`px-6 py-3 whitespace-nowrap ${expandedRow === meeting.id ? 'border-l-4 border-teal-500' : ''
                                                        }`}>{index + 1}</td>
                                                    <td className="px-6 py-3 whitespace-nowrap">{meeting.teacherName}</td>
                                                    <td className="px-6 py-3 whitespace-nowrap">{meeting.semester}</td>
                                                    <td className="px-6 py-3 whitespace-nowrap">{meeting.title}</td>
                                                    <td className="px-6 py-3 whitespace-nowrap">{meeting.reason}</td>
                                                    <td className="px-6 py-3">
                                                        {meeting.remarks ? (
                                                            <span className="line-clamp-1">{meeting.remarks}</span>
                                                        ) : '-'}
                                                    </td>
                                                    <td className="px-6 py-3">
                                                        {meeting.file_name ? (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDownloadFile(meeting.id, meeting.file_name);
                                                                }}
                                                                className="text-teal-600 hover:text-teal-800 flex items-center gap-1"
                                                            >
                                                                <FaDownload />
                                                                <span className="font-semibold">Download</span>
                                                            </button>
                                                        ) : 'N/A'}
                                                    </td>
                                                </tr>

                                                {expandedRow === meeting.id && (
                                                    <tr className="bg-teal-50">
                                                        <td
                                                            colSpan={isSmallScreen ? "3" : "6"}
                                                            className="px-3 py-3 border"
                                                        >
                                                            <motion.div
                                                                initial={{ opacity: 0, height: 0 }}
                                                                animate={{ opacity: 1, height: 'auto' }}
                                                                exit={{ opacity: 0, height: 0 }}
                                                                transition={{ duration: 0.2 }}
                                                                className="overflow-hidden"
                                                            >
                                                                <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                    <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
                                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                        <div className="space-y-1.5">
                                                                            <p><span className="font-semibold">Teacher:</span> {meeting.teacherName}</p>
                                                                            <p><span className="font-semibold">Teacher Email:</span> {meeting.teacherEmail}</p>
                                                                            <p><span className="font-semibold">Semester:</span> {meeting.semester}</p>
                                                                            <p><span className="font-semibold">Title:</span> {meeting.title}</p>
                                                                            <p><span className="font-semibold">Reason:</span> {meeting.reason}</p>
                                                                            <p><span className="font-semibold">Date:</span> {format(new Date(meeting.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
                                                                        </div>
                                                                        <div>
                                                                            <div>
                                                                                <h4 className="font-bold text-teal-800 mb-1">Full Remarks:</h4>
                                                                                <p className="whitespace-pre-line">
                                                                                    {meeting.remarks || 'No remarks provided'}
                                                                                </p>
                                                                            </div>
                                                                            {meeting.file_name && (
                                                                                <div className="mt-4">
                                                                                    <h4 className="font-bold text-teal-800 mb-1">Attachment:</h4>
                                                                                    <button
                                                                                        onClick={(e) => {
                                                                                            e.stopPropagation();
                                                                                            handleDownloadFile(meeting.id, meeting.file_name);
                                                                                        }}
                                                                                        className="inline-flex items-center px-3 py-1 bg-teal-600 text-white rounded-lg hover:bg-teal-700 text-sm"
                                                                                    >
                                                                                        <FaDownload className="mr-2" />
                                                                                        {meeting.file_name} ({formatFileSize(meeting.file_size)})
                                                                                    </button>
                                                                                </div>
                                                                            )}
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

            {/* File Preview Modal */}
            {previewFile && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
                    <div className="bg-white p-4 rounded-lg max-w-xl max-h-[90vh] overflow-auto">
                        <div className="flex justify-end items-center gap-5 mb-2">
                            <button
                                onClick={() => setPreviewFile(null)}
                                className="text-gray-500 hover:text-gray-700"
                            >
                                <FaTimes className="w-5 h-5" />
                            </button>
                        </div>
                        {previewFile.type.startsWith('image/') ? (
                            <img
                                src={URL.createObjectURL(previewFile)}
                                alt="Preview"
                                className="max-w-full max-h-[70vh]"
                            />
                        ) : (
                            <div className="p-4 text-center">
                                <FaPaperclip className="mx-auto text-4xl text-gray-400 mb-5" />
                                <p className="text- font-bold px-3 mt-2">
                                    {previewFile.name} ({formatFileSize(previewFile.size)})
                                </p>
                                <button
                                    onClick={() => {
                                        const url = URL.createObjectURL(previewFile);
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = previewFile.name;
                                        document.body.appendChild(a);
                                        a.click();
                                        URL.revokeObjectURL(url);
                                        document.body.removeChild(a);
                                    }}
                                    className="mt-4 inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
                                >
                                    <FaDownload className="mr-2" />
                                    Download File
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MeetingWithCourseTeacher;














// 🔴 Reserve Code
// import { Helmet } from "react-helmet-async";
// import { useParams } from "react-router-dom";
// import { FiUser, FiBook, FiSend, FiChevronDown, FiFile, FiCalendar } from "react-icons/fi";
// import { FaSearch, FaTimes, FaPaperclip, FaEye, FaDownload } from "react-icons/fa";
// import React, { useState, useRef, useEffect } from "react";
// import { GiCheckMark } from "react-icons/gi";
// import { useQuery, useQueryClient } from "@tanstack/react-query";
// import { useForm } from "react-hook-form";
// import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
// import useAuth from "../../../../../Hooks/useAuth";
// import Swal from "sweetalert2";
// import { motion, AnimatePresence } from "framer-motion";
// import { format } from "date-fns";

// const MeetingWithCourseTeacher = () => {
//     const { user } = useAuth();
//     const { studentId } = useParams();
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const [isSubmitting, setIsSubmitting] = useState(false);
//     const [searchTerm, setSearchTerm] = useState("");
//     const [selectedFile, setSelectedFile] = useState(null);
//     const [previewFile, setPreviewFile] = useState(null);
//     const fileInputRef = useRef(null);
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [selectedTeacher, setSelectedTeacher] = useState(null);

//     // React Hook Form initialization
//     const {
//         register,
//         handleSubmit,
//         setValue,
//         watch,
//         reset,
//         formState: { errors },
//     } = useForm({
//         defaultValues: {
//             semester: '',
//             reason: '',
//             remarks: '',
//             title: ''
//         }
//     });

//     const [dropdownOpen, setDropdownOpen] = useState({
//         semester: false,
//         reason: false,
//         teacher: false
//     });

//     const dropdownRefs = {
//         semester: useRef(null),
//         reason: useRef(null),
//         teacher: useRef(null)
//     };

//     // Handle click outside dropdown
//     useEffect(() => {
//         const handleClickOutside = (event) => {
//             Object.keys(dropdownRefs).forEach(key => {
//                 if (dropdownRefs[key].current && !dropdownRefs[key].current.contains(event.target)) {
//                     setDropdownOpen(prev => ({ ...prev, [key]: false }));
//                 }
//             });
//         };

//         document.addEventListener("mousedown", handleClickOutside);
//         return () => document.removeEventListener("mousedown", handleClickOutside);
//     }, [watch]);

//     // Fetch student data using studentId from params
//     const { data: studentData, isLoading: studentLoading } = useQuery({
//         queryKey: ['studentData', studentId],
//         queryFn: async () => {
//             const response = await axiosSecure.get(`/users/by-user-id/${studentId}`);
//             return response.data;
//         },
//         enabled: !!studentId
//     });

//     // Fetch course teachers data based on student's department
//     const { data: teachers = [], isLoading: teachersLoading } = useQuery({
//         queryKey: ['courseTeachers', studentData?.department],
//         queryFn: async () => {
//             const response = await axiosSecure.get('/users/teachers');
//             return response.data;
//         },
//         enabled: !!studentData?.department
//     });

//     const currentYear = new Date().getFullYear();
//     const semesterOptions = [
//         `Fall ${currentYear + 1}`,
//         `Summer ${currentYear + 1}`,
//         `Spring ${currentYear + 1}`,
//         `Fall ${currentYear}`,
//         `Summer ${currentYear}`,
//         `Spring ${currentYear}`,
//     ];

//     const reasonOptions = [
//         "Course Consultation",
//         "Academic Advice",
//         "Research Collaboration",
//         "Grade Discussion",
//         "Course Material",
//         "Other Academic Matter"
//     ];

//     // Handle file download
//     const handleDownloadFile = async (meetingId, fileName) => {
//         try {
//             const response = await axiosSecure.get(
//                 `/teacher-meetings/${meetingId}/file`,
//                 {
//                     responseType: 'blob'
//                 }
//             );

//             const blob = new Blob([response.data], {
//                 type: response.headers['content-type']
//             });

//             const url = window.URL.createObjectURL(blob);
//             const a = document.createElement('a');
//             a.href = url;
//             a.download = fileName || 'meeting_attachment';
//             document.body.appendChild(a);
//             a.click();

//             window.URL.revokeObjectURL(url);
//             document.body.removeChild(a);
//         } catch (error) {
//             console.error('Error downloading file:', error);
//             Swal.fire({
//                 title: 'Download Failed!',
//                 text: 'Could not download the file. Please try again later.',
//                 icon: 'error',
//                 iconColor: '#d33',
//                 confirmButtonColor: '#d33',
//                 confirmButtonText: 'OK',
//                 backdrop: `
//                         url("/images/confetti-teal.svg")
//                         rgba(248,113,113,0.1)
//                         no-repeat
//                         center top
//                     `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                                 bg-red-600 text-white font-medium py-2 px-4 rounded-md
//                                 shadow-md hover:shadow-lg transition-all duration-300
//                             `,
//                 }
//             });
//         }
//     };

//     // Fetch meetings data for the specific student
//     const { data: meetings = [], isLoading: meetingsLoading, isError } = useQuery({
//         queryKey: ['teacherMeetings', studentId],
//         queryFn: async () => {
//             const response = await axiosSecure.get(`/teacher-meetings/student/${studentId}`);
//             return response.data;
//         },
//         enabled: !!studentId,
//         refetchOnWindowFocus: false,
//     });

//     // Filter meetings based on search term
//     const filteredMeetings = meetings.filter(meeting => {
//         return searchTerm === "" ||
//             meeting.semester.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.title.toLowerCase().includes(searchTerm.toLowerCase());
//     });

//     // Handle dropdown selection
//     const handleSelect = (field, value) => {
//         setValue(field, value, { shouldValidate: true });
//         setDropdownOpen(prev => ({ ...prev, [field]: false }));
//     };

//     // Handle teacher selection
//     const handleTeacherSelect = (teacher) => {
//         setSelectedTeacher(teacher);
//         setDropdownOpen(prev => ({ ...prev, teacher: false }));
//     };

//     // Toggle dropdown
//     const toggleDropdown = (field) => {
//         setDropdownOpen(prev => ({
//             ...prev,
//             [field]: !prev[field]
//         }));
//     };

//     // Handle file selection
//     const handleFileChange = (event) => {
//         const file = event.target.files[0];
//         if (file) {
//             if (file.size > 5 * 1024 * 1024) {
//                 Swal.fire({
//                     title: 'File too large',
//                     text: "Please select a file smaller than 5MB",
//                     icon: 'warning',
//                     iconColor: '#d97706',
//                     confirmButtonText: 'OK',
//                     backdrop: `
//                             url("/images/confetti-teal.svg")
//                             rgba(251,191,36,0.1)
//                             no-repeat
//                             center top
//                         `,
//                     customClass: {
//                         popup: 'rounded-xl shadow-xl border border-white/30',
//                         icon: 'scale-90 md:scale-100',
//                         title: 'text-xl md:text-2xl font-bold text-amber-600',
//                         htmlContainer: 'text-base',
//                         confirmButton: `
//                                     bg-amber-600 text-white font-medium py-2 px-4 rounded-md
//                                     shadow-md hover:shadow-lg transition-all duration-300
//                                 `,
//                     }
//                 });
//                 return;
//             }
//             setSelectedFile(file);
//         }
//     };

//     // Remove selected file
//     const removeFile = () => {
//         setSelectedFile(null);
//         if (fileInputRef.current) {
//             fileInputRef.current.value = '';
//         }
//     };

//     // Format file size
//     const formatFileSize = (bytes) => {
//         if (bytes === 0) return '0 Bytes';
//         const k = 1024;
//         const sizes = ['Bytes', 'KB', 'MB', 'GB'];
//         const i = Math.floor(Math.log(bytes) / Math.log(k));
//         const size = (bytes / Math.pow(k, i)).toFixed(1);
//         return `${size} ${sizes[i]}`;
//     };

//     // Handle form cancel
//     const handleFormCancel = () => {
//         reset();
//         setSelectedFile(null);
//         setSelectedTeacher(null);
//         if (fileInputRef.current) {
//             fileInputRef.current.value = '';
//         }
//     };

//     // Form submission handler
//     const onSubmit = async (data) => {
//         if (!selectedTeacher) {
//             Swal.fire({
//                 title: 'Teacher Required!',
//                 text: "Please select a teacher to schedule the meeting.",
//                 icon: 'warning',
//                 iconColor: '#d97706',
//                 confirmButtonText: 'OK',
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     title: 'text-xl md:text-2xl font-bold text-amber-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                             bg-amber-600 text-white font-medium py-2 px-4 rounded-md
//                             shadow-md hover:shadow-lg transition-all duration-300
//                         `,
//                 }
//             });
//             return;
//         }

//         if (!studentData) {
//             Swal.fire({
//                 title: 'Student Data Missing!',
//                 text: "Student information not found. Please try again.",
//                 icon: 'error',
//                 iconColor: '#d33',
//                 confirmButtonText: 'OK',
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                             bg-red-600 text-white font-medium py-2 px-4 rounded-md
//                             shadow-md hover:shadow-lg transition-all duration-300
//                         `,
//                 }
//             });
//             return;
//         }

//         setIsSubmitting(true);

//         Swal.fire({
//             title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Scheduling<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
//             html: 'Please wait while we scheduled meeting and mail sent to teacher',
//             icon: 'info',
//             iconColor: '#0d9488',
//             allowOutsideClick: false,
//             showConfirmButton: false,
//             backdrop: `
//                     url("/images/confetti-teal.svg")
//                     rgba(16,185,129,0.1)
//                     no-repeat
//                     center top
//                 `,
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

//         try {
//             const formData = new FormData();
//             formData.append('title', data.title);
//             formData.append('semester', data.semester);
//             formData.append('reason', data.reason);
//             formData.append('remarks', data.remarks);
//             formData.append('teacherId', selectedTeacher.user_id);
//             formData.append('teacherEmail', selectedTeacher.email);
//             formData.append('teacherName', `${selectedTeacher.first_name} ${selectedTeacher.last_name}`);

//             // Add student information from studentData
//             formData.append('studentId', studentId);
//             formData.append('studentName', `${studentData.first_name} ${studentData.last_name}`);
//             formData.append('studentEmail', studentData.email);
//             formData.append('studentPhone', studentData.phone_number);
//             formData.append('studentDepartment', studentData.department);
//             formData.append('studentSemester', studentData.semester);

//             if (selectedFile) {
//                 formData.append('file', selectedFile);
//             }

//             const response = await axiosSecure.post('/teacher-meetings', formData, {
//                 headers: {
//                     'Content-Type': 'multipart/form-data'
//                 }
//             });

//             Swal.fire({
//                 title: "Success!",
//                 text: "Meeting scheduled successfully and mail sent to teacher!",
//                 icon: "success",
//                 iconColor: '#0d9488',
//                 showConfirmButton: false,
//                 timer: 1500,
//                 backdrop: `
//                         url("/images/confetti-teal.svg")
//                         rgba(16,185,129,0.1)
//                         no-repeat
//                         center top
//                     `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-teal-600',
//                     htmlContainer: 'text-base',
//                 }
//             });

//             queryClient.invalidateQueries(['teacherMeetings', studentId]);
//             handleFormCancel();
//         } catch (error) {
//             console.error("Error scheduling meeting:", error);
//             Swal.fire({
//                 title: 'Error!',
//                 text: error.response?.data?.error || "Failed to schedule meeting",
//                 icon: 'error',
//                 iconColor: '#d33',
//                 confirmButtonColor: '#d33',
//                 confirmButtonText: 'OK',
//                 backdrop: `
//                         url("/images/confetti-teal.svg")
//                         rgba(248,113,113,0.1)
//                         no-repeat
//                         center top
//                     `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                                 bg-red-600 text-white font-medium py-2 px-4 rounded-md
//                                 shadow-md hover:shadow-lg transition-all duration-300
//                             `,
//                 }
//             });
//         } finally {
//             setIsSubmitting(false);
//         }
//     };

//     // Watch form values for dropdown display
//     const formValues = watch();

//     const toggleRowExpansion = (id, e) => {
//         setExpandedRow(expandedRow === id ? null : id);
//     };

//     return (
//         <div className='pt-16 pb-8 min-h-screen'>
//             <Helmet>
//                 <title>Meeting With Course Teacher | Smart Mentoring System</title>
//             </Helmet>

//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
//                 Meeting With Course Teacher
//             </h2>

//             <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 px-3">
//                 {/* Form Section */}
//                 <motion.div
//                     initial={{ opacity: 0, y: 20 }}
//                     animate={{ opacity: 1, y: 0 }}
//                     transition={{ duration: 0.5 }}
//                     className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30"
//                 >
//                     {/* Form Title */}
//                     <h3 className="text-lg md:text-xl font-bold text-teal-800 mb-5 flex items-center">
//                         <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
//                             <FiBook className="text-teal-600" />
//                         </span>
//                         Schedule Meeting with Teacher
//                     </h3>

//                     {/* Student Info */}
//                     {studentLoading ? (
//                         <div className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5">
//                             <div className="flex justify-center items-center py-4">
//                                 <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-teal-700"></div>
//                                 <span className="ml-2 text-teal-700">Loading student data...</span>
//                             </div>
//                         </div>
//                     ) : studentData ? (
//                         <motion.div
//                             initial={{ opacity: 0, height: 0 }}
//                             animate={{ opacity: 1, height: "auto" }}
//                             transition={{ duration: 0.3 }}
//                             className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5"
//                         >
//                             <div className="mb-3 pb-2 border-b border-teal-500">
//                                 <h4 className="font-bold text-teal-800 flex items-center">
//                                     <FiUser className="text-2xl text-teal-600 mr-2 bg-teal-100/90 p-1 rounded-md backdrop-blur-sm" />
//                                     Student Information
//                                 </h4>
//                             </div>
//                             <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm font-medium">
//                                 <div>
//                                     <p className="text-xs pb-0.5">Name</p>
//                                     <p className="text-teal-800 font-semibold">{`${studentData.first_name} ${studentData.last_name}` || "Not found"}</p>
//                                 </div>
//                                 <div>
//                                     <p className="text-xs pb-0.5">ID</p>
//                                     <p className="text-teal-800 whitespace-normal font-semibold">{studentData.user_id || "Not found"}</p>
//                                 </div>
//                                 <div>
//                                     <p className="text-xs pb-0.5">Current Semester</p>
//                                     <p className="text-teal-800 font-semibold">{studentData.semester || "Not found"}</p>
//                                 </div>
//                                 <div>
//                                     <p className="text-xs pb-0.5">Email</p>
//                                     <p className="text-teal-800 font-semibold">{studentData.email || "Not found"}</p>
//                                 </div>
//                                 <div className="md:col-span-2">
//                                     <p className="text-xs pb-0.5">Department</p>
//                                     <p className="text-teal-800 font-semibold truncate">{studentData.department || "Not found"}</p>
//                                 </div>
//                             </div>
//                         </motion.div>
//                     ) : (
//                         <motion.div
//                             initial={{ opacity: 0, height: 0 }}
//                             animate={{ opacity: 1, height: "auto" }}
//                             transition={{ duration: 0.3 }}
//                             className="mt-4 bg-red-50 p-4 rounded-xl border border-red-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5"
//                         >
//                             <div className="text-center text-red-600">
//                                 <FiUser className="mx-auto h-8 w-8 mb-2" />
//                                 <p className="font-semibold">Student not found</p>
//                                 <p className="text-sm">Student ID: {studentId}</p>
//                             </div>
//                         </motion.div>
//                     )}

//                     <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-5">
//                         {/* Teacher Selection */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Select Teacher <span className="text-red-500">*</span>
//                             </label>
//                             <div className="relative" ref={dropdownRefs.teacher}>
//                                 <button
//                                     type="button"
//                                     onClick={() => toggleDropdown('teacher')}
//                                     className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
//                                     disabled={!studentData}
//                                 >
//                                     <div className="flex items-center">
//                                         <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                             <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                         </div>
//                                         <span className="truncate capitalize pl-12">
//                                             {selectedTeacher ?
//                                                 `${selectedTeacher.first_name} ${selectedTeacher.last_name}` :
//                                                 <span className="text-gray-600">Select Teacher</span>
//                                             }
//                                         </span>
//                                     </div>
//                                     <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.teacher ? 'transform rotate-180' : ''}`} />
//                                 </button>

//                                 <AnimatePresence>
//                                     {dropdownOpen.teacher && (
//                                         <motion.div
//                                             initial={{ opacity: 0, y: 10 }}
//                                             animate={{ opacity: 1, y: 0 }}
//                                             exit={{ opacity: 0, y: 10 }}
//                                             transition={{ duration: 0.2, ease: "easeOut" }}
//                                             className="absolute z-20 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto mt-1"
//                                         >
//                                             {teachersLoading ? (
//                                                 <div className="px-4 py-3 text-center">
//                                                     Loading teachers...
//                                                 </div>
//                                             ) : teachers.length > 0 ? (
//                                                 teachers.map((teacher) => (
//                                                     <div
//                                                         key={teacher.user_id}
//                                                         onClick={() => handleTeacherSelect(teacher)}
//                                                         className={`px-4 py-3 hover:bg-teal-50 cursor-pointer border-b border-gray-100 last:border-b-0 ${selectedTeacher?.user_id === teacher.user_id ? 'bg-teal-50' : ''
//                                                             }`}
//                                                     >
//                                                         <div className="flex justify-between items-center">
//                                                             <div className="flex-1">
//                                                                 <div className="font-medium">
//                                                                     {teacher.first_name} {teacher.last_name}
//                                                                 </div>
//                                                                 <div className="text-sm mt-1">
//                                                                     <p>Department: {teacher.department}</p>
//                                                                     <p>Designation: {teacher.designation}</p>
//                                                                     <p className="truncate">Email: {teacher.email}</p>
//                                                                 </div>
//                                                             </div>
//                                                             {selectedTeacher?.user_id === teacher.user_id && (
//                                                                 <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] ml-2">
//                                                                     <GiCheckMark className="h-4 w-4 text-teal-600" />
//                                                                 </span>
//                                                             )}
//                                                         </div>
//                                                     </div>
//                                                 ))
//                                             ) : (
//                                                 <div className="px-4 py-3 text-center">
//                                                     No teachers available
//                                                 </div>
//                                             )}
//                                         </motion.div>
//                                     )}
//                                 </AnimatePresence>
//                             </div>
//                         </div>

//                         {/* Title Field */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Meeting Title <span className="text-red-500">*</span>
//                             </label>
//                             <div className="relative">
//                                 <input
//                                     type="text"
//                                     {...register("title", { required: true })}
//                                     className="block w-full pl-3 pr-3 py-3 rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                     placeholder="Enter meeting title"
//                                     required
//                                     disabled={!studentData}
//                                 />
//                             </div>
//                         </div>

//                         {/* Reason Selection */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Reason for Meeting <span className="text-red-500">*</span>
//                             </label>
//                             <div className="relative" ref={dropdownRefs.reason}>
//                                 <button
//                                     type="button"
//                                     onClick={() => toggleDropdown('reason')}
//                                     className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
//                                     disabled={!studentData}
//                                 >
//                                     <div className="flex items-center">
//                                         <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                             <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                         </div>
//                                         <span className="truncate capitalize pl-12">
//                                             {formValues.reason || <span className="text-gray-600">Select Reason</span>}
//                                         </span>
//                                     </div>
//                                     <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.reason ? 'transform rotate-180' : ''}`} />
//                                 </button>

//                                 <AnimatePresence>
//                                     {dropdownOpen.reason && (
//                                         <motion.div
//                                             initial={{ opacity: 0, x: 10 }}
//                                             animate={{ opacity: 1, x: 0 }}
//                                             exit={{ opacity: 0, x: 10 }}
//                                             transition={{ duration: 0.2, ease: "easeOut" }}
//                                             className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto">
//                                             {reasonOptions.length > 0 ? (
//                                                 reasonOptions.map((option) => (
//                                                     <div
//                                                         key={option}
//                                                         onClick={() => handleSelect('reason', option)}
//                                                         className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${formValues.reason === option ? 'bg-teal-50' : ''}`}
//                                                     >
//                                                         <div className="flex justify-between items-center">
//                                                             <span>
//                                                                 {option}
//                                                             </span>
//                                                             {formValues.reason === option && (
//                                                                 <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                                                                     <GiCheckMark className="h-4 w-4 text-teal-600" />
//                                                                 </span>
//                                                             )}
//                                                         </div>
//                                                     </div>
//                                                 ))
//                                             ) : (
//                                                 <div className="px-4 py-2 text-gray-500">No reasons available</div>
//                                             )}
//                                         </motion.div>
//                                     )}
//                                 </AnimatePresence>
//                             </div>
//                         </div>

//                         {/* Remarks Field */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Remarks/Comments <span className="text-red-500">*</span>
//                             </label>
//                             <textarea
//                                 {...register("remarks", { required: true })}
//                                 rows={4}
//                                 className="block w-full px-3 py-3 rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                 placeholder="Enter remarks or comments"
//                                 required
//                                 disabled={!studentData}
//                             />
//                         </div>

//                         {/* File Upload Field */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Attach File (Optional)
//                             </label>
//                             <div className="relative">
//                                 <label className={`flex flex-row justify-start w-full p-2 border-2 border-dashed border-gray-500 rounded-lg cursor-pointer hover:border-teal-500 transition-colors duration-300 ${!studentData ? 'opacity-50 cursor-not-allowed' : ''}`}>
//                                     <div className="flex items-center justify-start gap-3">
//                                         <FiFile className="h-6 w-6 text-teal-700 mb-2" />
//                                         <div className="text-xs font-medium italic space-y-1">
//                                             <p>
//                                                 {selectedFile ? (
//                                                     <span className="text-teal-800">{selectedFile.name}</span>
//                                                 ) : (
//                                                     <span>Click to upload file</span>
//                                                 )}
//                                             </p>
//                                             <p>
//                                                 {selectedFile ? (
//                                                     formatFileSize(selectedFile.size)
//                                                 ) : (
//                                                     <span>PDF, DOC, DOCX, JPG, PNG (max 5MB)</span>
//                                                 )}
//                                             </p>
//                                         </div>
//                                     </div>
//                                     <input
//                                         type="file"
//                                         ref={fileInputRef}
//                                         onChange={handleFileChange}
//                                         className="hidden"
//                                         accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
//                                         disabled={!studentData}
//                                     />
//                                 </label>
//                                 {selectedFile && (
//                                     <div className="flex justify-between items-center mt-2 space-x-2 text-sm">
//                                         <button
//                                             type="button"
//                                             onClick={removeFile}
//                                             className="flex items-center text-red-600 hover:text-red-700"
//                                         >
//                                             <FaTimes className="mr-1" /> Remove
//                                         </button>
//                                         <button
//                                             type="button"
//                                             onClick={() => setPreviewFile(selectedFile)}
//                                             className="flex items-center text-teal-700 hover:text-teal-800"
//                                         >
//                                             <FaEye className="mr-1" /> Preview
//                                         </button>
//                                     </div>
//                                 )}
//                             </div>
//                         </div>

//                         {/* Form Buttons */}
//                         <div className="flex justify-between gap-3 mt-3">
//                             <motion.button
//                                 type="button"
//                                 onClick={handleFormCancel}
//                                 whileTap={{ scale: 0.98 }}
//                                 className="px-4 py-2 bg-gray-200 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center"
//                                 disabled={!studentData}
//                             >
//                                 Cancel
//                             </motion.button>

//                             <motion.button
//                                 type="submit"
//                                 whileTap={{ scale: 0.98 }}
//                                 className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
//                                 disabled={!studentData || !selectedTeacher || !formValues.title || !formValues.reason || !formValues.remarks || !formValues.semester || isSubmitting}
//                             >
//                                 {isSubmitting ? (
//                                     <>
//                                         <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                             <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                             <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                         </svg>
//                                         Scheduling...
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

//                 {/* Table Section */}
//                 <div className="lg:col-span-3 bg-white rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30 p-4 self-start sticky top-20">
//                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                         <div className="flex items-center gap-3">
//                             <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
//                             <h3 className="text-xl font-bold text-teal-800">
//                                 Meeting List with Course Teacher
//                             </h3>
//                         </div>

//                         {/* Search Box */}
//                         <div className="w-full md:w-5/12 lg:w-3/12">
//                             <div className="relative w-full">
//                                 <div className="absolute left-3 top-3 flex items-center cursor-pointer">
//                                     <FaSearch className="text-gray-500" />
//                                 </div>
//                                 <input
//                                     type="text"
//                                     placeholder="Search by semester or reason..."
//                                     className="w-full pl-10 pr-3 py-2 border border-gray-500 rounded-lg bg-gray-50 placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
//                                     value={searchTerm}
//                                     onChange={(e) => setSearchTerm(e.target.value)}
//                                 />
//                             </div>
//                         </div>
//                     </div>

//                     {meetingsLoading ? (
//                         <div className="flex justify-center items-center h-96">
//                             <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
//                         </div>
//                     ) : isError ? (
//                         <div className="text-center py-12">
//                             <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
//                             </svg>
//                             <h4 className="mt-2 text-lg font-medium">Failed to load meetings</h4>
//                             <p className="mt-1">Please try again later</p>
//                         </div>
//                     ) : filteredMeetings.length === 0 ? (
//                         <div className="text-center py-12">
//                             <svg className="mx-auto h-12 w-12 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
//                             </svg>
//                             <h4 className="mt-2 text-lg font-medium">
//                                 {searchTerm
//                                     ? "No meetings match your search"
//                                     : "No meetings scheduled"}
//                             </h4>
//                             <p className="mt-1">
//                                 {searchTerm
//                                     ? "Try adjusting your search"
//                                     : "Schedule a new meeting to get started"}
//                             </p>
//                             {searchTerm && (
//                                 <button
//                                     onClick={() => setSearchTerm("")}
//                                     className="mt-4 px-4 py-2 bg-teal-800 text-white rounded-lg hover:bg-teal-700"
//                                 >
//                                     Clear Search
//                                 </button>
//                             )}
//                         </div>
//                     ) : (
//                         <div className="overflow-y-auto">
//                             <div className="max-h-[630px] overflow-y-auto">
//                                 <table className="min-w-full text-sm border border-gray-200">
//                                     <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
//                                         <tr>
//                                             <th className="px-6 py-3">SL</th>
//                                             <th className="px-6 py-3">Teacher</th>
//                                             <th className="px-6 py-3">Semester</th>
//                                             <th className="px-6 py-3">Title</th>
//                                             <th className="px-6 py-3">Reason</th>
//                                             <th className="px-6 py-3">Remarks</th>
//                                             <th className="px-6 py-3">Attachment</th>
//                                         </tr>
//                                     </thead>
//                                     <tbody className="divide-y divide-gray-200">
//                                         {filteredMeetings.map((meeting, index) => (
//                                             <React.Fragment key={meeting.id}>
//                                                 <tr
//                                                     key={meeting.id}
//                                                     className={`cursor-pointer transition-colors duration-200 ${expandedRow === meeting.id
//                                                         ? 'bg-teal-50'
//                                                         : 'bg-white hover:bg-teal-50'
//                                                         }`}
//                                                     onClick={(e) => toggleRowExpansion(meeting.id, e)}
//                                                 >
//                                                     <td className={`px-6 py-3 whitespace-nowrap ${expandedRow === meeting.id ? 'border-l-4 border-teal-500' : ''
//                                                         }`}>{index + 1}</td>
//                                                     <td className="px-6 py-3 whitespace-nowrap">{meeting.teacherName}</td>
//                                                     <td className="px-6 py-3 whitespace-nowrap">{meeting.semester}</td>
//                                                     <td className="px-6 py-3 whitespace-nowrap">{meeting.title}</td>
//                                                     <td className="px-6 py-3 whitespace-nowrap">{meeting.reason}</td>
//                                                     <td className="px-6 py-3">
//                                                         {meeting.remarks ? (
//                                                             <span className="line-clamp-1">{meeting.remarks}</span>
//                                                         ) : '-'}
//                                                     </td>
//                                                     <td className="px-6 py-3">
//                                                         {meeting.file_name ? (
//                                                             <button
//                                                                 onClick={(e) => {
//                                                                     e.stopPropagation();
//                                                                     handleDownloadFile(meeting.id, meeting.file_name);
//                                                                 }}
//                                                                 className="text-teal-600 hover:text-teal-800 flex items-center gap-1"
//                                                             >
//                                                                 <FaDownload />
//                                                                 <span className="font-semibold">Download</span>
//                                                             </button>
//                                                         ) : 'N/A'}
//                                                     </td>
//                                                 </tr>

//                                                 {expandedRow === meeting.id && (
//                                                     <tr className="bg-teal-50">
//                                                         <td colSpan="7" className="px-3 py-3 border">
//                                                             <motion.div
//                                                                 initial={{ opacity: 0, height: 0 }}
//                                                                 animate={{ opacity: 1, height: 'auto' }}
//                                                                 exit={{ opacity: 0, height: 0 }}
//                                                                 transition={{ duration: 0.2 }}
//                                                                 className="overflow-hidden"
//                                                             >
//                                                                 <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                     <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
//                                                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                                                                         <div className="space-y-1.5">
//                                                                             <p><span className="font-semibold">Teacher:</span> {meeting.teacherName}</p>
//                                                                             <p><span className="font-semibold">Teacher Email:</span> {meeting.teacherEmail}</p>
//                                                                             <p><span className="font-semibold">Semester:</span> {meeting.semester}</p>
//                                                                             <p><span className="font-semibold">Title:</span> {meeting.title}</p>
//                                                                             <p><span className="font-semibold">Reason:</span> {meeting.reason}</p>
//                                                                             <p><span className="font-semibold">Date:</span> {format(new Date(meeting.created_at), 'MMMM d, yyyy - h:mm a')}</p>
//                                                                         </div>
//                                                                         <div>
//                                                                             <div>
//                                                                                 <h4 className="font-bold text-teal-800 mb-1">Full Remarks:</h4>
//                                                                                 <p className="text-gray-700 whitespace-pre-line">
//                                                                                     {meeting.remarks || 'No remarks provided'}
//                                                                                 </p>
//                                                                             </div>
//                                                                             {meeting.file_name && (
//                                                                                 <div className="mt-4">
//                                                                                     <h4 className="font-bold text-teal-800 mb-1">Attachment:</h4>
//                                                                                     <button
//                                                                                         onClick={(e) => {
//                                                                                             e.stopPropagation();
//                                                                                             handleDownloadFile(meeting.id, meeting.file_name);
//                                                                                         }}
//                                                                                         className="inline-flex items-center px-3 py-1 bg-teal-600 text-white rounded-lg hover:bg-teal-700 text-sm"
//                                                                                     >
//                                                                                         <FaDownload className="mr-2" />
//                                                                                         {meeting.file_name} ({formatFileSize(meeting.file_size)})
//                                                                                     </button>
//                                                                                 </div>
//                                                                             )}
//                                                                         </div>
//                                                                     </div>
//                                                                 </div>
//                                                             </motion.div>
//                                                         </td>
//                                                     </tr>
//                                                 )}
//                                             </React.Fragment>
//                                         ))}
//                                     </tbody>
//                                 </table>
//                             </div>
//                         </div>
//                     )}
//                 </div>
//             </div>

//             {/* File Preview Modal */}
//             {previewFile && (
//                 <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
//                     <div className="bg-white p-4 rounded-lg max-w-xl max-h-[90vh] overflow-auto">
//                         <div className="flex justify-end items-center gap-5 mb-2">
//                             <button
//                                 onClick={() => setPreviewFile(null)}
//                                 className="text-gray-500 hover:text-gray-700"
//                             >
//                                 <FaTimes className="w-5 h-5" />
//                             </button>
//                         </div>
//                         {previewFile.type.startsWith('image/') ? (
//                             <img
//                                 src={URL.createObjectURL(previewFile)}
//                                 alt="Preview"
//                                 className="max-w-full max-h-[70vh]"
//                             />
//                         ) : (
//                             <div className="p-4 text-center">
//                                 <FaPaperclip className="mx-auto text-4xl text-gray-400 mb-5" />
//                                 <p className="text- font-bold px-3 mt-2">
//                                     {previewFile.name} ({formatFileSize(previewFile.size)})
//                                 </p>
//                                 <button
//                                     onClick={() => {
//                                         const url = URL.createObjectURL(previewFile);
//                                         const a = document.createElement('a');
//                                         a.href = url;
//                                         a.download = previewFile.name;
//                                         document.body.appendChild(a);
//                                         a.click();
//                                         URL.revokeObjectURL(url);
//                                         document.body.removeChild(a);
//                                     }}
//                                     className="mt-4 inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
//                                 >
//                                     <FaDownload className="mr-2" />
//                                     Download File
//                                 </button>
//                             </div>
//                         )}
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// };

// export default MeetingWithCourseTeacher;