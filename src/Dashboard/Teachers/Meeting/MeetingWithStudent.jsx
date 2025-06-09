import { Helmet } from "react-helmet-async";
import { useParams } from "react-router-dom";
import { FaChevronDown, FaSearch, FaTimes, FaPaperclip, FaEye, FaDownload } from "react-icons/fa";
import React, { useState, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import Swal from "sweetalert2";
import { motion } from "framer-motion";

const MeetingWithStudent = () => {
    const { studentId } = useParams();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewFile, setPreviewFile] = useState(null);
    const fileInputRef = useRef(null);
    const [expandedRow, setExpandedRow] = useState(null);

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

    const [focusedFields, setFocusedFields] = useState({
        title: false,
        semester: false,
        reason: false,
        remarks: false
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
                    setFocusedFields(prev => ({
                        ...prev,
                        [key]: !!watch()[key]
                    }));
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

    const currentYear = new Date().getFullYear();
    const semesterOptions = [
        `Spring ${currentYear}`,
        `Summer ${currentYear}`,
        `Fall ${currentYear}`,
        `Spring ${currentYear + 1}`,
        `Summer ${currentYear + 1}`,
        `Fall ${currentYear + 1}`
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
                title: 'Download Failed',
                text: 'Could not download the file. Please try again later.',
                icon: 'error',
                confirmButtonText: 'OK',
                confirmButtonColor: '#dc2626',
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
        setFocusedFields(prev => ({ ...prev, [field]: true }));
    };

    // Toggle dropdown
    const toggleDropdown = (field) => {
        setDropdownOpen(prev => ({
            ...prev,
            [field]: !prev[field]
        }));
        setFocusedFields(prev => ({ ...prev, [field]: true }));
    };

    // Handle file selection
    const handleFileChange = (event) => {
        const file = event.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                Swal.fire({
                    title: 'File too large',
                    text: 'Please select a file smaller than 5MB',
                    icon: 'error',
                    confirmButtonText: 'OK',
                    confirmButtonColor: '#dc2626',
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

    // Form submission handler
    const onSubmit = async (data) => {
        setIsSubmitting(true);
        try {
            const formData = new FormData();
            formData.append('title', data.title);
            formData.append('semester', data.semester);
            formData.append('reason', data.reason);
            formData.append('remarks', data.remarks);
            formData.append('studentId', studentId);
            formData.append('studentEmail', studentData?.email);
            formData.append('studentName', `${studentData?.first_name} ${studentData?.last_name}`);

            if (selectedFile) {
                formData.append('file', selectedFile);
            }

            const response = await axiosSecure.post('/student-meetings', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            Swal.fire({
                title: 'Success!',
                text: 'Meeting scheduled successfully!',
                icon: 'success',
                confirmButtonText: 'OK',
                confirmButtonColor: '#0d9488',
            });

            queryClient.invalidateQueries(['studentMeetings', studentId]);
            reset();
            setSelectedFile(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }

            setFocusedFields({
                title: false,
                semester: false,
                reason: false,
                remarks: false
            });
        } catch (error) {
            console.error("Error scheduling meeting:", error);
            Swal.fire({
                title: 'Error!',
                text: error.response?.data?.error || "Failed to schedule meeting",
                icon: 'error',
                confirmButtonText: 'OK',
                confirmButtonColor: '#dc2626',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Watch form values for dropdown display
    const formValues = watch();

    // Handle focus and blur events
    const handleFocus = (field) => {
        setFocusedFields(prev => ({ ...prev, [field]: true }));
    };

    const handleBlur = (field) => {
        setFocusedFields(prev => ({ ...prev, [field]: !!formValues[field] }));
    };

    const toggleRowExpansion = (id, e) => {
        setExpandedRow(expandedRow === id ? null : id);
    };

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Meeting With Student | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-2 shadow-md">
                Meeting With Student
            </h2>

            <div className="container mx-auto grid grid-cols-1 lg:grid-cols-4 gap-5 px-4">
                {/* Form Section */}
                <div className="lg:col-span-1 bg-white rounded-xl shadow-lg border border-gray-200 p-4">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="h-7 w-1 bg-teal-500 rounded-full"></div>
                        <h3 className="text-xl font-bold">
                            Meeting Details
                        </h3>
                    </div>

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        {/* Title Field */}
                        <div className="relative">
                            <label
                                className={`absolute left-0 transition-all duration-200 pointer-events-none ${focusedFields.title || formValues.title
                                    ? "top-0 text-sm text-teal-600 font-medium"
                                    : "top-5 text-base"
                                    }`}
                            >
                                Meeting Title <span className="text-red-500">*</span>
                            </label>
                            <input
                                {...register("title", { required: "Meeting title is required" })}
                                className={`w-full pt-5 pb-1 px-0 border-0 border-b-2 ${errors.title
                                    ? "border-red-500"
                                    : focusedFields.title
                                        ? "border-teal-500"
                                        : "border-gray-500"
                                    } focus:outline-none focus:ring-0 focus:border-teal-500 bg-transparent`}
                                onFocus={() => handleFocus('title')}
                                onBlur={() => handleBlur('title')}
                            />
                            {errors.title && (
                                <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
                            )}
                        </div>

                        {/* Semester Dropdown */}
                        <div className="relative" ref={dropdownRefs.semester}>
                            <label
                                className={`absolute left-0 transition-all duration-200 pointer-events-none ${focusedFields.semester || formValues.semester
                                    ? "top-0 text-sm text-teal-600 font-medium"
                                    : "top-5 text-base"
                                    }`}
                            >
                                Semester <span className="text-red-500">*</span>
                            </label>
                            <div
                                className={`w-full pt-5 pb-1 px-0 border-b-2 ${errors.semester
                                    ? "border-red-500"
                                    : focusedFields.semester || dropdownOpen.semester
                                        ? "border-teal-500"
                                        : "border-gray-500"
                                    } flex items-center justify-between cursor-pointer bg-transparent`}
                                onClick={() => toggleDropdown('semester')}
                            >
                                <span className={formValues.semester ? "text-gray-800" : "text-transparent"}>
                                    {formValues.semester || "Select semester"}
                                </span>
                                <FaChevronDown className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${dropdownOpen.semester ? "transform rotate-180 text-teal-500" : ""}`} />
                            </div>
                            <input
                                type="hidden"
                                {...register("semester", { required: "Semester is required" })}
                            />
                            {errors.semester && (
                                <p className="mt-1 text-sm text-red-600">{errors.semester.message}</p>
                            )}
                            {dropdownOpen.semester && (
                                <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg py-1 max-h-40 overflow-auto">
                                    {semesterOptions.map((option) => (
                                        <div
                                            key={option}
                                            className={`px-4 py-2 hover:bg-teal-50 cursor-pointer ${formValues.semester === option ? "bg-teal-50 text-teal-600" : "text-gray-700"}`}
                                            onClick={() => handleSelect('semester', option)}
                                        >
                                            {option}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Reason Dropdown */}
                        <div className="relative" ref={dropdownRefs.reason}>
                            <label
                                className={`absolute left-0 transition-all duration-200 pointer-events-none ${focusedFields.reason || formValues.reason
                                    ? "top-0 text-sm text-teal-600 font-medium"
                                    : "top-5 text-base"
                                    }`}
                            >
                                Reason for Meeting <span className="text-red-500">*</span>
                            </label>
                            <div
                                className={`w-full pt-5 pb-1 px-0 border-b-2 ${errors.reason
                                    ? "border-red-500"
                                    : focusedFields.reason || dropdownOpen.reason
                                        ? "border-teal-500"
                                        : "border-gray-500"
                                    } flex items-center justify-between cursor-pointer bg-transparent`}
                                onClick={() => toggleDropdown('reason')}
                            >
                                <span className={formValues.reason ? "text-gray-800" : "text-transparent"}>
                                    {formValues.reason || "Select reason"}
                                </span>
                                <FaChevronDown className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${dropdownOpen.reason ? "transform rotate-180 text-teal-500" : ""}`} />
                            </div>
                            <input
                                type="hidden"
                                {...register("reason", { required: "Reason is required" })}
                            />
                            {errors.reason && (
                                <p className="mt-1 text-sm text-red-600">{errors.reason.message}</p>
                            )}
                            {dropdownOpen.reason && (
                                <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg py-1 max-h-40 overflow-auto">
                                    {reasonOptions.map((option) => (
                                        <div
                                            key={option}
                                            className={`px-4 py-2 hover:bg-teal-50 cursor-pointer ${formValues.reason === option ? "bg-teal-50 text-teal-600" : "text-gray-700"}`}
                                            onClick={() => handleSelect('reason', option)}
                                        >
                                            {option}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Remarks Field */}
                        <div className="relative">
                            <label
                                className={`absolute left-0 transition-all duration-200 pointer-events-none ${focusedFields.remarks || formValues.remarks
                                    ? "top-0 text-sm text-teal-600 font-medium bg-white"
                                    : "top-5 text-base"
                                    }`}
                            >
                                Remarks/Comments <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                rows={3}
                                {...register("remarks", { required: "Remarks are required" })}
                                className={`w-full pt-5 pb-1 px-0 border-0 border-b-2 ${errors.remarks
                                    ? "border-red-500"
                                    : focusedFields.remarks
                                        ? "border-teal-500"
                                        : "border-gray-500"
                                    } focus:outline-none focus:ring-0 focus:border-teal-500 bg-transparent`}
                                onFocus={() => handleFocus('remarks')}
                                onBlur={() => handleBlur('remarks')}
                            />
                            {errors.remarks && (
                                <p className="mt-1 text-sm text-red-600">{errors.remarks.message}</p>
                            )}
                        </div>

                        {/* File Upload Field */}
                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-gray-700">
                                Attach File (Optional)
                            </label>
                            <div className="flex items-center gap-3">
                                <label className="flex-1">
                                    <div className={`flex items-center justify-between px-4 py-2 border-2 border-dashed rounded-lg cursor-pointer ${selectedFile ? "border-teal-500 bg-teal-50" : "border-gray-300 hover:border-teal-500"}`}>
                                        <div className="flex items-center gap-2">
                                            <FaPaperclip className="text-gray-500" />
                                            <span className="text-sm truncate max-w-[180px]">
                                                {selectedFile ? selectedFile.name : "Choose a file"}
                                            </span>
                                        </div>
                                        <span className="text-xs text-gray-500">
                                            {selectedFile ? formatFileSize(selectedFile.size) : "Max 5MB"}
                                        </span>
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
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setPreviewFile(selectedFile)}
                                            className="p-2 text-teal-600 hover:text-teal-800"
                                            title="Preview file"
                                        >
                                            <FaEye />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={removeFile}
                                            className="p-2 text-red-500 hover:text-red-700"
                                            title="Remove file"
                                        >
                                            <FaTimes />
                                        </button>
                                    </div>
                                )}
                            </div>
                            <p className="text-xs text-gray-500">
                                Supported formats: PDF, DOC, DOCX, JPG, PNG (max 5MB)
                            </p>
                        </div>

                        {/* Form Actions */}
                        <div className="flex justify-between gap-4 pt-5">
                            <button
                                type="button"
                                onClick={() => {
                                    reset();
                                    setSelectedFile(null);
                                    if (fileInputRef.current) {
                                        fileInputRef.current.value = '';
                                    }
                                    setFocusedFields({
                                        title: false,
                                        semester: false,
                                        reason: false,
                                        remarks: false
                                    });
                                }}
                                className="px-6 py-2.5 border border-gray-400 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all duration-100"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-5 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-100"
                            >
                                {isSubmitting ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Scheduling...
                                    </span>
                                ) : (
                                    "Schedule Meeting"
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Table Section */}
                <div className="lg:col-span-3 bg-white rounded-xl shadow-lg border border-gray-200 p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-indigo-500 rounded-full"></div>
                            <h3 className="text-xl font-bold">
                                Meeting List with Student
                            </h3>
                        </div>

                        {/* Search Box */}
                        <div className="w-full md:w-5/12 lg:w-4/12">
                            <div className="relative w-full">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <FaSearch className="text-gray-400" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search meetings for the semester or a reason..."
                                    className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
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

                    {isLoading ? (
                        <div className="flex justify-center items-center h-96">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
                        </div>
                    ) : isError ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium text-gray-900">Failed to load meetings</h4>
                            <p className="mt-1">Please try again later</p>
                        </div>
                    ) : filteredMeetings.length === 0 ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium text-gray-900">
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
                                    className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
                                >
                                    Clear Search
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-y-auto rounded-lg border border-gray-200">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-teal-600 text-white">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">SL</th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Semester</th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Title</th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Reason</th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Remarks</th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Attachment</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {filteredMeetings.map((meeting, index) => (
                                        <React.Fragment key={meeting.id}>
                                            <tr
                                                key={meeting.id}
                                                className={`hover:bg-teal-50 transition-colors duration-150 cursor-pointer ${expandedRow === meeting.id ? 'bg-teal-50' : ''
                                                    }`}
                                                onClick={(e) => toggleRowExpansion(meeting.id, e)}
                                            >
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">{index + 1}</td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">{meeting.semester}</td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">{meeting.title}</td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">{meeting.reason}</td>
                                                <td className="px-6 py-3 text-sm">
                                                    {meeting.remarks ? (
                                                        <span className="line-clamp-1">{meeting.remarks}</span>
                                                    ) : '-'}
                                                </td>
                                                <td className="px-6 py-3 text-sm">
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
                                                            {/* <span className="text-xs text-gray-600 ml-1">
                                                                ({meeting.file_size ? formatFileSize(meeting.file_size) : 'N/A'})
                                                            </span> */}
                                                        </button>
                                                    ) : 'N/A'}
                                                </td>
                                            </tr>

                                            {expandedRow === meeting.id && (
                                                <tr className="bg-teal-50">
                                                    <td colSpan="6" className="px-3 py-3 border">
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            exit={{ opacity: 0, height: 0 }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                <h4 className="font-bold text-teal-800 mb-2">Meeting Details:</h4>
                                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                    <div className="space-y-2">
                                                                        <p><span className="font-semibold">Student ID:</span> {meeting.student_id}</p>
                                                                        <p><span className="font-semibold">Semester:</span> {meeting.semester}</p>
                                                                        <p><span className="font-semibold">Title:</span> {meeting.title}</p>
                                                                        <p><span className="font-semibold">Reason:</span> {meeting.reason}</p>
                                                                        <p><span className="font-semibold">Date:</span> {new Date(meeting.created_at).toLocaleDateString()}</p>
                                                                    </div>
                                                                    <div>
                                                                        <div>
                                                                            <h4 className="font-bold text-teal-800 mb-1">Full Remarks:</h4>
                                                                            <p className="text-gray-700 whitespace-pre-line">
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









// // ⚠️Please don't remove without permission.
// import { Helmet } from "react-helmet-async";
// import { useParams } from "react-router-dom";
// import { FaChevronDown, FaSearch, FaTimes, FaPaperclip, FaEye, FaDownload } from "react-icons/fa";
// import { useState, useRef, useEffect } from "react";
// import { useQuery, useQueryClient } from "@tanstack/react-query";
// import { useForm } from "react-hook-form";
// import useAxiosSecure from "../../../Hooks/useAxiosSecure";
// import Swal from "sweetalert2";

// const MeetingWithStudent = () => {
//     const { studentId } = useParams();
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const [isSubmitting, setIsSubmitting] = useState(false);
//     const [searchTerm, setSearchTerm] = useState("");
//     const [selectedFile, setSelectedFile] = useState(null);
//     const [previewFile, setPreviewFile] = useState(null);
//     const fileInputRef = useRef(null);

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

//     const [focusedFields, setFocusedFields] = useState({
//         title: false,
//         semester: false,
//         reason: false,
//         remarks: false
//     });

//     const dropdownRefs = {
//         semester: useRef(null),
//         reason: useRef(null)
//     };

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
//         `Spring ${currentYear}`,
//         `Summer ${currentYear}`,
//         `Fall ${currentYear}`,
//         `Spring ${currentYear + 1}`,
//         `Summer ${currentYear + 1}`,
//         `Fall ${currentYear + 1}`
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
//                     responseType: 'blob' // Important for file downloads
//                 }
//             );

//             // Create a blob from the response
//             const blob = new Blob([response.data], {
//                 type: response.headers['content-type']
//             });

//             // Create a temporary URL for the blob
//             const url = window.URL.createObjectURL(blob);

//             // Create a temporary anchor element to trigger the download
//             const a = document.createElement('a');
//             a.href = url;
//             a.download = fileName || 'meeting_attachment';
//             document.body.appendChild(a);
//             a.click();

//             // Clean up
//             window.URL.revokeObjectURL(url);
//             document.body.removeChild(a);
//         } catch (error) {
//             console.error('Error downloading file:', error);
//             Swal.fire({
//                 title: 'Download Failed',
//                 text: 'Could not download the file. Please try again later.',
//                 icon: 'error',
//                 confirmButtonText: 'OK',
//                 confirmButtonColor: '#dc2626',
//             });
//         }
//     };

//     // Handle click outside dropdown
//     useEffect(() => {
//         const handleClickOutside = (event) => {
//             Object.keys(dropdownRefs).forEach(key => {
//                 if (dropdownRefs[key].current && !dropdownRefs[key].current.contains(event.target)) {
//                     setDropdownOpen(prev => ({ ...prev, [key]: false }));
//                     setFocusedFields(prev => ({
//                         ...prev,
//                         [key]: !!watch()[key]
//                     }));
//                 }
//             });
//         };

//         document.addEventListener("mousedown", handleClickOutside);
//         return () => document.removeEventListener("mousedown", handleClickOutside);
//     }, [watch]);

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
//         setFocusedFields(prev => ({ ...prev, [field]: true }));
//     };

//     // Toggle dropdown
//     const toggleDropdown = (field) => {
//         setDropdownOpen(prev => ({
//             ...prev,
//             [field]: !prev[field]
//         }));
//         setFocusedFields(prev => ({ ...prev, [field]: true }));
//     };

//     // Handle file selection
//     const handleFileChange = (event) => {
//         const file = event.target.files[0];
//         if (file) {
//             // Check file size (5MB limit)
//             if (file.size > 5 * 1024 * 1024) {
//                 Swal.fire({
//                     title: 'File too large',
//                     text: 'Please select a file smaller than 5MB',
//                     icon: 'error',
//                     confirmButtonText: 'OK',
//                     confirmButtonColor: '#dc2626',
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

//     // Format file size like "102.9 KB"
//     const formatFileSize = (bytes) => {
//         if (bytes === 0) return '0 Bytes';
//         const k = 1024;
//         const sizes = ['Bytes', 'KB', 'MB', 'GB'];
//         const i = Math.floor(Math.log(bytes) / Math.log(k));
//         const size = (bytes / Math.pow(k, i)).toFixed(1);
//         return `${size} ${sizes[i]}`;
//     };

//     // Form submission handler
//     const onSubmit = async (data) => {
//         setIsSubmitting(true);
//         try {
//             // Create FormData for file upload
//             const formData = new FormData();
//             formData.append('title', data.title);
//             formData.append('semester', data.semester);
//             formData.append('reason', data.reason);
//             formData.append('remarks', data.remarks);
//             formData.append('studentId', studentId);
//             formData.append('studentEmail', studentData?.email);
//             formData.append('studentName', `${studentData?.first_name} ${studentData?.last_name}`);

//             if (selectedFile) {
//                 formData.append('file', selectedFile);
//             }

//             // Post meeting data with file
//             const response = await axiosSecure.post('/student-meetings', formData, {
//                 headers: {
//                     'Content-Type': 'multipart/form-data'
//                 }
//             });

//             Swal.fire({
//                 title: 'Success!',
//                 text: 'Meeting scheduled successfully!',
//                 icon: 'success',
//                 confirmButtonText: 'OK',
//                 confirmButtonColor: '#0d9488',
//             });

//             queryClient.invalidateQueries(['studentMeetings', studentId]);
//             reset();
//             setSelectedFile(null);
//             if (fileInputRef.current) {
//                 fileInputRef.current.value = '';
//             }

//             // Reset focus states
//             setFocusedFields({
//                 title: false,
//                 semester: false,
//                 reason: false,
//                 remarks: false
//             });
//         } catch (error) {
//             console.error("Error scheduling meeting:", error);
//             Swal.fire({
//                 title: 'Error!',
//                 text: error.response?.data?.error || "Failed to schedule meeting",
//                 icon: 'error',
//                 confirmButtonText: 'OK',
//                 confirmButtonColor: '#dc2626',
//             });
//         } finally {
//             setIsSubmitting(false);
//         }
//     };

//     // Watch form values for dropdown display
//     const formValues = watch();

//     // Handle focus and blur events
//     const handleFocus = (field) => {
//         setFocusedFields(prev => ({ ...prev, [field]: true }));
//     };

//     const handleBlur = (field) => {
//         setFocusedFields(prev => ({ ...prev, [field]: !!formValues[field] }));
//     };

//     return (
//         <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
//             <Helmet>
//                 <title>Meeting With Student | Smart Mentoring System</title>
//             </Helmet>

//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-3 shadow-md">
//                 Meeting With Student
//             </h2>

//             <div className="w-full mx-auto grid grid-cols-1 lg:grid-cols-4 gap-5 px-4">
//                 {/* Form Section */}
//                 <div className="lg:col-span-1 bg-white rounded-xl shadow-lg border border-gray-200 p-4">
//                     <div className="flex items-center gap-3 mb-6">
//                         <div className="h-7 w-1 bg-teal-500 rounded-full"></div>
//                         <h3 className="text-xl font-bold">
//                             Meeting Details
//                         </h3>
//                     </div>

//                     <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
//                         {/* Title Field */}
//                         <div className="relative">
//                             <label
//                                 className={`absolute left-0 transition-all duration-200 pointer-events-none ${focusedFields.title || formValues.title
//                                     ? "top-0 text-sm text-teal-600 font-medium"
//                                     : "top-5 text-base"
//                                     }`}
//                             >
//                                 Meeting Title <span className="text-red-500">*</span>
//                             </label>
//                             <input
//                                 {...register("title", { required: "Meeting title is required" })}
//                                 className={`w-full pt-5 pb-1 px-0 border-0 border-b-2 ${errors.title
//                                     ? "border-red-500"
//                                     : focusedFields.title
//                                         ? "border-teal-500"
//                                         : "border-gray-500"
//                                     } focus:outline-none focus:ring-0 focus:border-teal-500 bg-transparent`}
//                                 onFocus={() => handleFocus('title')}
//                                 onBlur={() => handleBlur('title')}
//                             />
//                             {errors.title && (
//                                 <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
//                             )}
//                         </div>

//                         {/* Semester Dropdown */}
//                         <div className="relative" ref={dropdownRefs.semester}>
//                             <label
//                                 className={`absolute left-0 transition-all duration-200 pointer-events-none ${focusedFields.semester || formValues.semester
//                                     ? "top-0 text-sm text-teal-600 font-medium"
//                                     : "top-5 text-base"
//                                     }`}
//                             >
//                                 Semester <span className="text-red-500">*</span>
//                             </label>
//                             <div
//                                 className={`w-full pt-5 pb-1 px-0 border-b-2 ${errors.semester
//                                     ? "border-red-500"
//                                     : focusedFields.semester || dropdownOpen.semester
//                                         ? "border-teal-500"
//                                         : "border-gray-500"
//                                     } flex items-center justify-between cursor-pointer bg-transparent`}
//                                 onClick={() => toggleDropdown('semester')}
//                             >
//                                 <span className={formValues.semester ? "text-gray-800" : "text-transparent"}>
//                                     {formValues.semester || "Select semester"}
//                                 </span>
//                                 <FaChevronDown className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${dropdownOpen.semester ? "transform rotate-180 text-teal-500" : ""}`} />
//                             </div>
//                             <input
//                                 type="hidden"
//                                 {...register("semester", { required: "Semester is required" })}
//                             />
//                             {errors.semester && (
//                                 <p className="mt-1 text-sm text-red-600">{errors.semester.message}</p>
//                             )}
//                             {dropdownOpen.semester && (
//                                 <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg py-1 max-h-40 overflow-auto">
//                                     {semesterOptions.map((option) => (
//                                         <div
//                                             key={option}
//                                             className={`px-4 py-2 hover:bg-teal-50 cursor-pointer ${formValues.semester === option ? "bg-teal-50 text-teal-600" : "text-gray-700"}`}
//                                             onClick={() => handleSelect('semester', option)}
//                                         >
//                                             {option}
//                                         </div>
//                                     ))}
//                                 </div>
//                             )}
//                         </div>

//                         {/* Reason Dropdown */}
//                         <div className="relative" ref={dropdownRefs.reason}>
//                             <label
//                                 className={`absolute left-0 transition-all duration-200 pointer-events-none ${focusedFields.reason || formValues.reason
//                                     ? "top-0 text-sm text-teal-600 font-medium"
//                                     : "top-5 text-base"
//                                     }`}
//                             >
//                                 Reason for Meeting <span className="text-red-500">*</span>
//                             </label>
//                             <div
//                                 className={`w-full pt-5 pb-1 px-0 border-b-2 ${errors.reason
//                                     ? "border-red-500"
//                                     : focusedFields.reason || dropdownOpen.reason
//                                         ? "border-teal-500"
//                                         : "border-gray-500"
//                                     } flex items-center justify-between cursor-pointer bg-transparent`}
//                                 onClick={() => toggleDropdown('reason')}
//                             >
//                                 <span className={formValues.reason ? "text-gray-800" : "text-transparent"}>
//                                     {formValues.reason || "Select reason"}
//                                 </span>
//                                 <FaChevronDown className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${dropdownOpen.reason ? "transform rotate-180 text-teal-500" : ""}`} />
//                             </div>
//                             <input
//                                 type="hidden"
//                                 {...register("reason", { required: "Reason is required" })}
//                             />
//                             {errors.reason && (
//                                 <p className="mt-1 text-sm text-red-600">{errors.reason.message}</p>
//                             )}
//                             {dropdownOpen.reason && (
//                                 <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg py-1 max-h-40 overflow-auto">
//                                     {reasonOptions.map((option) => (
//                                         <div
//                                             key={option}
//                                             className={`px-4 py-2 hover:bg-teal-50 cursor-pointer ${formValues.reason === option ? "bg-teal-50 text-teal-600" : "text-gray-700"}`}
//                                             onClick={() => handleSelect('reason', option)}
//                                         >
//                                             {option}
//                                         </div>
//                                     ))}
//                                 </div>
//                             )}
//                         </div>

//                         {/* Remarks Field */}
//                         <div className="relative">
//                             <label
//                                 className={`absolute left-0 transition-all duration-200 pointer-events-none ${focusedFields.remarks || formValues.remarks
//                                     ? "top-0 text-sm text-teal-600 font-medium bg-white"
//                                     : "top-5 text-base"
//                                     }`}
//                             >
//                                 Remarks/Comments <span className="text-red-500">*</span>
//                             </label>
//                             <textarea
//                                 rows={3}
//                                 {...register("remarks", { required: "Remarks are required" })}
//                                 className={`w-full pt-5 pb-1 px-0 border-0 border-b-2 ${errors.remarks
//                                     ? "border-red-500"
//                                     : focusedFields.remarks
//                                         ? "border-teal-500"
//                                         : "border-gray-500"
//                                     } focus:outline-none focus:ring-0 focus:border-teal-500 bg-transparent`}
//                                 onFocus={() => handleFocus('remarks')}
//                                 onBlur={() => handleBlur('remarks')}
//                             />
//                             {errors.remarks && (
//                                 <p className="mt-1 text-sm text-red-600">{errors.remarks.message}</p>
//                             )}
//                         </div>

//                         {/* File Upload Field */}
//                         <div className="space-y-2">
//                             <label className="block text-sm font-medium text-gray-700">
//                                 Attach File (Optional)
//                             </label>
//                             <div className="flex items-center gap-3">
//                                 <label className="flex-1">
//                                     <div className={`flex items-center justify-between px-4 py-2 border-2 border-dashed rounded-lg cursor-pointer ${selectedFile ? "border-teal-500 bg-teal-50" : "border-gray-300 hover:border-teal-500"}`}>
//                                         <div className="flex items-center gap-2">
//                                             <FaPaperclip className="text-gray-500" />
//                                             <span className="text-sm truncate max-w-[180px]">
//                                                 {selectedFile ? selectedFile.name : "Choose a file"}
//                                             </span>
//                                         </div>
//                                         <span className="text-xs text-gray-500">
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
//                             <p className="text-xs text-gray-500">
//                                 Supported formats: PDF, DOC, DOCX, JPG, PNG (max 5MB)
//                             </p>
//                         </div>

//                         {/* Form Actions */}
//                         <div className="flex justify-between gap-4 pt-5">
//                             <button
//                                 type="button"
//                                 onClick={() => {
//                                     reset();
//                                     setSelectedFile(null);
//                                     if (fileInputRef.current) {
//                                         fileInputRef.current.value = '';
//                                     }
//                                     setFocusedFields({
//                                         title: false,
//                                         semester: false,
//                                         reason: false,
//                                         remarks: false
//                                     });
//                                 }}
//                                 className="px-6 py-2.5 border border-gray-400 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all duration-100"
//                             >
//                                 Cancel
//                             </button>
//                             <button
//                                 type="submit"
//                                 disabled={isSubmitting}
//                                 className="px-5 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-100"
//                             >
//                                 {isSubmitting ? (
//                                     <span className="flex items-center justify-center gap-2">
//                                         <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                             <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                             <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                         </svg>
//                                         Scheduling...
//                                     </span>
//                                 ) : (
//                                     "Schedule Meeting"
//                                 )}
//                             </button>
//                         </div>
//                     </form>
//                 </div>

//                 {/* Table Section */}
//                 <div className="lg:col-span-3 bg-white rounded-xl shadow-lg border border-gray-200 p-4">
//                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                         <div className="flex items-center gap-3">
//                             <div className="h-7 w-1 bg-indigo-500 rounded-full"></div>
//                             <h3 className="text-xl font-bold">
//                                 Meeting List with Student
//                             </h3>
//                         </div>

//                         {/* Search Box */}
//                         <div className="w-full md:w-5/12 lg:w-4/12">
//                             <div className="relative w-full">
//                                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                     <FaSearch className="text-gray-400" />
//                                 </div>
//                                 <input
//                                     type="text"
//                                     placeholder="Search meetings for the semester or a reason..."
//                                     className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
//                                     value={searchTerm}
//                                     onChange={(e) => setSearchTerm(e.target.value)}
//                                 />
//                                 {searchTerm && (
//                                     <button
//                                         onClick={() => setSearchTerm("")}
//                                         className="absolute inset-y-0 right-0 pr-3 flex items-center"
//                                     >
//                                         <FaTimes className="text-gray-400 hover:text-gray-600" />
//                                     </button>
//                                 )}
//                             </div>
//                         </div>
//                     </div>

//                     {isLoading ? (
//                         <div className="flex justify-center items-center h-96">
//                             <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
//                         </div>
//                     ) : isError ? (
//                         <div className="text-center py-12">
//                             <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
//                             </svg>
//                             <h4 className="mt-2 text-lg font-medium text-gray-900">Failed to load meetings</h4>
//                             <p className="mt-1">Please try again later</p>
//                         </div>
//                     ) : filteredMeetings.length === 0 ? (
//                         <div className="text-center py-12">
//                             <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
//                             </svg>
//                             <h4 className="mt-2 text-lg font-medium text-gray-900">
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
//                                     className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
//                                 >
//                                     Clear Search
//                                 </button>
//                             )}
//                         </div>
//                     ) : (
//                         <div className="overflow-y-auto rounded-lg border border-gray-200">
//                             <table className="min-w-full divide-y divide-gray-200">
//                                 <thead className="bg-teal-600 text-white">
//                                     <tr>
//                                         <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">SL</th>
//                                         <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Semester</th>
//                                         <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Title</th>
//                                         <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Reason</th>
//                                         <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Remarks</th>
//                                         <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Attachment</th>
//                                     </tr>
//                                 </thead>
//                                 <tbody className="divide-y divide-gray-200">
//                                     {filteredMeetings.map((meeting, index) => (
//                                         <tr key={meeting.id} className="hover:bg-teal-50 transition-colors duration-150">
//                                             <td className="px-6 py-3 whitespace-nowrap text-sm">{index + 1}</td>
//                                             <td className="px-6 py-3 whitespace-nowrap text-sm">{meeting.semester}</td>
//                                             <td className="px-6 py-3 whitespace-nowrap text-sm">{meeting.title}</td>
//                                             <td className="px-6 py-3 whitespace-nowrap text-sm">{meeting.reason}</td>
//                                             <td className="px-6 py-3 text-sm">{meeting.remarks || '-'}</td>
//                                             <td className="px-6 py-3 text-sm">
//                                                 {meeting.file_name ? (
//                                                     <button
//                                                         onClick={() => handleDownloadFile(meeting.id, meeting.file_name)}
//                                                         className="text-teal-600 hover:text-teal-800 flex items-center gap-1"
//                                                     >
//                                                         <FaDownload />
//                                                         <span className="">Download</span>
//                                                         <span className="text-xs text-gray-600 ml-1">
//                                                             ({meeting.file_size ? formatFileSize(meeting.file_size) : 'N/A'})
//                                                         </span>
//                                                     </button>
//                                                 ) : '-'}
//                                             </td>
//                                         </tr>
//                                     ))}
//                                 </tbody>
//                             </table>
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