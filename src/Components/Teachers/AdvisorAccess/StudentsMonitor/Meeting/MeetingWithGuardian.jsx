import { Helmet } from "react-helmet-async";
import { useParams } from "react-router-dom";
import { FiUser, FiBook, FiSend, FiChevronDown } from "react-icons/fi";
import { FaSearch } from "react-icons/fa";
import React, { useState, useRef, useEffect, useContext } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { GiCheckMark } from "react-icons/gi";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import { AuthContext } from "../../../../../Providers/AuthProviders";

const MeetingWithGuardian = () => {
    const { studentId } = useParams();
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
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
            guardianType: '',
            reason: '',
            remarks: '',
            title: '',
            phoneNumber: ''
        }
    });

    const [dropdownOpen, setDropdownOpen] = useState({
        semester: false,
        guardianType: false,
        reason: false
    });

    const dropdownRefs = {
        semester: useRef(null),
        guardianType: useRef(null),
        reason: useRef(null)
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

    // Fetch student data to get guardian numbers
    const { data: studentData } = useQuery({
        queryKey: ['studentData', studentId],
        queryFn: async () => {
            const response = await axiosSecure.get(`/users/by-user-id/${studentId}`);
            return response.data;
        }
    });

    // Get guardian numbers and names from student data
    const guardianInfo = {
        "Father": {
            name: studentData?.fathers_name || 'Father',
            number: studentData?.fathers_number || '',
            occupation: studentData?.fathers_occupation || ''
        },
        "Mother": {
            name: studentData?.mothers_name || 'Mother',
            number: studentData?.mothers_number || '',
            occupation: studentData?.mothers_occupation || ''
        },
        "Local Guardian": {
            name: studentData?.local_guardian_name || 'Local Guardian',
            number: studentData?.local_guardian_number || '',
            occupation: studentData?.local_guardian_occupation || ''
        }
    };

    const currentYear = new Date().getFullYear();
    const semesterOptions = [
        `Spring ${currentYear}`,
        `Summer ${currentYear}`,
        `Fall ${currentYear}`,
        `Spring ${currentYear + 1}`,
        `Summer ${currentYear + 1}`,
        `Fall ${currentYear + 1}`
    ];

    const guardianTypeOptions = [
        "Father",
        "Mother",
        "Local Guardian",
        "Other"
    ];

    const reasonOptions = [
        "Academic Performance",
        "Behavioral Issues",
        "Attendance Problems",
        "Financial Matters",
        "Personal Issues",
        "Other"
    ];

    // Update phone number when guardian type changes
    useEffect(() => {
        const guardianType = watch('guardianType');
        if (guardianType && guardianType !== 'Other' && guardianInfo[guardianType]?.number) {
            setValue('phoneNumber', guardianInfo[guardianType].number);
        } else {
            setValue('phoneNumber', '');
        }
    }, [watch('guardianType')]);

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

    // Handle form cancel
    const handleFormCancel = () => {
        reset();
    };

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

    // Form submission handler
    const onSubmit = async (data) => {
        setIsSubmitting(true);

        Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Scheduling<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
            html: 'Please wait while we scheduled meeting',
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
            // Get guardian info based on type
            const guardian = data.guardianType !== 'Other' ?
                guardianInfo[data.guardianType] :
                { name: 'Other Guardian', number: data.phoneNumber };

            // Schedule the meeting
            await axiosSecure.post('/guardian-meetings', {
                studentId,
                // semester: data.semester,
                semester: studentData?.semester || 'Not specified',
                guardian_type: data.guardianType,
                guardian_name: guardian.name,
                guardian_phone: guardian.number,
                guardian_occupation: guardian.occupation || '',
                reason: data.reason,
                title: data.title,
                remarks: data.remarks || '',
                phone_number: guardian.number,
                mentor_id: user?.user_id,
                mentor_email: user?.email,
                mentor_name: formatName(user) || 'Not specified'
            });

            // Then send SMS to guardian if number exists
            if (guardian.number) {
                try {
                    await axiosSecure.post('/send-sms', {
                        phoneNumber: guardian.number,
                        message: `Dear ${guardian.name},\n\n--Meeting Scheduled--\nTitle: ${data.title}\nReason: ${data.reason}\nComments: ${data.remarks || 'None'}\n\n${formatName(user) || 'Mentor'} (Mentor)\nDaffodil International University (DIU)`
                    });

                    Swal.fire({
                        title: "Success!",
                        text: "Meeting scheduled successfully and SMS sent to guardian!",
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
                } catch (smsError) {
                    console.error("Failed to send SMS:", smsError);
                    Swal.fire({
                        title: 'Meeting Scheduled!',
                        text: 'Meeting was scheduled but SMS could not be sent to guardian.',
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
            } else {
                Swal.fire({
                    title: "Success!",
                    text: "Meeting scheduled successfully! (No SMS sent - guardian number not available).",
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
            }

            queryClient.invalidateQueries(['guardianMeetings', studentId]);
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

    // Fetch meetings data
    const { data: meetings = [], isLoading, isError } = useQuery({
        queryKey: ['guardianMeetings', studentId],
        queryFn: async () => {
            const response = await axiosSecure.get(`/guardian-meetings/${studentId}`);
            return response.data;
        },
        refetchOnWindowFocus: false,
    });

    // Filter meetings based on search term
    const filteredMeetings = meetings.filter(meeting => {
        return searchTerm === "" ||
            meeting.semester.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.reason.toLowerCase().includes(searchTerm.toLowerCase());
    });

    const toggleRowExpansion = (id, e) => {
        setExpandedRow(expandedRow === id ? null : id);
    };

    return (
        <div className='pt-16 pb-8 min-h-screen'>
            <Helmet>
                <title>Meeting With Guardian | Student Monitoring | Advisor Access | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Meeting With Guardian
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
                        Schedule Meeting with Guardian
                    </h3>

                    {/* Student Info */}
                    {studentData && (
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

                        {/* Semester Selection
                        <div>
                            <label className="block font-medium mb-2 ml-1">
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
                                            className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${isMobile ? 'mt-1 top-full' : 'bottom-full mb-2'
                                                }`}
                                        >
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

                        {/* Guardian Type Selection */}
                        <div>
                            <label className="block font-medium mb-2">
                                Guardian Type <span className="text-red-500">*</span>
                            </label>
                            <div className="relative" ref={dropdownRefs.guardianType}>
                                <button
                                    type="button"
                                    onClick={() => toggleDropdown('guardianType')}
                                    className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                >
                                    <div className="flex items-center">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                        </div>
                                        <span className="truncate capitalize pl-12">
                                            {formValues.guardianType || <span className="text-gray-600">Select Guardian Type</span>}
                                        </span>
                                    </div>
                                    <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.guardianType ? 'transform rotate-180' : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {dropdownOpen.guardianType && (
                                        <motion.div
                                            initial={{ opacity: 0, x: 10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 10 }}
                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                            className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${isMobile ? 'mt-1 top-full' : 'bottom-full mb-2'
                                                }`}
                                        >
                                            {guardianTypeOptions.length > 0 ? (
                                                guardianTypeOptions.map((option) => (
                                                    <div
                                                        key={option}
                                                        onClick={() => handleSelect('guardianType', option)}
                                                        className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${formValues.guardianType === option ? 'bg-teal-50' : ''}`}
                                                    >
                                                        <div className="flex justify-between items-center">
                                                            <span>
                                                                {option}
                                                            </span>
                                                            {formValues.guardianType === option && (
                                                                <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                    <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="px-4 py-2">No guardian types available</div>
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* Guardian Info Display */}
                        {formValues.guardianType && formValues.guardianType !== 'Other' && guardianInfo[formValues.guardianType] && (
                            <div className="bg-teal-50 p-4 rounded-lg border border-teal-300 text-sm shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)]">
                                <h4 className="font-medium text-teal-800 mb-1">
                                    {guardianInfo[formValues.guardianType].name}
                                </h4>
                                <p>
                                    Phone: {guardianInfo[formValues.guardianType].number || 'Not available'}
                                </p>
                                {guardianInfo[formValues.guardianType].occupation && (
                                    <p>
                                        Occupation: {guardianInfo[formValues.guardianType].occupation || 'Not available'}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Custom Phone Number Field - Show only if guardian type is "Other" */}
                        {formValues.guardianType === 'Other' && (
                            <div>
                                <label className="block font-medium mb-2">
                                    Guardian Phone Number <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        {...register("phoneNumber", {
                                            required: "Phone number is required",
                                            pattern: {
                                                value: /^[0-9]{11}$/,
                                                message: "Please enter a valid 11-digit phone number"
                                            }
                                        })}
                                        className="block w-full pl-3 pr-3 py-3 rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        placeholder="Enter guardian phone number"
                                    />
                                    {errors.phoneNumber && (
                                        <p className="mt-1 text-sm text-red-600">{errors.phoneNumber.message}</p>
                                    )}
                                </div>
                            </div>
                        )}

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
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                            className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${isMobile ? 'mt-1 top-full' : 'bottom-full mb-2'
                                                }`}
                                        >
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

                        {/* Form Buttons */}
                        <div className="flex justify-between gap-3 mt-4">
                            <motion.button
                                type="button"
                                onClick={handleFormCancel}
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-2 bg-gray-200 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center"
                            >
                                Cancel
                            </motion.button>

                            <motion.button
                                type="submit"
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                                disabled={!formValues.title || !formValues.guardianType || !formValues.reason || !formValues.remarks || isSubmitting}  //|| !formValues.semester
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
                <div className="lg:col-span-3 bg-white rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] p-4 self-start sticky top-20">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                            <h3 className="text-xl font-bold text-teal-800">
                                Meeting List with Guardian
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
                            <div className="max-h-[600px] overflow-y-auto">
                                <table className="min-w-full text-sm border border-gray-200">
                                    <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
                                        <tr>
                                            <th className="px-6 py-3">SL</th>
                                            <th className="px-6 py-3">Semester</th>
                                            <th className="px-6 py-3">Guardian Type</th>
                                            <th className="px-6 py-3">Reason</th>
                                            <th className="px-6 py-3">Remarks</th>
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
                                                    <td className={`px-6 py-3 whitespace-nowrap ${expandedRow === meeting.id ? 'border-l-4 border-teal-700' : ''
                                                        }`}>{index + 1}</td>
                                                    <td className="px-6 py-3 whitespace-nowrap">{meeting.semester}</td>
                                                    <td className="px-6 py-3 whitespace-nowrap">{meeting.guardian_type}</td>
                                                    <td className="px-6 py-3 whitespace-nowrap">{meeting.reason}</td>
                                                    <td className="px-6 py-3">
                                                        {meeting.remarks ? (
                                                            <span className="line-clamp-1 lg:w-80">{meeting.remarks || '-'}</span>
                                                        ) : '-'}
                                                    </td>
                                                </tr>

                                                {expandedRow === meeting.id && (
                                                    <tr className="bg-teal-50">
                                                        <td
                                                            colSpan={isMobile ? "3" : "6"}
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
                                                                            <p><span className="font-semibold">Student ID:</span> {meeting.student_id}</p>
                                                                            <p><span className="font-semibold">Semester:</span> {meeting.semester}</p>
                                                                            <p><span className="font-semibold">Title:</span> {meeting.title}</p>
                                                                            <p><span className="font-semibold">Reason:</span> {meeting.reason}</p>
                                                                            <p><span className="font-semibold">Date:</span> {format(new Date(meeting.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
                                                                        </div>
                                                                        <div>
                                                                            <div>
                                                                                <h4 className="font-bold text-teal-800 mb-1">Remarks:</h4>
                                                                                <p className="whitespace-pre-line">
                                                                                    {meeting.remarks || 'No remarks provided'}
                                                                                </p>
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
                        </div>
                    )}
                </div>
            </div>
        </div >
    );
};

export default MeetingWithGuardian;











// 🔴 Reserve Code
// import { Helmet } from "react-helmet-async";
// import { useParams } from "react-router-dom";
// import { FiUser, FiBook, FiSend, FiChevronDown } from "react-icons/fi";
// import { FaSearch } from "react-icons/fa";
// import React, { useState, useRef, useEffect, useContext } from "react";
// import { useQuery, useQueryClient } from "@tanstack/react-query";
// import { useForm } from "react-hook-form";
// import Swal from "sweetalert2";
// import { motion, AnimatePresence } from "framer-motion";
// import { format } from "date-fns";
// import { GiCheckMark } from "react-icons/gi";
// import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
// import { AuthContext } from "../../../../../Providers/AuthProviders";

// const MeetingWithGuardian = () => {
//     const { studentId } = useParams();
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const [isSubmitting, setIsSubmitting] = useState(false);
//     const [searchTerm, setSearchTerm] = useState("");
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

//     useEffect(() => {
//         const handleResize = () => {
//             setIsMobile(window.innerWidth < 768);
//         };

//         window.addEventListener('resize', handleResize);
//         return () => window.removeEventListener('resize', handleResize);
//     }, []);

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
//             guardianType: '',
//             reason: '',
//             remarks: '',
//             title: '',
//             phoneNumber: ''
//         }
//     });

//     const [dropdownOpen, setDropdownOpen] = useState({
//         semester: false,
//         guardianType: false,
//         reason: false
//     });

//     const dropdownRefs = {
//         semester: useRef(null),
//         guardianType: useRef(null),
//         reason: useRef(null)
//     };

//     // Fetch student data to get guardian numbers
//     const { data: studentData } = useQuery({
//         queryKey: ['studentData', studentId],
//         queryFn: async () => {
//             const response = await axiosSecure.get(`/users/by-user-id/${studentId}`);
//             return response.data;
//         }
//     });

//     // Get guardian numbers and names from student data
//     const guardianInfo = {
//         "Father": {
//             name: studentData?.fathers_name || 'Father',
//             number: studentData?.fathers_number || '',
//             occupation: studentData?.fathers_occupation || ''
//         },
//         "Mother": {
//             name: studentData?.mothers_name || 'Mother',
//             number: studentData?.mothers_number || '',
//             occupation: studentData?.mothers_occupation || ''
//         },
//         "Local Guardian": {
//             name: studentData?.local_guardian_name || 'Local Guardian',
//             number: studentData?.local_guardian_number || '',
//             occupation: studentData?.local_guardian_occupation || ''
//         }
//     };

//     const currentYear = new Date().getFullYear();
//     const semesterOptions = [
//         `Spring ${currentYear}`,
//         `Summer ${currentYear}`,
//         `Fall ${currentYear}`,
//         `Spring ${currentYear + 1}`,
//         `Summer ${currentYear + 1}`,
//         `Fall ${currentYear + 1}`
//     ];

//     const guardianTypeOptions = [
//         "Father",
//         "Mother",
//         "Local Guardian",
//         "Other"
//     ];

//     const reasonOptions = [
//         "Academic Performance",
//         "Behavioral Issues",
//         "Attendance Problems",
//         "Financial Matters",
//         "Personal Issues",
//         "Other"
//     ];

//     // Update phone number when guardian type changes
//     useEffect(() => {
//         const guardianType = watch('guardianType');
//         if (guardianType && guardianType !== 'Other' && guardianInfo[guardianType]?.number) {
//             setValue('phoneNumber', guardianInfo[guardianType].number);
//         } else {
//             setValue('phoneNumber', '');
//         }
//     }, [watch('guardianType')]);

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

//     // Handle form cancel
//     const handleFormCancel = () => {
//         reset();
//     };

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

//     // Form submission handler
//     const onSubmit = async (data) => {
//         setIsSubmitting(true);

//         Swal.fire({
//             title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Scheduling<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
//             html: 'Please wait while we scheduled meeting',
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
//             // Get guardian info based on type
//             const guardian = data.guardianType !== 'Other' ?
//                 guardianInfo[data.guardianType] :
//                 { name: 'Other Guardian', number: data.phoneNumber };

//             // Schedule the meeting
//             await axiosSecure.post('/guardian-meetings', {
//                 studentId,
//                 // semester: data.semester,
//                 semester: studentData.semester,
//                 guardian_type: data.guardianType,
//                 guardian_name: guardian.name,
//                 guardian_phone: guardian.number,
//                 guardian_occupation: guardian.occupation || '',
//                 reason: data.reason,
//                 title: data.title,
//                 remarks: data.remarks || '',
//                 phone_number: guardian.number,
//                 mentor_id: user?.user_id,
//                 mentor_email: user?.email
//             });

//             // Then send SMS to guardian if number exists
//             if (guardian.number) {
//                 try {
//                     await axiosSecure.post('/send-sms', {
//                         phoneNumber: guardian.number,
//                         message: `Dear ${guardian.name},\n\n--Meeting Scheduled--\nTitle: ${data.title}\nReason: ${data.reason}\nComments: ${data.remarks || 'None'}\n\n${studentData?.mentor_name} (Mentor)\nDaffodil International University (DIU)`
//                     });

//                     Swal.fire({
//                         title: "Success!",
//                         text: "Meeting scheduled successfully and SMS sent to guardian!",
//                         icon: "success",
//                         iconColor: '#0d9488',
//                         showConfirmButton: false,
//                         timer: 1500,
//                         backdrop: `
//                                 url("/images/confetti-teal.svg")
//                                 rgba(16,185,129,0.1)
//                                 no-repeat
//                                 center top
//                             `,
//                         customClass: {
//                             popup: 'rounded-xl shadow-xl border border-white/30',
//                             icon: 'scale-90 md:scale-100',
//                             title: 'text-xl md:text-2xl font-bold text-teal-600',
//                             htmlContainer: 'text-base',
//                         }
//                     });
//                 } catch (smsError) {
//                     console.error("Failed to send SMS:", smsError);
//                     Swal.fire({
//                         title: 'Meeting Scheduled!',
//                         text: 'Meeting was scheduled but SMS could not be sent to guardian.',
//                         icon: 'error',
//                         iconColor: '#d33',
//                         confirmButtonColor: '#d33',
//                         confirmButtonText: 'OK',
//                         backdrop: `
//                                 url("/images/confetti-teal.svg")
//                                 rgba(248,113,113,0.1)
//                                 no-repeat
//                                 center top
//                             `,
//                         customClass: {
//                             popup: 'rounded-xl shadow-xl border border-white/30',
//                             icon: 'scale-90 md:scale-100',
//                             title: 'text-xl md:text-2xl font-bold text-red-600',
//                             htmlContainer: 'text-base',
//                             confirmButton: `
//                                         bg-red-600 text-white font-medium py-2 px-4 rounded-md
//                                         shadow-md hover:shadow-lg transition-all duration-300
//                                     `,
//                         }
//                     });
//                 }
//             } else {
//                 Swal.fire({
//                     title: "Success!",
//                     text: "Meeting scheduled successfully! (No SMS sent - guardian number not available).",
//                     icon: "success",
//                     iconColor: '#0d9488',
//                     showConfirmButton: false,
//                     timer: 1500,
//                     backdrop: `
//                             url("/images/confetti-teal.svg")
//                             rgba(16,185,129,0.1)
//                             no-repeat
//                             center top
//                         `,
//                     customClass: {
//                         popup: 'rounded-xl shadow-xl border border-white/30',
//                         icon: 'scale-90 md:scale-100',
//                         title: 'text-xl md:text-2xl font-bold text-teal-600',
//                         htmlContainer: 'text-base',
//                     }
//                 });
//             }

//             queryClient.invalidateQueries(['guardianMeetings', studentId]);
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

//     // Fetch meetings data
//     const { data: meetings = [], isLoading, isError } = useQuery({
//         queryKey: ['guardianMeetings', studentId],
//         queryFn: async () => {
//             const response = await axiosSecure.get(`/guardian-meetings/${studentId}`);
//             return response.data;
//         },
//         refetchOnWindowFocus: false,
//     });

//     // Filter meetings based on search term
//     const filteredMeetings = meetings.filter(meeting => {
//         return searchTerm === "" ||
//             meeting.semester.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.reason.toLowerCase().includes(searchTerm.toLowerCase());
//     });

//     const toggleRowExpansion = (id, e) => {
//         setExpandedRow(expandedRow === id ? null : id);
//     };

//     return (
//         <div className='pt-16 pb-8 min-h-screen'>
//             <Helmet>
//                 <title>Meeting With Guardian | Smart Mentoring System</title>
//             </Helmet>

//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
//                 Meeting With Guardian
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
//                         Schedule Meeting with Guardian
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

//                         {/* Semester Selection
//                         <div>
//                             <label className="block font-medium mb-2 ml-1">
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
//                                             className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${isMobile ? 'mt-1 top-full' : 'bottom-full mb-2'
//                                                 }`}
//                                         >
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

//                         {/* Guardian Type Selection */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Guardian Type <span className="text-red-500">*</span>
//                             </label>
//                             <div className="relative" ref={dropdownRefs.guardianType}>
//                                 <button
//                                     type="button"
//                                     onClick={() => toggleDropdown('guardianType')}
//                                     className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
//                                 >
//                                     <div className="flex items-center">
//                                         <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                             <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                         </div>
//                                         <span className="truncate capitalize pl-12">
//                                             {formValues.guardianType || <span className="text-gray-600">Select Guardian Type</span>}
//                                         </span>
//                                     </div>
//                                     <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.guardianType ? 'transform rotate-180' : ''}`} />
//                                 </button>

//                                 <AnimatePresence>
//                                     {dropdownOpen.guardianType && (
//                                         <motion.div
//                                             initial={{ opacity: 0, x: 10 }}
//                                             animate={{ opacity: 1, x: 0 }}
//                                             exit={{ opacity: 0, x: 10 }}
//                                             transition={{ duration: 0.2, ease: "easeOut" }}
//                                             className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${isMobile ? 'mt-1 top-full' : 'bottom-full mb-2'
//                                                 }`}
//                                         >
//                                             {guardianTypeOptions.length > 0 ? (
//                                                 guardianTypeOptions.map((option) => (
//                                                     <div
//                                                         key={option}
//                                                         onClick={() => handleSelect('guardianType', option)}
//                                                         className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${formValues.guardianType === option ? 'bg-teal-50' : ''}`}
//                                                     >
//                                                         <div className="flex justify-between items-center">
//                                                             <span>
//                                                                 {option}
//                                                             </span>
//                                                             {formValues.guardianType === option && (
//                                                                 <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                                                                     <GiCheckMark className="h-4 w-4 text-teal-600" />
//                                                                 </span>
//                                                             )}
//                                                         </div>
//                                                     </div>
//                                                 ))
//                                             ) : (
//                                                 <div className="px-4 py-2">No guardian types available</div>
//                                             )}
//                                         </motion.div>
//                                     )}
//                                 </AnimatePresence>
//                             </div>
//                         </div>

//                         {/* Guardian Info Display */}
//                         {formValues.guardianType && formValues.guardianType !== 'Other' && guardianInfo[formValues.guardianType] && (
//                             <div className="bg-teal-50 p-4 rounded-lg border border-teal-300 text-sm shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)]">
//                                 <h4 className="font-medium text-teal-800 mb-1">
//                                     {guardianInfo[formValues.guardianType].name}
//                                 </h4>
//                                 <p>
//                                     Phone: {guardianInfo[formValues.guardianType].number || 'Not available'}
//                                 </p>
//                                 {guardianInfo[formValues.guardianType].occupation && (
//                                     <p>
//                                         Occupation: {guardianInfo[formValues.guardianType].occupation || 'Not available'}
//                                     </p>
//                                 )}
//                             </div>
//                         )}

//                         {/* Custom Phone Number Field - Show only if guardian type is "Other" */}
//                         {formValues.guardianType === 'Other' && (
//                             <div>
//                                 <label className="block font-medium mb-2">
//                                     Guardian Phone Number <span className="text-red-500">*</span>
//                                 </label>
//                                 <div className="relative">
//                                     <input
//                                         type="text"
//                                         {...register("phoneNumber", {
//                                             required: "Phone number is required",
//                                             pattern: {
//                                                 value: /^[0-9]{11}$/,
//                                                 message: "Please enter a valid 11-digit phone number"
//                                             }
//                                         })}
//                                         className="block w-full pl-3 pr-3 py-3 rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                         placeholder="Enter guardian phone number"
//                                     />
//                                     {errors.phoneNumber && (
//                                         <p className="mt-1 text-sm text-red-600">{errors.phoneNumber.message}</p>
//                                     )}
//                                 </div>
//                             </div>
//                         )}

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
//                                             initial={{ opacity: 0, y: -10 }}
//                                             animate={{ opacity: 1, y: 0 }}
//                                             exit={{ opacity: 0, y: -10 }}
//                                             transition={{ duration: 0.2, ease: "easeOut" }}
//                                             className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${isMobile ? 'mt-1 top-full' : 'bottom-full mb-2'
//                                                 }`}
//                                         >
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

//                         {/* Form Buttons */}
//                         <div className="flex justify-between gap-3 mt-4">
//                             <motion.button
//                                 type="button"
//                                 onClick={handleFormCancel}
//                                 whileTap={{ scale: 0.98 }}
//                                 className="px-4 py-2 bg-gray-200 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center"
//                             >
//                                 Cancel
//                             </motion.button>

//                             <motion.button
//                                 type="submit"
//                                 whileTap={{ scale: 0.98 }}
//                                 className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
//                                 disabled={!formValues.title || !formValues.guardianType || !formValues.reason || !formValues.remarks || isSubmitting}  //|| !formValues.semester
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
//                 <div className="lg:col-span-3 bg-white rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] p-4 self-start sticky top-20">
//                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                         <div className="flex items-center gap-3">
//                             <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
//                             <h3 className="text-xl font-bold text-teal-800">
//                                 Meeting List with Guardian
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
//                             <div className="max-h-[600px] overflow-y-auto">
//                                 <table className="min-w-full text-sm border border-gray-200">
//                                     <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
//                                         <tr>
//                                             <th className="px-6 py-3">SL</th>
//                                             <th className="px-6 py-3">Semester</th>
//                                             <th className="px-6 py-3">Guardian Type</th>
//                                             <th className="px-6 py-3">Reason</th>
//                                             <th className="px-6 py-3">Remarks</th>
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
//                                                     <td className={`px-6 py-3 whitespace-nowrap ${expandedRow === meeting.id ? 'border-l-4 border-teal-700' : ''
//                                                         }`}>{index + 1}</td>
//                                                     <td className="px-6 py-3 whitespace-nowrap">{meeting.semester}</td>
//                                                     <td className="px-6 py-3 whitespace-nowrap">{meeting.guardian_type}</td>
//                                                     <td className="px-6 py-3 whitespace-nowrap">{meeting.reason}</td>
//                                                     <td className="px-6 py-3">
//                                                         {meeting.remarks ? (
//                                                             <span className="line-clamp-1 lg:w-80">{meeting.remarks || '-'}</span>
//                                                         ) : '-'}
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
//                                                                                 <h4 className="font-bold text-teal-800 mb-1">Remarks:</h4>
//                                                                                 <p className="text-gray-700 whitespace-pre-line">
//                                                                                     {meeting.remarks || 'No remarks provided'}
//                                                                                 </p>
//                                                                             </div>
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
//         </div >
//     );
// };

// export default MeetingWithGuardian;