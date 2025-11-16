import { Helmet } from "react-helmet-async";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { useForm } from "react-hook-form";
import { format } from "date-fns";
import Swal from "sweetalert2";
import { useEffect, useState } from "react";
import { FiChevronDown, FiX, FiSend, FiEdit2, FiCalendar } from "react-icons/fi";
import { GiCheckMark } from "react-icons/gi";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { FaTrash, FaFile } from "react-icons/fa";

// Custom SweetAlert2 configuration
const showAlert = {
    loading: () => {
        return Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Processing<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
            html: 'Please wait while we update your announcement',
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
    warning: () => {
        return Swal.fire({
            title: 'No Changes Detected',
            text: "You haven\'t made any changes to this announcement",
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
                title: 'text-xl md:text-2xl font-bold text-[#d97706]',
                htmlContainer: 'text-base',
                confirmButton: `
                                bg-amber-600 text-white font-medium py-2 px-4 rounded-md
                                shadow-md hover:shadow-lg transition-all duration-300
                            `,
            }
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

const AnnouncementEdit = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [isPriorityOpen, setIsPriorityOpen] = useState(false);
    const [isDetailsOpen, setIsDetailsOpen] = useState(true);
    const [uploadedFile, setUploadedFile] = useState(null);

    const { data: announcement, isLoading, isError } = useQuery({
        queryKey: ['announcement', id],
        queryFn: () => axiosSecure.get(`/announcements/${id}`).then(res => res.data)
    });

    const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm();

    useEffect(() => {
        if (announcement) {
            reset({
                announcement_title: announcement.announcement_title,
                announcement_text: announcement.announcement_text,
                priority: announcement.priority,
                last_date: announcement.last_date ? format(new Date(announcement.last_date), 'yyyy-MM-dd') : ''
            });

            // Set file data if exists
            if (announcement.file_name && announcement.file_data) {
                setUploadedFile({
                    name: announcement.file_name,
                    type: announcement.file_type,
                    size: announcement.file_size,
                    data: announcement.file_data
                });
            }
        }
    }, [announcement, reset]);

    const updateAnnouncement = useMutation({
        mutationFn: data => axiosSecure.patch(`/announcements/${id}`, data).then(res => res.data),
        onSuccess: () => {
            queryClient.invalidateQueries(['announcement', id]);
            queryClient.invalidateQueries(['announcer-announcements']);
            showAlert.success("Success!", "Announcement updated successfully!");
            setTimeout(() => {
                navigate('/announcements-list');
                window.location.reload();
            }, 2000);
        },
        onError: error => {
            showAlert.error("Error", error?.response?.data?.error || error?.response?.data?.message || 'Failed to update announcement');
        }
    });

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
        const hasChanges =
            data.announcement_title !== announcement.announcement_title ||
            data.announcement_text !== announcement.announcement_text ||
            data.priority !== announcement.priority ||
            data.last_date !== (announcement.last_date ? format(new Date(announcement.last_date), 'yyyy-MM-dd') : '') ||
            data.file_name !== (announcement.file_name || '') ||
            data.file_data !== (announcement.file_data || '');

        if (!hasChanges) {
            showAlert.warning();
            return;
        }

        showAlert.loading();
        try {
            await updateAnnouncement.mutateAsync(data);
        } catch (error) {
            Swal.close();
        }
    };

    const onCancel = () => {
        reset();
        setUploadedFile(null);
        toast.success("Edit announcement discarded", {
            icon: <FiX className="text-red-50 bg-red-600" />
        });
        setTimeout(() => navigate('/announcements-list'));
    };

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

    if (isLoading) return (
        <div className="flex justify-center h-screen items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
        </div>
    );

    if (isError || !announcement) {
        return (
            <div className="text-center py-12">
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-red-50/80 backdrop-blur-sm border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-r-lg shadow-sm max-w-md mx-auto"
                    role="alert"
                >
                    <div className="flex items-center justify-center">
                        <FiX className="h-5 w-5 mr-2" />
                        <p className="font-medium">Failed to load announcement.</p>
                    </div>
                </motion.div>
                <button
                    onClick={() => navigate('/announcements-list')}
                    className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 hover:shadow-lg"
                >
                    Back to Announcements
                </button>
            </div>
        );
    }

    return (
        <div className="container w-full mx-auto pt-20 pb-8 min-h-screen px-3">
            <Helmet>
                <title>Edit Announcement | Smart Mentoring System</title>
            </Helmet>

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    {/* Main Form Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30"
                    >
                        {/* Form Title */}
                        <h3 className="text-lg md:text-xl font-bold text-teal-800 mb-5 flex items-center">
                            <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
                                <FiEdit2 className="text-teal-600" />
                            </span>
                            Edit Announcement
                        </h3>

                        <form onSubmit={handleSubmit(onSubmit)}>
                            <div className="space-y-6 text-sm lg:text-base">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                    {/* Priority Dropdown */}
                                    <div className="md:w-4/12">
                                        <label className="block font-medium mb-2 ml-1">
                                            Priority Level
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
                                                    <span className="truncate capitalize pl-10">
                                                        {watch('priority') ? `${watch('priority')} priority` : "Select priority"}
                                                    </span>
                                                </div>
                                                <FiChevronDown className={`h-6 w-6 ml-5 lg:ml-0 transition-transform text-gray-600 ${isPriorityOpen ? 'transform rotate-180' : ''}`} />
                                            </button>

                                            <AnimatePresence>
                                                {isPriorityOpen && (
                                                    <motion.div
                                                        initial={{ opacity: 0, y: -10 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        exit={{ opacity: 0, y: -10 }}
                                                        transition={{ duration: 0.2, ease: "easeOut" }}
                                                        className="absolute z-10 mt-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-60 overflow-auto">
                                                        {['normal', 'high', 'urgent'].map((option) => (
                                                            <div
                                                                key={option}
                                                                onClick={() => {
                                                                    setValue('priority', option);
                                                                    setIsPriorityOpen(false);
                                                                }}
                                                                className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer capitalize flex items-center justify-between ${watch('priority') === option
                                                                    ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-800 font-semibold'
                                                                    : 'text-gray-800'
                                                                    }`}
                                                            >
                                                                <div className="flex items-center gap-">
                                                                    <span
                                                                        className={`w-2 h-2 rounded-full mr-3 ${option === 'urgent'
                                                                            ? 'bg-red-500 animate-pulse'
                                                                            : option === 'high'
                                                                                ? 'bg-blue-500'
                                                                                : option === 'normal'
                                                                                    ? 'bg-green-500'
                                                                                    : ''
                                                                            }`}
                                                                    ></span>
                                                                    <span className="capitalize font-medium">
                                                                        {option} priority
                                                                    </span>
                                                                </div>
                                                                {watch('priority') === option && (
                                                                    <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                        <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                        {errors.priority && (
                                            <p className="text-red-600 text-sm mt-1">{errors.priority.message}</p>
                                        )}
                                    </div>

                                    {/* Title Input */}
                                    <div className="md:w-full">
                                        <label className="block font-medium mb-2">
                                            Announcement Title
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder="Edit your title"
                                                {...register("announcement_title", {
                                                    required: "Announcement title is required",
                                                    minLength: { value: 5, message: "Minimum 5 characters" },
                                                    maxLength: { value: 100, message: "Maximum 100 characters" }
                                                })}
                                                className="block w-full pl-3 pr-3 py-3 rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                            />
                                        </div>
                                        {errors.announcement_title && (
                                            <p className="text-red-600 text-sm mt-1">{errors.announcement_title.message}</p>
                                        )}
                                    </div>
                                </div>

                                {/* Content Textarea */}
                                <div>
                                    <label className="block font-medium mb-3">
                                        Announcement Details
                                    </label>
                                    <textarea
                                        rows="10"
                                        placeholder="Update your announcement..."
                                        {...register("announcement_text", {
                                            required: "Announcement details is required",
                                            minLength: { value: 10, message: "Minimum 10 characters" },
                                            maxLength: { value: 2000, message: "Maximum 2000 characters" }
                                        })}
                                        className="block w-full px-3 py-3 rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                    ></textarea>
                                    {errors.announcement_text && (
                                        <p className="text-red-600 text-sm mt-1">{errors.announcement_text.message}</p>
                                    )}
                                </div>

                                {/* File Upload */}
                                <div>
                                    <label className="block font-medium mb-2">
                                        Attach File
                                    </label>
                                    <div className="relative">
                                        {!uploadedFile ? (
                                            <div className="flex items-center justify-center w-full">
                                                <label htmlFor="file-upload" className="flex flex-col items-center justify-center w-full border-2 border-dashed border-gray-400 rounded-lg cursor-pointer hover:bg-teal-50 hover:border-teal-500">
                                                    <div className="flex flex-col items-center justify-center p-3">
                                                        <FiSend className="w-6 h-6 mb-3" />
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

                                {/* Expiration Date */}
                                <div className="md:w-4/12">
                                    <label className="block font-medium mb-2">
                                        Expiration Date
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="date"
                                            {...register("last_date")}
                                            className="block w-full pl-3 pr-3 py-3 rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        />
                                    </div>
                                    {errors.last_date && (
                                        <p className="text-red-600 text-sm mt-1">{errors.last_date.message}</p>
                                    )}
                                </div>
                            </div>

                            {/* Form Buttons */}
                            <div className="flex justify-between lg:justify-end gap-5 mt-6">
                                <motion.button
                                    type="button"
                                    onClick={onCancel}
                                    whileTap={{ scale: 0.98 }}
                                    className="neomorphs-btn-cancel px-4 py-2 font-semibold rounded-lg shadow transition-all duration-300 flex items-center justify-center"
                                >
                                    Cancel
                                </motion.button>

                                <motion.button
                                    type="submit"
                                    whileTap={{ scale: 0.98 }}
                                    className="px-4 py-2 md:px-6 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                                    disabled={
                                        isSubmitting || (
                                            watch('announcement_title') === announcement.announcement_title &&
                                            watch('announcement_text') === announcement.announcement_text &&
                                            watch('priority') === announcement.priority &&
                                            watch('last_date') === (announcement.last_date ? format(new Date(announcement.last_date), 'yyyy-MM-dd') : '') &&
                                            watch('file_name') === (announcement.file_name || '') &&
                                            watch('file_data') === (announcement.file_data || '')
                                        )
                                    }
                                >
                                    {isSubmitting ? (
                                        <>
                                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Updating...
                                        </>
                                    ) : (
                                        <>
                                            <FiSend className="mr-2" />
                                            Save Changes
                                        </>
                                    )}
                                </motion.button>
                            </div>
                        </form>
                    </motion.div>
                </div>

                <div className="hidden lg:block lg:col-span-1">
                    <div className="grid grid-cols-1 gap-y-5 sticky top-20">
                        {/* Announcement Details */}
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 shadow-md">
                            <div className="flex items-center justify-between mb-3">
                                <h4 className="font-bold text-teal-800">Announcement Details</h4>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="font-semibold">Created By</p>
                                    <p>{announcement.announcer_name}</p>
                                </div>
                                <div>
                                    <p className="font-semibold">Department</p>
                                    <p>{announcement.announcer_department}</p>
                                </div>
                                <div>
                                    <p className="font-semibold">Created At</p>
                                    <p>{format(new Date(announcement.created_at), 'MMMM d, yyyy - h:mm a')}</p>
                                </div>
                                <div>
                                    <p className="font-semibold">Last Updated</p>
                                    <p>{format(new Date(announcement.updated_at), 'MMMM d, yyyy - h:mm a')}</p>
                                </div>
                                {announcement.last_date && (
                                    <div>
                                        <p className="font-semibold">Current Last Date</p>
                                        <p>{format(new Date(announcement.last_date), 'MMMM d, yyyy - h:mm a')}</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Preview Section */}
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 shadow-md">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="font-bold text-teal-800">Preview</h3>
                                <button
                                    type="button"
                                    onClick={() => setIsDetailsOpen(!isDetailsOpen)}
                                    className="text-teal-800 hover:text-teal-700"
                                >
                                    <FiChevronDown className={`h-6 w-6 transition-transform ${isDetailsOpen ? 'transform rotate-180' : ''}`} />
                                </button>
                            </div>

                            <AnimatePresence>
                                {isDetailsOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        <div className="prose max-w-none text-sm break-all">
                                            <h4 className="text-teal-800">{watch('announcement_title') || "Your announcement title"}</h4>
                                            <div className="whitespace-pre-line text-gray-900 mt-2">
                                                {watch('announcement_text') || "Your announcement content will appear here..."}
                                            </div>
                                            {uploadedFile && (
                                                <div className="flex items-center my-4 rounded-lg">
                                                    <FaFile className="w-4 h-4 text-teal-700 mr-2" />
                                                    <span className="text-sm font-medium text-teal-800">{uploadedFile.name}</span>
                                                </div>
                                            )}
                                            <div className="mt-4 flex flex-wrap gap-2">
                                                {getPriorityBadge(watch('priority'))}
                                                {watch('last_date') && (
                                                    <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                                        Expiration Date: {format(new Date(watch('last_date')), 'MMM d, yyyy')} - 11:59 AM
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnnouncementEdit;











// // Without last date
// import { Helmet } from "react-helmet-async";
// import { useParams, useNavigate } from "react-router-dom";
// import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
// import useAxiosSecure from "../../../Hooks/useAxiosSecure";
// import { useForm } from "react-hook-form";
// import { format } from "date-fns";
// import Swal from "sweetalert2";
// import { useEffect, useState } from "react";
// import { FiChevronDown, FiX, FiSend, FiEdit2, FiCalendar } from "react-icons/fi";
// import { GiCheckMark } from "react-icons/gi";
// import { motion, AnimatePresence } from "framer-motion";
// import toast from "react-hot-toast";
// import { FaTrash, FaFile } from "react-icons/fa";

// // Custom SweetAlert2 configuration
// const showAlert = {
//     loading: () => {
//         return Swal.fire({
//             title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Processing<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
//             html: 'Please wait while we update your announcement',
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
//     warning: () => {
//         return Swal.fire({
//             title: 'No Changes Detected',
//             text: "You haven\'t made any changes to this announcement",
//             icon: 'warning',
//             iconColor: '#d97706',
//             confirmButtonText: 'OK',
//             backdrop: `
//                         url("/images/confetti-teal.svg")
//                         rgba(251,191,36,0.1)
//                         no-repeat
//                         center top
//                     `,
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#d97706]',
//                 htmlContainer: 'text-base',
//                 confirmButton: `
//                                 bg-amber-600 text-white font-medium py-2 px-4 rounded-md
//                                 shadow-md hover:shadow-lg transition-all duration-300
//                             `,
//             }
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

// const AnnouncementEdit = () => {
//     const { id } = useParams();
//     const navigate = useNavigate();
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const [isPriorityOpen, setIsPriorityOpen] = useState(false);
//     const [isDetailsOpen, setIsDetailsOpen] = useState(true);
//     const [uploadedFile, setUploadedFile] = useState(null);

//     const { data: announcement, isLoading, isError } = useQuery({
//         queryKey: ['announcement', id],
//         queryFn: () => axiosSecure.get(`/announcements/${id}`).then(res => res.data)
//     });

//     const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm();

//     useEffect(() => {
//         if (announcement) {
//             reset({
//                 announcement_title: announcement.announcement_title,
//                 announcement_text: announcement.announcement_text,
//                 priority: announcement.priority
//             });

//             // Set file data if exists
//             if (announcement.file_name && announcement.file_data) {
//                 setUploadedFile({
//                     name: announcement.file_name,
//                     type: announcement.file_type,
//                     size: announcement.file_size,
//                     data: announcement.file_data
//                 });
//             }
//         }
//     }, [announcement, reset]);

//     const updateAnnouncement = useMutation({
//         mutationFn: data => axiosSecure.patch(`/announcements/${id}`, data).then(res => res.data),
//         onSuccess: () => {
//             queryClient.invalidateQueries(['announcement', id]);
//             queryClient.invalidateQueries(['announcer-announcements']);
//             showAlert.success("Success!", "Announcement updated successfully!");
//             setTimeout(() => navigate('/announcements-list'), 2000);
//         },
//         onError: error => {
//             showAlert.error("Error", error?.response?.data?.error || error?.response?.data?.message || 'Failed to update announcement');
//         }
//     });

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
//         const hasChanges =
//             data.announcement_title !== announcement.announcement_title ||
//             data.announcement_text !== announcement.announcement_text ||
//             data.priority !== announcement.priority ||
//             data.file_name !== (announcement.file_name || '') ||
//             data.file_data !== (announcement.file_data || '');

//         if (!hasChanges) {
//             showAlert.warning();
//             return;
//         }

//         showAlert.loading();
//         try {
//             await updateAnnouncement.mutateAsync(data);
//         } catch (error) {
//             Swal.close();
//         }
//     };

//     const onCancel = () => {
//         reset();
//         setUploadedFile(null);
//         toast.success("Edit announcement discarded", {
//             icon: <FiX className="text-red-50 bg-red-600" />
//         });
//         setTimeout(() => navigate('/announcements-list'));
//     };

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

//     if (isLoading) return (
//         <div className="flex justify-center h-screen items-center">
//             <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
//         </div>
//     );

//     if (isError || !announcement) {
//         return (
//             <div className="text-center py-12">
//                 <motion.div
//                     initial={{ opacity: 0, y: -10 }}
//                     animate={{ opacity: 1, y: 0 }}
//                     className="bg-red-50/80 backdrop-blur-sm border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-r-lg shadow-sm max-w-md mx-auto"
//                     role="alert"
//                 >
//                     <div className="flex items-center justify-center">
//                         <FiX className="h-5 w-5 mr-2" />
//                         <p className="font-medium">Failed to load announcement.</p>
//                     </div>
//                 </motion.div>
//                 <button
//                     onClick={() => navigate('/announcements-list')}
//                     className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 hover:shadow-lg"
//                 >
//                     Back to Announcements
//                 </button>
//             </div>
//         );
//     }

//     return (
//         <div className="container w-full mx-auto pt-20 pb-8 min-h-screen px-3">
//             <Helmet>
//                 <title>Edit Announcement | Smart Mentoring System</title>
//             </Helmet>

//             <div className="grid lg:grid-cols-3 gap-6">
//                 <div className="lg:col-span-2">
//                     {/* Main Form Card */}
//                     <motion.div
//                         initial={{ opacity: 0, y: 20 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         transition={{ duration: 0.5 }}
//                         className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30"
//                     >
//                         {/* Form Title */}
//                         <h3 className="text-lg md:text-xl font-bold text-teal-800 mb-5 flex items-center">
//                             <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
//                                 <FiEdit2 className="text-teal-600" />
//                             </span>
//                             Edit Announcement
//                         </h3>

//                         <form onSubmit={handleSubmit(onSubmit)}>
//                             <div className="space-y-6 text-sm lg:text-base">
//                                 <div className="flex flex-col md:flex-row lg:items-center justify-between gap-6">
//                                     {/* Priority Dropdown */}
//                                     <div className="md:w-4/12">
//                                         <label className="block font-medium mb-2 ml-1">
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
//                                                     <span className="truncate capitalize pl-10">
//                                                         {watch('priority') ? `${watch('priority')} priority` : "Select priority"}
//                                                     </span>
//                                                 </div>
//                                                 <FiChevronDown className={`h-6 w-6 ml-5 lg:ml-0 transition-transform text-gray-600 ${isPriorityOpen ? 'transform rotate-180' : ''}`} />
//                                             </button>

//                                             <AnimatePresence>
//                                                 {isPriorityOpen && (
//                                                     <motion.div
//                                                         initial={{ opacity: 0, y: -10 }}
//                                                         animate={{ opacity: 1, y: 0 }}
//                                                         exit={{ opacity: 0, y: -10 }}
//                                                         transition={{ duration: 0.2, ease: "easeOut" }}
//                                                         className="absolute z-10 mt-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-60 overflow-auto">
//                                                         {['normal', 'high', 'urgent'].map((option) => (
//                                                             <div
//                                                                 key={option}
//                                                                 onClick={() => {
//                                                                     setValue('priority', option);
//                                                                     setIsPriorityOpen(false);
//                                                                 }}
//                                                                 className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer capitalize flex items-center justify-between ${watch('priority') === option
//                                                                     ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-800 font-semibold'
//                                                                     : 'text-gray-800'
//                                                                     }`}
//                                                             >
//                                                                 <div className="flex items-center gap-">
//                                                                     <span
//                                                                         className={`w-2 h-2 rounded-full mr-3 ${option === 'urgent'
//                                                                             ? 'bg-red-500 animate-pulse'
//                                                                             : option === 'high'
//                                                                                 ? 'bg-blue-500'
//                                                                                 : option === 'normal'
//                                                                                     ? 'bg-green-500'
//                                                                                     : ''
//                                                                             }`}
//                                                                     ></span>
//                                                                     <span className="capitalize font-medium">
//                                                                         {option} priority
//                                                                     </span>
//                                                                 </div>
//                                                                 {watch('priority') === option && (
//                                                                     <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                                                                         <GiCheckMark className="h-4 w-4 text-teal-600" />
//                                                                     </span>
//                                                                 )}
//                                                             </div>
//                                                         ))}
//                                                     </motion.div>
//                                                 )}
//                                             </AnimatePresence>
//                                         </div>
//                                         {errors.priority && (
//                                             <p className="text-red-600 text-sm mt-1">{errors.priority.message}</p>
//                                         )}
//                                     </div>

//                                     {/* Title Input */}
//                                     <div className="md:w-full">
//                                         <label className="block font-medium mb-2">
//                                             Announcement Title <span className="text-red-500">*</span>
//                                         </label>
//                                         <div className="relative">
//                                             <input
//                                                 type="text"
//                                                 placeholder="Edit your title"
//                                                 {...register("announcement_title", {
//                                                     required: "Announcement title is required",
//                                                     minLength: { value: 5, message: "Minimum 5 characters" },
//                                                     maxLength: { value: 100, message: "Maximum 100 characters" }
//                                                 })}
//                                                 className="block w-full pl-3 pr-3 py-3 rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                             />
//                                         </div>
//                                         {errors.announcement_title && (
//                                             <p className="text-red-600 text-sm mt-1">{errors.announcement_title.message}</p>
//                                         )}
//                                     </div>
//                                 </div>

//                                 {/* Content Textarea */}
//                                 <div>
//                                     <label className="block font-medium mb-3">
//                                         Announcement Details <span className="text-red-500">*</span>
//                                     </label>
//                                     <textarea
//                                         rows="10"
//                                         placeholder="Update your announcement..."
//                                         {...register("announcement_text", {
//                                             required: "Announcement details is required",
//                                             minLength: { value: 10, message: "Minimum 10 characters" },
//                                             maxLength: { value: 2000, message: "Maximum 2000 characters" }
//                                         })}
//                                         className="block w-full px-3 py-3 rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                     ></textarea>
//                                     {errors.announcement_text && (
//                                         <p className="text-red-600 text-sm mt-1">{errors.announcement_text.message}</p>
//                                     )}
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
//                                                         <FiSend className="w-6 h-6 mb-3" />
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
//                                 <motion.button
//                                     type="button"
//                                     onClick={onCancel}
//                                     whileTap={{ scale: 0.98 }}
//                                     className="neomorphs-btn-cancel px-4 py-2 font-semibold rounded-lg shadow transition-all duration-300 flex items-center justify-center"
//                                 >
//                                     Cancel
//                                 </motion.button>

//                                 <motion.button
//                                     type="submit"
//                                     whileTap={{ scale: 0.98 }}
//                                     className="px-4 py-2 md:px-6 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
//                                     disabled={
//                                         isSubmitting || (
//                                             watch('announcement_title') === announcement.announcement_title &&
//                                             watch('announcement_text') === announcement.announcement_text &&
//                                             watch('priority') === announcement.priority &&
//                                             watch('file_name') === (announcement.file_name || '') &&
//                                             watch('file_data') === (announcement.file_data || '')
//                                         )
//                                     }
//                                 >
//                                     {isSubmitting ? (
//                                         <>
//                                             <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                             </svg>
//                                             Updating...
//                                         </>
//                                     ) : (
//                                         <>
//                                             <FiSend className="mr-2" />
//                                             Save Changes
//                                         </>
//                                     )}
//                                 </motion.button>
//                             </div>
//                         </form>
//                     </motion.div>
//                 </div>

//                 <div className="lg:col-span-1">
//                     <div className="grid grid-cols-1 gap-y-5 sticky top-20">
//                         {/* Announcement Details */}
//                         <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 shadow-md">
//                             <div className="flex items-center justify-between mb-3">
//                                 <h4 className="font-bold text-teal-800">Announcement Details</h4>
//                             </div>
//                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
//                                 <div>
//                                     <p className="font-semibold">Created By</p>
//                                     <p>{announcement.announcer_name}</p>
//                                 </div>
//                                 <div>
//                                     <p className="font-semibold">Department</p>
//                                     <p>{announcement.announcer_department}</p>
//                                 </div>
//                                 <div>
//                                     <p className="font-semibold">Created At</p>
//                                     <p>{format(new Date(announcement.created_at), 'MMMM d, yyyy - h:mm a')}</p>
//                                 </div>
//                                 <div>
//                                     <p className="font-semibold">Last Updated</p>
//                                     <p>{format(new Date(announcement.updated_at), 'MMMM d, yyyy - h:mm a')}</p>
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Preview Section */}
//                         <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 shadow-md">
//                             <div className="flex items-center justify-between mb-3">
//                                 <h3 className="font-bold text-teal-800">Preview</h3>
//                                 <button
//                                     type="button"
//                                     onClick={() => setIsDetailsOpen(!isDetailsOpen)}
//                                     className="text-teal-800 hover:text-teal-700"
//                                 >
//                                     <FiChevronDown className={`h-6 w-6 transition-transform ${isDetailsOpen ? 'transform rotate-180' : ''}`} />
//                                 </button>
//                             </div>

//                             <AnimatePresence>
//                                 {isDetailsOpen && (
//                                     <motion.div
//                                         initial={{ opacity: 0, height: 0 }}
//                                         animate={{ opacity: 1, height: 'auto' }}
//                                         exit={{ opacity: 0, height: 0 }}
//                                         transition={{ duration: 0.3 }}
//                                     >
//                                         <div className="prose max-w-none text-sm break-all">
//                                             <h4 className="text-teal-800">{watch('announcement_title') || "Your announcement title"}</h4>
//                                             <div className="whitespace-pre-line text-gray-900 mt-2">
//                                                 {watch('announcement_text') || "Your announcement content will appear here..."}
//                                             </div>
//                                             {uploadedFile && (
//                                                 <div className="flex items-center my-4 rounded-lg">
//                                                     <FaFile className="w-4 h-4 text-teal-700 mr-2" />
//                                                     <span className="text-sm font-medium text-teal-800">{uploadedFile.name}</span>
//                                                 </div>
//                                             )}
//                                             <div className="mt-4">
//                                                 {getPriorityBadge(watch('priority'))}
//                                             </div>
//                                         </div>
//                                     </motion.div>
//                                 )}
//                             </AnimatePresence>
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default AnnouncementEdit;