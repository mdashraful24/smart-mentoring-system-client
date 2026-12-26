import { Helmet } from "react-helmet-async";
import { useState, useEffect } from "react";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { FaTrash, FaUpload, FaFile } from "react-icons/fa";
import { FiUser, FiBook, FiSend, FiChevronDown, FiCalendar, FiX, FiAlertTriangle } from "react-icons/fi";
import { GiCheckMark } from "react-icons/gi";
import Swal from "sweetalert2";
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

// Custom SweetAlert2 configuration
const showAlert = {
    loading: () => {
        return Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-700">Processing<span class="dot-animate inline-block w-[2ch] text-teal-700 text-left">.</span></span>',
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
                icon: 'scale-100',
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
        return Swal.fire({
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
                icon: 'scale-100',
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
                icon: 'scale-100',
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
                icon: 'scale-100',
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

const AnnounceForm = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();
    const [isPriorityOpen, setIsPriorityOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const [uploadedFile, setUploadedFile] = useState(null);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const schema = yup.object().shape({
        announcer_name: yup.string(),
        announcer_id: yup.string(),
        announcer_email: yup.string(),
        announcer_phone: yup.string(),
        announcer_role: yup.string(),
        announcer_department: yup.string(),
        // announcer_image_data: yup.string(),
        // announcer_image_mimetype: yup.string(),
        announcement_title: yup
            .string()
            .required('Announcement title is required')
            .min(5, 'Minimum 5 characters')
            .max(100, 'Maximum 100 characters'),
        announcement_text: yup
            .string()
            .required('Announcement details is required')
            .min(10, "Minimum 10 characters")
            .max(2000, "Maximum 2000 characters"),
        priority: yup.string().required('Priority level is required'),
        last_date: yup
            .string()
            .required('Last date is required')
            .test('is-future-date', 'Last date must be in the future', function (value) {
                if (!value) return false; // Required field
                const selectedDate = new Date(value);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                return selectedDate >= today;
            }),
        file_name: yup.string().nullable(),
        file_data: yup.string().nullable(),
        file_size: yup.number().nullable(),
        file_type: yup.string().nullable()
    });

    const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm({
        defaultValues: {
            announcer_name: `${user?.first_name} ${user?.last_name}`,
            announcer_id: user?.user_id,
            announcer_email: user?.email,
            announcer_phone: user?.phone_number,
            announcer_role: user?.role,
            announcer_designation: user?.designation,
            announcer_department: user?.department,
            // announcer_image_data: user?.image_data || '',
            // announcer_image_mimetype: user?.image_mimetype || '',
            announcement_title: '',
            announcement_text: '',
            priority: '',
            last_date: '',
            file_name: '',
            file_data: '',
            file_size: 0,
            file_type: ''
        },
        resolver: yupResolver(schema)
    });

    const formData = watch();
    const isFormValid = formData.announcement_title && formData.announcement_text && formData.priority && formData.last_date;
    const hasInput = formData.announcement_title || formData.announcement_text || formData.priority || formData.last_date || uploadedFile;

    const getPriorityBadge = (priority) => {
        switch (priority) {
            case 'urgent':
                return <span className="bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded-full">Urgent Priority</span>;
            case 'high':
                return <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">High Priority</span>;
            case 'normal':
                return <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">Normal Priority</span>;
            default:
                return null;
        }
    };

    // Format date for display
    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    // Get image source based on image_data and image_mimetype
    const getImageSrc = () => {
        if (user?.image_data && user?.image_mimetype) {
            return `data:${user.image_mimetype};base64,${user.image_data}`;
        }
        return `https://ui-avatars.com/api/?name=${encodeURIComponent((`${user?.first_name} ${user?.last_name}` || formData.announcer_name || "User"))}&background=0D8ABC&color=fff`;
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Check file size (5MB limit)
        if (file.size > 5 * 1024 * 1024) {
            showAlert.error("Error", "File size exceeds 5MB limit");
            return;
        }

        // Check file type
        const allowedTypes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'image/jpeg',
            'image/png'
        ];

        if (!allowedTypes.includes(file.type)) {
            showAlert.error("Error", "Invalid file type. Allowed: PDF, DOC, DOCX, JPEG, PNG");
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const base64 = event.target.result.split(',')[1];
            setUploadedFile({
                name: file.name,
                type: file.type,
                size: file.size,
                data: base64
            });

            // Set form values
            setValue('file_name', file.name);
            setValue('file_type', file.type);
            setValue('file_size', file.size);
            setValue('file_data', base64);
        };
        reader.readAsDataURL(file);
    };

    const removeFile = () => {
        setUploadedFile(null);
        setValue('file_name', '');
        setValue('file_type', '');
        setValue('file_size', 0);
        setValue('file_data', '');
    };

    const onSubmit = async (data) => {
        try {
            setIsSubmitting(true);
            setError(null);
            showAlert.loading();

            const res = await axiosSecure.post('/announcements', data);

            if (res.data?.insertedId || res.data?.id || res.data?._id) {
                showAlert.success("Success!", "Announcement posted successfully!").then(() => {
                    reset();
                    setUploadedFile(null);
                    navigate('/dashboard');
                    window.location.reload(true);
                });
            } else {
                setError("Failed to post announcement");
                showAlert.error("Error", "Failed to post announcement with unexpected response");
            }
        } catch (err) {
            console.error("Error posting announcement:", err);
            setError(err.response?.data?.error || err.response?.data?.message || "Failed to post announcement");
            showAlert.error("Error", err.response?.data?.error || err.response?.data?.message || "Failed to post announcement");
        } finally {
            setIsSubmitting(false);
        }
    };

    const onCancel = () => {
        reset();
        setUploadedFile(null);
        setError(null);
        toast.success("Announcement discarded", {
            icon: <FaTrash className="text-red-600 text-lg" />
        });
        navigate('/dashboard');
    };

    return (
        <div className='container w-full mx-auto pt-20 pb-8 px-3 min-h-screen'>
            <Helmet>
                <title>Announcement Form | Smart Mentoring System</title>
            </Helmet>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                {/* Form Section */}
                <div className="lg:col-span-3">
                    {/* Error */}
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="bg-red-50/80 backdrop-blur-sm border-l-4 border-red-500 text-red-700 p-2 md:p-4 mb-6 rounded-l-lg shadow"
                            role="alert"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center">
                                    <FiAlertTriangle className="h-4 w-4 mr-2" />
                                    <p className="font-medium">{error}</p>
                                </div>
                                <button
                                    onClick={() => setError(null)}
                                    className="text-red-700 hover:text-red-900"
                                    aria-label="Dismiss error"
                                >
                                    <FiX className="h-5 w-5" />
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* Form */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[-1px_2px_6px_-1px_rgba(0,0,0,0.2)] border border-white/30"
                    >
                        {/* Form Title */}
                        <h3 className="text-lg md:text-xl text-teal-900 font-bold mb-5 flex items-center">
                            <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
                                <FiBook className="text-teal-600" />
                            </span>
                            Create a New Announcement
                        </h3>

                        <form onSubmit={handleSubmit(onSubmit)}>
                            <div className="grid grid-cols-1 gap-6 mb-8">
                                {/* Announcer Info (readonly fields) */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block font-medium mb-2">
                                            Announcer Name
                                        </label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                                <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                            </div>
                                            <input
                                                type="text"
                                                {...register("announcer_name")}
                                                readOnly
                                                className="block w-full pl-[3.3rem] pr-3 py-3 text-sm lg:text-base rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:outline-none bg-gray-50 cursor-not-allowed"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block font-medium mb-2">
                                            Announcer Email
                                        </label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                                <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                            </div>
                                            <input
                                                type="text"
                                                {...register("announcer_email")}
                                                readOnly
                                                className="block w-full pl-[3.3rem] pr-3 py-3 text-sm lg:text-base rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:outline-none bg-gray-50 cursor-not-allowed"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block font-medium mb-2">
                                            Department
                                        </label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                                <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                            </div>
                                            <input
                                                type="text"
                                                {...register("announcer_department")}
                                                readOnly
                                                className="block w-full pl-[3.3rem] pr-3 py-3 text-sm lg:text-base rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:outline-none bg-gray-50 cursor-not-allowed"
                                            />
                                        </div>
                                    </div>

                                    {/* Priority Level */}
                                    <div>
                                        <label className="block font-medium mb-2">
                                            Priority Level <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() => setIsPriorityOpen(!isPriorityOpen)}
                                                className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                            >
                                                <div className="flex items-center">
                                                    <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                                        <FiCalendar className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                                    </div>
                                                    <span className="truncate capitalize pl-10 text-sm lg:text-base">
                                                        {formData.priority ? `${formData.priority} priority` : "Select priority"}
                                                    </span>
                                                </div>
                                                <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${isPriorityOpen ? 'transform rotate-180' : ''}`} />
                                            </button>

                                            <AnimatePresence>
                                                {isPriorityOpen && (
                                                    <motion.div
                                                        initial={{ opacity: 0, y: -10 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        exit={{ opacity: 0, y: -10 }}
                                                        transition={{ duration: 0.2, ease: "easeOut" }}
                                                        className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${isMobile ? 'bottom-full mb-2' : 'mt-1'
                                                            }`}
                                                    >
                                                        {['normal', 'high', 'urgent'].map((option) => (
                                                            <div
                                                                key={option}
                                                                onClick={() => {
                                                                    setValue('priority', option);
                                                                    setIsPriorityOpen(false);
                                                                }}
                                                                className={`px-4 md:px-6 py-2.5 hover:bg-teal-50 cursor-pointer capitalize ${formData.priority === option ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-700 font-semibold' : ''
                                                                    }`}
                                                            >
                                                                <div className="flex justify-between items-center">
                                                                    <div className="flex items-center md:gap-2">
                                                                        <span
                                                                            className={`w-2 h-2 rounded-full mr-3 ${option === 'urgent'
                                                                                ? 'bg-red-500 animate-pulse'
                                                                                : option === 'high'
                                                                                    ? 'bg-blue-500 animate-pulse'
                                                                                    : option === 'normal'
                                                                                        ? 'bg-green-500 animate-pulse'
                                                                                        : ''
                                                                                }`}
                                                                        ></span>
                                                                        <span className="capitalize">
                                                                            {option} priority
                                                                        </span>
                                                                    </div>

                                                                    {formData.priority === option && (
                                                                        <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                            <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                        {errors.priority && (
                                            <p className="mt-1 text-sm text-red-600 flex items-center">
                                                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                                </svg>
                                                {errors.priority.message}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Announcement Title */}
                                <div>
                                    <label className="block font-medium mb-2">
                                        Announcement Title <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            {...register("announcement_title")}
                                            className="block w-full pl-3 pr-3 py-3 text-sm lg:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                            placeholder="Enter announcement title"
                                        />
                                        {errors.announcement_title && (
                                            <p className="mt-1 text-sm text-red-600 flex items-center">
                                                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                                </svg>
                                                {errors.announcement_title.message}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Announcement Text */}
                                <div>
                                    <label className="block font-medium mb-2">
                                        Announcement Details <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <textarea
                                            {...register("announcement_text")}
                                            rows="10"
                                            className="block w-full pl-3 pr-3 py-3 text-sm lg:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                            placeholder="Write your announcement details here..."
                                        ></textarea>
                                        {errors.announcement_text && (
                                            <p className="mt-1 text-sm text-red-600 flex items-center">
                                                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                                </svg>
                                                {errors.announcement_text.message}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Last Date Field */}
                                <div>
                                    <label className="block font-medium mb-2">
                                        Expiration Date <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                            <FiCalendar className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                        </div>
                                        <input
                                            type="date"
                                            {...register("last_date")}
                                            min={new Date().toISOString().split('T')[0]}
                                            className="block w-full pl-[3.3rem] pr-3 py-3 text-sm lg:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        />
                                        {errors.last_date && (
                                            <p className="mt-1 text-sm text-red-600 flex items-center">
                                                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                                </svg>
                                                {errors.last_date.message}
                                            </p>
                                        )}
                                    </div>
                                    <p className="text-xs text-red-600 mt-2">
                                        <strong>N.B.:</strong> Set the expiration date for this announcement
                                    </p>
                                </div>

                                {/* File Upload */}
                                <div>
                                    <label className="block font-medium mb-2">
                                        Attach File (Optional)
                                    </label>
                                    <div className="relative">
                                        {!uploadedFile ? (
                                            <div className="flex items-center justify-center w-full">
                                                <label htmlFor="file-upload" className="flex flex-col items-center justify-center w-full border-2 border-dashed border-gray-400 rounded-lg cursor-pointer hover:bg-teal-50 hover:border-teal-500">
                                                    <div className="flex flex-col items-center justify-center p-3">
                                                        <FaUpload className="w-6 h-6 mb-3" />
                                                        <p className="mb-2 text-sm"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                                                        <p className="text-xs">PDF, DOC, DOCX, JPEG, PNG <strong>(MAX. 5MB)</strong></p>
                                                    </div>
                                                    <input
                                                        id="file-upload"
                                                        type="file"
                                                        className="hidden"
                                                        onChange={handleFileUpload}
                                                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                                    />
                                                </label>
                                            </div>
                                        ) : (
                                            <div className="flex items-center justify-between px-3 py-2 bg-teal-50 rounded-lg border border-teal-400">
                                                <div className="flex items-center">
                                                    <FaFile className="w-5 h-5 text-teal-700 mr-3" />
                                                    <div>
                                                        <p className="text-sm text-teal-800 font-medium truncate max-w-xs">{uploadedFile.name}</p>
                                                        <p className="text-xs">
                                                            {Math.round(uploadedFile.size / 1024)} KB • {uploadedFile.type.split('/')[1].toUpperCase()}
                                                        </p>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={removeFile}
                                                    className="text-red-500 hover:text-red-700 transition-colors duration-300"
                                                >
                                                    <FaTrash className="w-4 h-4" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Form Buttons */}
                            <div className="flex justify-between lg:justify-end gap-5 mt-6">
                                {hasInput && (
                                    <motion.button
                                        type="button"
                                        onClick={onCancel}
                                        whileTap={{ scale: 0.98 }}
                                        className="neomorphs-btn-cancel px-4 py-2 font-semibold rounded-lg shadow transition-all duration-300 flex items-center justify-center"
                                    >
                                        Cancel
                                    </motion.button>
                                )}

                                <motion.button
                                    type="submit"
                                    whileTap={{ scale: 0.98 }}
                                    className={`px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center ${!isFormValid ? 'opacity-60 cursor-not-allowed' : ''}`}
                                    disabled={!isFormValid || isSubmitting}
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
                                            Publish
                                        </>
                                    )}
                                </motion.button>
                            </div>
                        </form>
                    </motion.div>
                </div>

                {/* Preview Section */}
                <div className="hidden lg:block lg:col-span-2 bg-gray-50 rounded-xl shadow-lg border border-gray-200 p-4 self-start sticky top-20">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                            <h3 className="text-lg md:text-xl text-teal-800 font-bold">
                                Announcement Preview
                            </h3>
                        </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-300">
                        <div className="flex justify-between items-start mb-3">
                            <div className="flex md:items-center">
                                {getImageSrc() && (
                                    <img
                                        src={getImageSrc()}
                                        alt={formData.announcer_name}
                                        className="w-10 h-10 rounded-full mr-3 object-cover border-2 border-gray-300"
                                        loading="lazy"
                                        onError={(e) => {
                                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent((`${user?.first_name} ${user?.last_name}` || formData.announcer_name || "User"))}&background=0D8ABC&color=fff`;
                                        }}
                                    />
                                )}
                                <div>
                                    <h4 className="font-bold">{formData.announcer_name}</h4>
                                    <p className="text-sm">{formData.announcer_department}</p>
                                </div>
                            </div>
                            <div className="text-xs md:text-sm">
                                {new Date().toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                })}
                            </div>
                        </div>

                        <div className="mb-4 break-all">
                            <h4 className="font-bold">
                                {formData.announcement_title || '[No title yet]'}
                            </h4>
                        </div>

                        <div className="text-gray-800 mb-2 whitespace-pre-line break-all">
                            {formData.announcement_text ? (
                                formData.announcement_text
                            ) : (
                                <p className="italic">[Announcement content will appear here]</p>
                            )}
                        </div>

                        {uploadedFile && (
                            <div className="flex items-center my-4 rounded-lg">
                                <FaFile className="w-4 h-4 text-teal-700 mr-2" />
                                <span className="text-sm font-medium text-teal-800">{uploadedFile.name}</span>
                            </div>
                        )}

                        <div className="flex flex-wrap gap-2">
                            {formData.priority && getPriorityBadge(formData.priority)}

                            {/* Expiration Date */}
                            <div>
                                <div className="flex flex-wrap bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                    <FiCalendar className="w-4 h-4 mr-2 text-purple-800" />
                                    <span className="font-medium">Expiration Date: </span>
                                    <span className="ml-1">
                                        {formData.last_date ? formatDate(formData.last_date) : "Not set"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {!formData.announcement_title && !formData.announcement_text && !uploadedFile && !formData.last_date && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
                                className="mt-8 text-center text-gray-800 italic"
                            >
                                <motion.div
                                    animate={{
                                        rotate: [0, -5, 5, -5, 5, 0],
                                        y: [0, -5, 5, -5, 0]
                                    }}
                                    transition={{
                                        duration: 4,
                                        repeat: Infinity,
                                        ease: "easeInOut"
                                    }}
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="h-12 w-12 mx-auto"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={1}
                                            d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                        />
                                    </svg>
                                </motion.div>

                                <motion.p
                                    className="mt-2"
                                    animate={{
                                        scale: [1, 1.05, 1],
                                    }}
                                    transition={{
                                        duration: 2,
                                        repeat: Infinity,
                                    }}
                                >
                                    Start typing to see the preview
                                </motion.p>
                            </motion.div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnnounceForm;













// // Without last date
// import { Helmet } from "react-helmet-async";
// import { useState, useEffect } from "react";
// import useAuth from "../../../Hooks/useAuth";
// import useAxiosSecure from "../../../Hooks/useAxiosSecure";
// import { AnimatePresence, motion } from "framer-motion";
// import { useForm } from "react-hook-form";
// import { FaTrash, FaUpload, FaFile } from "react-icons/fa";
// import { FiUser, FiBook, FiSend, FiChevronDown, FiCalendar, FiX, FiAlertTriangle } from "react-icons/fi";
// import { GiCheckMark } from "react-icons/gi";
// import Swal from "sweetalert2";
// import { yupResolver } from '@hookform/resolvers/yup';
// import * as yup from 'yup';
// import { useNavigate } from "react-router-dom";
// import toast from "react-hot-toast";

// // Custom SweetAlert2 configuration
// const showAlert = {
//     loading: () => {
//         return Swal.fire({
//             title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-700">Processing<span class="dot-animate inline-block w-[2ch] text-teal-700 text-left">.</span></span>',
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
//                 icon: 'scale-100',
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
//         return Swal.fire({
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
//                 icon: 'scale-100',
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
//                 icon: 'scale-100',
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
//                 icon: 'scale-100',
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

// const AnnounceForm = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const navigate = useNavigate();
//     const [isPriorityOpen, setIsPriorityOpen] = useState(false);
//     const [isSubmitting, setIsSubmitting] = useState(false);
//     const [error, setError] = useState(null);
//     const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
//     const [uploadedFile, setUploadedFile] = useState(null);

//     useEffect(() => {
//         const handleResize = () => {
//             setIsMobile(window.innerWidth < 768);
//         };

//         window.addEventListener('resize', handleResize);
//         return () => window.removeEventListener('resize', handleResize);
//     }, []);

//     const schema = yup.object().shape({
//         announcer_name: yup.string(),
//         announcer_id: yup.string(),
//         announcer_email: yup.string(),
//         announcer_phone: yup.string(),
//         announcer_role: yup.string(),
//         announcer_department: yup.string(),
//         // announcer_image_data: yup.string(),
//         // announcer_image_mimetype: yup.string(),
//         announcement_title: yup
//             .string()
//             .required('Announcement title is required')
//             .min(5, 'Minimum 5 characters')
//             .max(100, 'Maximum 100 characters'),
//         announcement_text: yup
//             .string()
//             .required('Announcement details is required')
//             .min(10, "Minimum 10 characters")
//             .max(2000, "Maximum 2000 characters"),
//         priority: yup.string().required('Priority level is required'),
//         file_name: yup.string().nullable(),
//         file_data: yup.string().nullable(),
//         file_size: yup.number().nullable(),
//         file_type: yup.string().nullable()
//     });

//     const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm({
//         defaultValues: {
//             announcer_name: `${user?.first_name} ${user?.last_name}`,
//             announcer_id: user?.user_id,
//             announcer_email: user?.email,
//             announcer_phone: user?.phone_number,
//             announcer_role: user?.role,
//             announcer_designation: user?.designation,
//             announcer_department: user?.department,
//             // announcer_image_data: user?.image_data || '',
//             // announcer_image_mimetype: user?.image_mimetype || '',
//             announcement_title: '',
//             announcement_text: '',
//             priority: '',
//             file_name: '',
//             file_data: '',
//             file_size: 0,
//             file_type: ''
//         },
//         resolver: yupResolver(schema)
//     });

//     const formData = watch();
//     const isFormValid = formData.announcement_title && formData.announcement_text && formData.priority;
//     const hasInput = formData.announcement_title || formData.announcement_text || formData.priority || uploadedFile;

//     const getPriorityBadge = (priority) => {
//         switch (priority) {
//             case 'urgent':
//                 return <span className="bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded-full">Urgent Priority</span>;
//             case 'high':
//                 return <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">High Priority</span>;
//             case 'normal':
//                 return <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">Normal Priority</span>;
//             default:
//                 return null;
//         }
//     };

//     // Get image source based on image_data and image_mimetype
//     const getImageSrc = () => {
//         if (user?.image_data && user?.image_mimetype) {
//             return `data:${user.image_mimetype};base64,${user.image_data}`;
//         }
//         return `https://ui-avatars.com/api/?name=${encodeURIComponent((`${user?.first_name} ${user?.last_name}` || formData.announcer_name || "User"))}&background=0D8ABC&color=fff`;
//     };

//     const handleFileUpload = (e) => {
//         const file = e.target.files[0];
//         if (!file) return;

//         // Check file size (5MB limit)
//         if (file.size > 5 * 1024 * 1024) {
//             showAlert.error("Error", "File size exceeds 5MB limit");
//             return;
//         }

//         // Check file type
//         const allowedTypes = [
//             'application/pdf',
//             'application/msword',
//             'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
//             'image/jpeg',
//             'image/png'
//         ];

//         if (!allowedTypes.includes(file.type)) {
//             showAlert.error("Error", "Invalid file type. Allowed: PDF, DOC, DOCX, JPEG, PNG");
//             return;
//         }

//         const reader = new FileReader();
//         reader.onload = (event) => {
//             const base64 = event.target.result.split(',')[1];
//             setUploadedFile({
//                 name: file.name,
//                 type: file.type,
//                 size: file.size,
//                 data: base64
//             });

//             // Set form values
//             setValue('file_name', file.name);
//             setValue('file_type', file.type);
//             setValue('file_size', file.size);
//             setValue('file_data', base64);
//         };
//         reader.readAsDataURL(file);
//     };

//     const removeFile = () => {
//         setUploadedFile(null);
//         setValue('file_name', '');
//         setValue('file_type', '');
//         setValue('file_size', 0);
//         setValue('file_data', '');
//     };

//     const onSubmit = async (data) => {
//         try {
//             setIsSubmitting(true);
//             setError(null);
//             showAlert.loading();

//             const res = await axiosSecure.post('/announcements', data);

//             if (res.data?.insertedId || res.data?.id || res.data?._id) {
//                 showAlert.success("Success!", "Announcement posted successfully!").then(() => {
//                     reset();
//                     setUploadedFile(null);
//                     navigate('/dashboard');
//                 });
//             } else {
//                 setError("Failed to post announcement");
//                 showAlert.error("Error", "Failed to post announcement with unexpected response");
//             }
//         } catch (err) {
//             console.error("Error posting announcement:", err);
//             setError(err.response?.data?.error || err.response?.data?.message || "Failed to post announcement");
//             showAlert.error("Error", err.response?.data?.error || err.response?.data?.message || "Failed to post announcement");
//         } finally {
//             setIsSubmitting(false);
//         }
//     };

//     const onCancel = () => {
//         reset();
//         setUploadedFile(null);
//         setError(null);
//         toast.success("Announcement discarded", {
//             icon: <FaTrash className="text-red-600 text-lg" />
//         });
//         navigate('/dashboard');
//     };

//     return (
//         <div className='container w-full mx-auto pt-20 pb-8 px-3 min-h-screen'>
//             <Helmet>
//                 <title>Announcement Form | Smart Mentoring System</title>
//             </Helmet>

//             <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
//                 {/* Form Section */}
//                 <div className="lg:col-span-3">
//                     {/* Error */}
//                     {error && (
//                         <motion.div
//                             initial={{ opacity: 0, y: -10 }}
//                             animate={{ opacity: 1, y: 0 }}
//                             exit={{ opacity: 0, y: -10 }}
//                             className="bg-red-50/80 backdrop-blur-sm border-l-4 border-red-500 text-red-700 p-2 md:p-4 mb-6 rounded-l-lg shadow"
//                             role="alert"
//                         >
//                             <div className="flex items-center justify-between">
//                                 <div className="flex items-center">
//                                     <FiAlertTriangle className="h-4 w-4 mr-2" />
//                                     <p className="font-medium">{error}</p>
//                                 </div>
//                                 <button
//                                     onClick={() => setError(null)}
//                                     className="text-red-700 hover:text-red-900"
//                                     aria-label="Dismiss error"
//                                 >
//                                     <FiX className="h-5 w-5" />
//                                 </button>
//                             </div>
//                         </motion.div>
//                     )}

//                     {/* Form */}
//                     <motion.div
//                         initial={{ opacity: 0, y: 20 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         transition={{ duration: 0.5 }}
//                         className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[-1px_2px_6px_-1px_rgba(0,0,0,0.2)] border border-white/30"
//                     >
//                         {/* Form Title */}
//                         <h3 className="text-lg md:text-xl text-teal-900 font-bold mb-5 flex items-center">
//                             <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
//                                 <FiBook className="text-teal-600" />
//                             </span>
//                             Create a New Announcement
//                         </h3>

//                         <form onSubmit={handleSubmit(onSubmit)}>
//                             <div className="grid grid-cols-1 gap-6 mb-8">
//                                 {/* Announcer Info (readonly fields) */}
//                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//                                     <div>
//                                         <label className="block font-medium mb-2">
//                                             Announcer Name
//                                         </label>
//                                         <div className="relative">
//                                             <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
//                                                 <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                             </div>
//                                             <input
//                                                 type="text"
//                                                 {...register("announcer_name")}
//                                                 readOnly
//                                                 className="block w-full pl-[3.3rem] pr-3 py-3 text-sm lg:text-base rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:outline-none bg-gray-50 cursor-not-allowed"
//                                             />
//                                         </div>
//                                     </div>

//                                     <div>
//                                         <label className="block font-medium mb-2">
//                                             Announcer Email
//                                         </label>
//                                         <div className="relative">
//                                             <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
//                                                 <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                             </div>
//                                             <input
//                                                 type="text"
//                                                 {...register("announcer_email")}
//                                                 readOnly
//                                                 className="block w-full pl-[3.3rem] pr-3 py-3 text-sm lg:text-base rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:outline-none bg-gray-50 cursor-not-allowed"
//                                             />
//                                         </div>
//                                     </div>

//                                     <div>
//                                         <label className="block font-medium mb-2">
//                                             Department
//                                         </label>
//                                         <div className="relative">
//                                             <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
//                                                 <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                             </div>
//                                             <input
//                                                 type="text"
//                                                 {...register("announcer_department")}
//                                                 readOnly
//                                                 className="block w-full pl-[3.3rem] pr-3 py-3 text-sm lg:text-base rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:outline-none bg-gray-50 cursor-not-allowed"
//                                             />
//                                         </div>
//                                     </div>

//                                     {/* Priority Level */}
//                                     <div>
//                                         <label className="block font-medium mb-2">
//                                             Priority Level <span className="text-red-500">*</span>
//                                         </label>
//                                         <div className="relative">
//                                             <button
//                                                 type="button"
//                                                 onClick={() => setIsPriorityOpen(!isPriorityOpen)}
//                                                 className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
//                                             >
//                                                 <div className="flex items-center">
//                                                     <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
//                                                         <FiCalendar className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                                     </div>
//                                                     <span className="truncate capitalize pl-10 text-sm lg:text-base">
//                                                         {formData.priority ? `${formData.priority} priority` : "Select priority"}
//                                                     </span>
//                                                 </div>
//                                                 <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${isPriorityOpen ? 'transform rotate-180' : ''}`} />
//                                             </button>

//                                             <AnimatePresence>
//                                                 {isPriorityOpen && (
//                                                     <motion.div
//                                                         initial={{ opacity: 0, y: -10 }}
//                                                         animate={{ opacity: 1, y: 0 }}
//                                                         exit={{ opacity: 0, y: -10 }}
//                                                         transition={{ duration: 0.2, ease: "easeOut" }}
//                                                         className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${isMobile ? 'bottom-full mb-2' : 'mt-1'
//                                                             }`}
//                                                     >
//                                                         {['normal', 'high', 'urgent'].map((option) => (
//                                                             <div
//                                                                 key={option}
//                                                                 onClick={() => {
//                                                                     setValue('priority', option);
//                                                                     setIsPriorityOpen(false);
//                                                                 }}
//                                                                 className={`px-4 md:px-6 py-2.5 hover:bg-teal-50 cursor-pointer capitalize ${formData.priority === option ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-700 font-semibold' : ''
//                                                                     }`}
//                                                             >
//                                                                 <div className="flex justify-between items-center">
//                                                                     <div className="flex items-center md:gap-2">
//                                                                         <span
//                                                                             className={`w-2 h-2 rounded-full mr-3 ${option === 'urgent'
//                                                                                 ? 'bg-red-500 animate-pulse'
//                                                                                 : option === 'high'
//                                                                                     ? 'bg-blue-500 animate-pulse'
//                                                                                     : option === 'normal'
//                                                                                         ? 'bg-green-500 animate-pulse'
//                                                                                         : ''
//                                                                                 }`}
//                                                                         ></span>
//                                                                         <span className="capitalize">
//                                                                             {option} priority
//                                                                         </span>
//                                                                     </div>

//                                                                     {formData.priority === option && (
//                                                                         <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                                                                             <GiCheckMark className="h-4 w-4 text-teal-600" />
//                                                                         </span>
//                                                                     )}
//                                                                 </div>
//                                                             </div>
//                                                         ))}
//                                                     </motion.div>
//                                                 )}
//                                             </AnimatePresence>
//                                         </div>
//                                         {errors.priority && (
//                                             <p className="mt-1 text-sm text-red-600 flex items-center">
//                                                 <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
//                                                     <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
//                                                 </svg>
//                                                 {errors.priority.message}
//                                             </p>
//                                         )}
//                                     </div>
//                                 </div>

//                                 {/* Announcement Title */}
//                                 <div>
//                                     <label className="block font-medium mb-2">
//                                         Announcement Title <span className="text-red-500">*</span>
//                                     </label>
//                                     <div className="relative">
//                                         <input
//                                             type="text"
//                                             {...register("announcement_title")}
//                                             className="block w-full pl-3 pr-3 py-3 text-sm lg:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                             placeholder="Enter announcement title"
//                                         />
//                                         {errors.announcement_title && (
//                                             <p className="mt-1 text-sm text-red-600 flex items-center">
//                                                 <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
//                                                     <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
//                                                 </svg>
//                                                 {errors.announcement_title.message}
//                                             </p>
//                                         )}
//                                     </div>
//                                 </div>

//                                 {/* Announcement Text */}
//                                 <div>
//                                     <label className="block font-medium mb-2">
//                                         Announcement Details <span className="text-red-500">*</span>
//                                     </label>
//                                     <div className="relative">
//                                         <textarea
//                                             {...register("announcement_text")}
//                                             rows="10"
//                                             className="block w-full pl-3 pr-3 py-3 text-sm lg:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                             placeholder="Write your announcement details here..."
//                                         ></textarea>
//                                         {errors.announcement_text && (
//                                             <p className="mt-1 text-sm text-red-600 flex items-center">
//                                                 <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
//                                                     <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
//                                                 </svg>
//                                                 {errors.announcement_text.message}
//                                             </p>
//                                         )}
//                                     </div>
//                                 </div>

//                                 {/* File Upload */}
//                                 <div>
//                                     <label className="block font-medium mb-2">
//                                         Attach File (Optional)
//                                     </label>
//                                     <div className="relative">
//                                         {!uploadedFile ? (
//                                             <div className="flex items-center justify-center w-full">
//                                                 <label htmlFor="file-upload" className="flex flex-col items-center justify-center w-full border-2 border-dashed border-gray-400 rounded-lg cursor-pointer hover:bg-teal-50 hover:border-teal-500">
//                                                     <div className="flex flex-col items-center justify-center p-3">
//                                                         <FaUpload className="w-6 h-6 mb-3" />
//                                                         <p className="mb-2 text-sm"><span className="font-semibold">Click to upload</span> or drag and drop</p>
//                                                         <p className="text-xs">PDF, DOC, DOCX, JPEG, PNG <strong>(MAX. 5MB)</strong></p>
//                                                     </div>
//                                                     <input
//                                                         id="file-upload"
//                                                         type="file"
//                                                         className="hidden"
//                                                         onChange={handleFileUpload}
//                                                         accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
//                                                     />
//                                                 </label>
//                                             </div>
//                                         ) : (
//                                             <div className="flex items-center justify-between px-3 py-2 bg-teal-50 rounded-lg border border-teal-400">
//                                                 <div className="flex items-center">
//                                                     <FaFile className="w-5 h-5 text-teal-700 mr-3" />
//                                                     <div>
//                                                         <p className="text-sm text-teal-800 font-medium truncate max-w-xs">{uploadedFile.name}</p>
//                                                         <p className="text-xs">
//                                                             {Math.round(uploadedFile.size / 1024)} KB • {uploadedFile.type.split('/')[1].toUpperCase()}
//                                                         </p>
//                                                     </div>
//                                                 </div>
//                                                 <button
//                                                     type="button"
//                                                     onClick={removeFile}
//                                                     className="text-red-500 hover:text-red-700 transition-colors duration-300"
//                                                 >
//                                                     <FaTrash className="w-4 h-4" />
//                                                 </button>
//                                             </div>
//                                         )}
//                                     </div>
//                                 </div>
//                             </div>

//                             {/* Form Buttons */}
//                             <div className="flex justify-between gap-3 mt-6">
//                                 {hasInput && (
//                                     <motion.button
//                                         type="button"
//                                         onClick={onCancel}
//                                         whileTap={{ scale: 0.98 }}
//                                         className="neomorphs-btn-cancel px-4 py-2 font-semibold rounded-lg shadow transition-all duration-300 flex items-center justify-center"
//                                     >
//                                         Cancel
//                                     </motion.button>
//                                 )}

//                                 <motion.button
//                                     type="submit"
//                                     whileTap={{ scale: 0.98 }}
//                                     className={`px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center ${!isFormValid ? 'opacity-60 cursor-not-allowed' : ''}`}
//                                     disabled={!isFormValid || isSubmitting}
//                                 >
//                                     {isSubmitting ? (
//                                         <>
//                                             <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                             </svg>
//                                             Processing...
//                                         </>
//                                     ) : (
//                                         <>
//                                             <FiSend className="mr-2" />
//                                             Publish Announcement
//                                         </>
//                                     )}
//                                 </motion.button>
//                             </div>
//                         </form>
//                     </motion.div>
//                 </div>

//                 {/* Preview Section */}
//                 <div className="lg:col-span-2 bg-gray-50 rounded-xl shadow-lg border border-gray-200 p-4 self-start sticky top-20">
//                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                         <div className="flex items-center gap-3">
//                             <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
//                             <h3 className="text-lg md:text-xl text-teal-800 font-bold">
//                                 Announcement Preview
//                             </h3>
//                         </div>
//                     </div>

//                     <div className="bg-gray-50 p-4 rounded-lg border border-gray-300">
//                         <div className="flex justify-between items-start mb-3">
//                             <div className="flex md:items-center">
//                                 {getImageSrc() && (
//                                     <img
//                                         src={getImageSrc()}
//                                         alt={formData.announcer_name}
//                                         className="w-10 h-10 rounded-full mr-3 object-cover border-2 border-gray-300"
//                                         loading="lazy"
//                                         onError={(e) => {
//                                             e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent((`${user?.first_name} ${user?.last_name}` || formData.announcer_name || "User"))}&background=0D8ABC&color=fff`;
//                                         }}
//                                     />
//                                 )}
//                                 <div>
//                                     <h4 className="font-bold">{formData.announcer_name}</h4>
//                                     <p className="text-sm">{formData.announcer_department}</p>
//                                 </div>
//                             </div>
//                             <div className="text-xs md:text-sm">
//                                 {new Date().toLocaleDateString('en-US', {
//                                     year: 'numeric',
//                                     month: 'short',
//                                     day: 'numeric',
//                                     hour: '2-digit',
//                                     minute: '2-digit'
//                                 })}
//                             </div>
//                         </div>

//                         <div className="mb-4 break-all">
//                             <h4 className="font-bold">
//                                 {formData.announcement_title || '[No title yet]'}
//                             </h4>
//                         </div>

//                         <div className="text-gray-800 mb-2 whitespace-pre-line break-all">
//                             {formData.announcement_text ? (
//                                 formData.announcement_text
//                             ) : (
//                                 <p className="italic">[Announcement content will appear here]</p>
//                             )}
//                         </div>

//                         {uploadedFile && (
//                             <div className="flex items-center my-4 rounded-lg">
//                                 <FaFile className="w-4 h-4 text-teal-700 mr-2" />
//                                 <span className="text-sm font-medium text-teal-800">{uploadedFile.name}</span>
//                             </div>
//                         )}

//                         {formData.priority && getPriorityBadge(formData.priority)}

//                         {!formData.announcement_title && !formData.announcement_text && !uploadedFile && (
//                             <motion.div
//                                 initial={{ opacity: 0, y: 20 }}
//                                 animate={{ opacity: 1, y: 0 }}
//                                 transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
//                                 className="mt-8 text-center text-gray-800 italic"
//                             >
//                                 <motion.div
//                                     animate={{
//                                         rotate: [0, -5, 5, -5, 5, 0],
//                                         y: [0, -5, 5, -5, 0]
//                                     }}
//                                     transition={{
//                                         duration: 4,
//                                         repeat: Infinity,
//                                         ease: "easeInOut"
//                                     }}
//                                 >
//                                     <svg
//                                         xmlns="http://www.w3.org/2000/svg"
//                                         className="h-12 w-12 mx-auto"
//                                         fill="none"
//                                         viewBox="0 0 24 24"
//                                         stroke="currentColor"
//                                     >
//                                         <path
//                                             strokeLinecap="round"
//                                             strokeLinejoin="round"
//                                             strokeWidth={1}
//                                             d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
//                                         />
//                                     </svg>
//                                 </motion.div>

//                                 <motion.p
//                                     className="mt-2"
//                                     animate={{
//                                         scale: [1, 1.05, 1],
//                                     }}
//                                     transition={{
//                                         duration: 2,
//                                         repeat: Infinity,
//                                     }}
//                                 >
//                                     Start typing to see the preview
//                                 </motion.p>
//                             </motion.div>
//                         )}
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default AnnounceForm;