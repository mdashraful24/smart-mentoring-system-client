import { Helmet } from "react-helmet-async";
import { useParams } from "react-router-dom";
import { FiUser, FiBook, FiSend, FiChevronDown, FiFile } from "react-icons/fi";
import { FaSearch, FaTimes, FaPaperclip, FaEye, FaDownload } from "react-icons/fa";
import React, { useState, useRef, useEffect } from "react";
import { GiCheckMark } from "react-icons/gi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import useAuth from "../../../../../Hooks/useAuth";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { ArrowDownToLine } from "lucide-react";

const MeetingWithStudent = () => {
    const { user } = useAuth();
    const { studentId } = useParams();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewFile, setPreviewFile] = useState(null);
    const fileInputRef = useRef(null);
    const [expandedRow, setExpandedRow] = useState(null);
    const [isSmallScreen, setIsSmallScreen] = useState(false);

    // Check screen size on mount and resize
    useEffect(() => {
        const checkScreenSize = () => {
            setIsSmallScreen(window.innerWidth < 768);
        };

        // Initial check
        checkScreenSize();

        // Add event listener
        window.addEventListener('resize', checkScreenSize);

        // Cleanup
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
        reason: false
    });

    const dropdownRefs = {
        semester: useRef(null),
        reason: useRef(null)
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

    // Fetch student data to get email
    const { data: studentData } = useQuery({
        queryKey: ['studentData', studentId],
        queryFn: async () => {
            const response = await axiosSecure.get(`/users/by-user-id/${studentId}`);
            return response.data;
        }
    });

    // Helper function to format student name safely
    const formatStudentName = (student) => {
        if (!student) return "Not found";

        const firstName = student.first_name || '';
        const lastName = student.last_name || '';

        // Filter out empty strings and join with space
        return [firstName, lastName]
            .filter(name => name && name.trim())
            .join(' ')
            .trim() || "Not found";
    };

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
        "Academic Performance",
        "Behavioral Issues",
        "Attendance Problems",
        "Financial Matters",
        "Personal Issues",
        "Other"
    ];

    // Handle file download
    const handleDownloadFile = async (meetingId, fileName) => {
        try {
            const response = await axiosSecure.get(
                `/student-meetings/${meetingId}/file`,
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

    // Fetch meetings data
    const { data: meetings = [], isLoading, isError } = useQuery({
        queryKey: ['studentMeetings', studentId],
        queryFn: async () => {
            const response = await axiosSecure.get(`/student-meetings/${studentId}`);
            return response.data;
        },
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
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // Form submission handler
    const onSubmit = async (data) => {
        setIsSubmitting(true);

        Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Scheduling<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
            html: 'Please wait while we scheduled meeting and mail sent to student',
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
            // formData.append('semester', data.semester);
            formData.append('semester', studentData?.semester || 'Not specified');
            formData.append('reason', data.reason);
            formData.append('remarks', data.remarks);
            formData.append('studentId', studentId);
            formData.append('studentEmail', studentData?.email || '');
            formData.append('studentName', formatStudentName(studentData));

            // Add mentor information
            formData.append('mentorId', user?.user_id || '');
            formData.append('mentorName', formatStudentName(user) || 'Not specified');
            formData.append('mentorEmail', user?.email || '');
            formData.append('mentorPhone', user?.phone_number || '');
            formData.append('mentorDepartment', user?.department || '');
            formData.append('mentorDesignation', user?.designation || '');

            if (selectedFile) {
                formData.append('file', selectedFile);
            }

            const response = await axiosSecure.post('/student-meetings', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            Swal.fire({
                title: "Success!",
                text: "Meeting scheduled successfully and mail sent to student!",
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

            queryClient.invalidateQueries(['studentMeetings', studentId]);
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
                <title>Meeting With Student | Student Monitoring | Advisor Access | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Meeting With Student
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
                        Schedule Meeting with Student
                    </h3>

                    {/* Student Info */}
                    {studentData && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            transition={{ duration: 0.3 }}
                            className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5"
                        >
                            <div className="mb-3 pb-2 border-b border-teal-500 italic">
                                <h4 className="font-semibold text-teal-800 flex items-center">
                                    <FiUser className="text-2xl text-teal-600 mr-2 bg-teal-100/90 p-1 rounded-md backdrop-blur-sm" />
                                    Student Information
                                </h4>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm font-medium italic break-all">
                                <div>
                                    <p className="text-xs pb-0.5">Name</p>
                                    <p className="text-teal-800 font-semibold">{formatStudentName(studentData)}</p>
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
                    )}

                    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-5">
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
                                />
                            </div>
                        </div>

                        {/* Semester Selection */}
                        {/* <div>
                            <label className="block font-medium mb-2">
                                Semester <span className="text-red-500">*</span>
                            </label>
                            <div className="relative" ref={dropdownRefs.semester}>
                                <button
                                    type="button"
                                    onClick={() => toggleDropdown('semester')}
                                    className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                >
                                    <div className="flex items-center">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FiCalendar className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                        </div>
                                        <span className="truncate capitalize pl-12">
                                            {formValues.semester || <span className="text-gray-600">Select Semester</span>}
                                        </span>
                                    </div>
                                    <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.semester ? 'transform rotate-180' : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {dropdownOpen.semester && (
                                        <motion.div
                                            initial={{ opacity: 0, x: 10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 10 }}
                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                            className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto">
                                            {semesterOptions.length > 0 ? (
                                                semesterOptions.map((option) => (
                                                    <div
                                                        key={option}
                                                        onClick={() => handleSelect('semester', option)}
                                                        className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${formValues.semester === option ? 'bg-teal-50' : ''}`}
                                                    >
                                                        <div className="flex justify-between items-center">
                                                            <span>
                                                                {option}
                                                            </span>
                                                            {formValues.semester === option && (
                                                                <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                    <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="px-4 py-2 text-gray-500">No semesters available</div>
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div> */}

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
                            />
                        </div>

                        {/* File Upload Field */}
                        <div>
                            <label className="block font-medium mb-2">
                                Attach File (Optional)
                            </label>
                            <div className="relative">
                                <label className="flex flex-row justify-start w-full p-2 border-2 border-dashed border-gray-500 rounded-lg cursor-pointer hover:border-teal-500 transition-colors duration-300">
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
                                className="px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center"
                            >
                                Cancel
                            </motion.button>

                            <motion.button
                                type="submit"
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                                disabled={!formValues.title || !formValues.reason || !formValues.remarks || isSubmitting}  // || !formValues.semester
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
                                Meeting List with {studentData ? formatStudentName(studentData) : 'Student'}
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

                    {isLoading ? (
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
                                                    <td className={`px-6 py-3 whitespace-nowrap font-semibold ${expandedRow === meeting.id ? 'border-l-4 border-teal-700' : ''
                                                        }`}>{index + 1}</td>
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
                                                                className="text-teal-800 flex items-center gap-1"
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
                                                                    <h4 className="font-bold text-teal-800 mb-1">Student Meeting Details:</h4>
                                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                        <div className="space-y-1.5">
                                                                            <p><span className="font-semibold">ID:</span> {meeting.student_id}</p>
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
                                                                                        className="inline-flex items-center gap-1 p-1 bg-teal-800 text-white rounded-lg text-xs focus:ring-1 focus:outline-none focus:ring-teal-300 dark:focus:ring-teal-800"
                                                                                        title={meeting.file_name}
                                                                                    >
                                                                                        <ArrowDownToLine className="w-4 h-4" />
                                                                                        {/* <FaDownload className="mr-2" /> */}
                                                                                        ({formatFileSize(meeting.file_size)})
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

export default MeetingWithStudent;









// 🔴 Reserve Code
// import { Helmet } from "react-helmet-async";
// import { useParams } from "react-router-dom";
// import { FiUser, FiBook, FiSend, FiChevronDown, FiFile } from "react-icons/fi";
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

// const MeetingWithStudent = () => {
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
//         reason: false
//     });

//     const dropdownRefs = {
//         semester: useRef(null),
//         reason: useRef(null)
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

//     // Fetch student data to get email
//     const { data: studentData } = useQuery({
//         queryKey: ['studentData', studentId],
//         queryFn: async () => {
//             const response = await axiosSecure.get(`/users/by-user-id/${studentId}`);
//             return response.data;
//         }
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
//         "Academic Performance",
//         "Behavioral Issues",
//         "Attendance Problems",
//         "Financial Matters",
//         "Personal Issues",
//         "Other"
//     ];

//     // Handle file download
//     const handleDownloadFile = async (meetingId, fileName) => {
//         try {
//             const response = await axiosSecure.get(
//                 `/student-meetings/${meetingId}/file`,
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

//     // Fetch meetings data
//     const { data: meetings = [], isLoading, isError } = useQuery({
//         queryKey: ['studentMeetings', studentId],
//         queryFn: async () => {
//             const response = await axiosSecure.get(`/student-meetings/${studentId}`);
//             return response.data;
//         },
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
//         if (fileInputRef.current) {
//             fileInputRef.current.value = '';
//         }
//     };

//     // Form submission handler
//     const onSubmit = async (data) => {
//         setIsSubmitting(true);

//         Swal.fire({
//             title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Scheduling<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
//             html: 'Please wait while we scheduled meeting and mail sent to student',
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
//             // formData.append('semester', data.semester);
//             formData.append('semester', studentData.semester);
//             formData.append('reason', data.reason);
//             formData.append('remarks', data.remarks);
//             formData.append('studentId', studentId);
//             formData.append('studentEmail', studentData?.email);
//             formData.append('studentName', `${studentData?.first_name} ${studentData?.last_name}`);

//             // Add mentor information
//             formData.append('mentorId', user?.user_id);
//             formData.append('mentorName', `${user?.first_name} ${user?.last_name}`);
//             formData.append('mentorEmail', user?.email);
//             formData.append('mentorPhone', user?.phone_number);
//             formData.append('mentorDepartment', user?.department);
//             formData.append('mentorDesignation', user?.designation);

//             if (selectedFile) {
//                 formData.append('file', selectedFile);
//             }

//             const response = await axiosSecure.post('/student-meetings', formData, {
//                 headers: {
//                     'Content-Type': 'multipart/form-data'
//                 }
//             });

//             Swal.fire({
//                 title: "Success!",
//                 text: "Meeting scheduled successfully and mail sent to student!",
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

//             queryClient.invalidateQueries(['studentMeetings', studentId]);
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
//                 <title>Meeting With Student | Smart Mentoring System</title>
//             </Helmet>

//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
//                 Meeting With Student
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
//                         Schedule Meeting with Student
//                     </h3>

//                     {/* Student Info */}
//                     {studentData && (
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
//                     )}

//                     <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-5">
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
//                                 />
//                             </div>
//                         </div>

//                         {/* Semester Selection */}
//                         {/* <div>
//                             <label className="block font-medium mb-2">
//                                 Semester <span className="text-red-500">*</span>
//                             </label>
//                             <div className="relative" ref={dropdownRefs.semester}>
//                                 <button
//                                     type="button"
//                                     onClick={() => toggleDropdown('semester')}
//                                     className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
//                                 >
//                                     <div className="flex items-center">
//                                         <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                             <FiCalendar className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                         </div>
//                                         <span className="truncate capitalize pl-12">
//                                             {formValues.semester || <span className="text-gray-600">Select Semester</span>}
//                                         </span>
//                                     </div>
//                                     <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.semester ? 'transform rotate-180' : ''}`} />
//                                 </button>

//                                 <AnimatePresence>
//                                     {dropdownOpen.semester && (
//                                         <motion.div
//                                             initial={{ opacity: 0, x: 10 }}
//                                             animate={{ opacity: 1, x: 0 }}
//                                             exit={{ opacity: 0, x: 10 }}
//                                             transition={{ duration: 0.2, ease: "easeOut" }}
//                                             className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto">
//                                             {semesterOptions.length > 0 ? (
//                                                 semesterOptions.map((option) => (
//                                                     <div
//                                                         key={option}
//                                                         onClick={() => handleSelect('semester', option)}
//                                                         className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${formValues.semester === option ? 'bg-teal-50' : ''}`}
//                                                     >
//                                                         <div className="flex justify-between items-center">
//                                                             <span>
//                                                                 {option}
//                                                             </span>
//                                                             {formValues.semester === option && (
//                                                                 <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                                                                     <GiCheckMark className="h-4 w-4 text-teal-600" />
//                                                                 </span>
//                                                             )}
//                                                         </div>
//                                                     </div>
//                                                 ))
//                                             ) : (
//                                                 <div className="px-4 py-2 text-gray-500">No semesters available</div>
//                                             )}
//                                         </motion.div>
//                                     )}
//                                 </AnimatePresence>
//                             </div>
//                         </div> */}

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
//                             />
//                         </div>

//                         {/* File Upload Field
//                         <div className="space-y-2">
//                             <label className="block text-sm font-medium">
//                                 Attach File (Optional)
//                             </label>
//                             <div className="flex items-center gap-3">
//                                 <label className="flex-1">
//                                     <div className={`flex items-center justify-between px-4 py-2 border-2 border-dashed rounded-lg cursor-pointer ${selectedFile ? "border-teal-500 bg-teal-50" : "border-gray-500 hover:border-teal-500"}`}>
//                                         <div className="flex items-center gap-2">
//                                             <FaPaperclip />
//                                             <span className="text-sm truncate max-w-[180px]">
//                                                 {selectedFile ? selectedFile.name : "Choose a file"}
//                                             </span>
//                                         </div>
//                                         <span className="text-xs">
//                                             {selectedFile ? formatFileSize(selectedFile.size) : "Max 5MB"}
//                                         </span>
//                                     </div>
//                                     <input
//                                         type="file"
//                                         ref={fileInputRef}
//                                         onChange={handleFileChange}
//                                         className="hidden"
//                                         accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
//                                     />
//                                 </label>
//                                 {selectedFile && (
//                                     <div className="flex gap-2">
//                                         <button
//                                             type="button"
//                                             onClick={() => setPreviewFile(selectedFile)}
//                                             className="p-2 text-teal-600 hover:text-teal-800"
//                                             title="Preview file"
//                                         >
//                                             <FaEye />
//                                         </button>
//                                         <button
//                                             type="button"
//                                             onClick={removeFile}
//                                             className="p-2 text-red-500 hover:text-red-700"
//                                             title="Remove file"
//                                         >
//                                             <FaTimes />
//                                         </button>
//                                     </div>
//                                 )}
//                             </div>
//                             <p className="text-xs">
//                                 Supported formats: PDF, DOC, DOCX, JPG, PNG (max 5MB)
//                             </p>
//                         </div> */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Attach File (Optional)
//                             </label>
//                             <div className="relative">
//                                 <label className="flex flex-row justify-start w-full p-2 border-2 border-dashed border-gray-500 rounded-lg cursor-pointer hover:border-teal-500 transition-colors duration-300">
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
//                                 className="px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center"
//                             >
//                                 Cancel
//                             </motion.button>

//                             <motion.button
//                                 type="submit"
//                                 whileTap={{ scale: 0.98 }}
//                                 className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
//                                 disabled={!formValues.title || !formValues.reason || !formValues.remarks || isSubmitting}  // || !formValues.semester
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
//                                 Meeting List with {studentData ? `${studentData.first_name} ${studentData.last_name}` : 'Student'}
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
//                                 {/* {searchTerm && (
//                                     <button
//                                         onClick={() => setSearchTerm("")}
//                                         className="absolute inset-y-0 right-0 pr-3 flex items-center"
//                                     >
//                                         <FaTimes className="text-gray-400 hover:text-gray-600" />
//                                     </button>
//                                 )} */}
//                             </div>
//                         </div>
//                     </div>

//                     {isLoading ? (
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
//                                                         <td colSpan="6" className="px-3 py-3 border">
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
//                                                                             <p><span className="font-semibold">Student ID:</span> {meeting.student_id}</p>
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

// export default MeetingWithStudent;