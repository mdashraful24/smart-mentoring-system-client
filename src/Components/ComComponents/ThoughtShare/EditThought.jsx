import { Helmet } from "react-helmet-async";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { motion } from "framer-motion";
import { FaSave, FaTrash, FaUpload, FaFile } from "react-icons/fa";
import { FiUser, FiAlertTriangle } from "react-icons/fi";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { useForm } from "react-hook-form";
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

// Custom SweetAlert2 configuration
const showAlert = {
    loading: () => {
        return Swal.fire({
            title: '<span class="text-xl md:text-2xl font-bold text-[#0d9488]">Updating<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
            html: 'Please wait while we update your thought',
            icon: 'info',
            iconColor: '#0d9488',
            allowOutsideClick: false,
            showConfirmButton: false,
            backdrop: `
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
        return Swal.fire({
            title: title,
            text: text,
            icon: "success",
            iconColor: '#0d9488',
            showConfirmButton: false,
            timer: 2000,
            backdrop: `
                rgba(16,185,129,0.1)
                no-repeat
                center top
            `,
            customClass: {
                popup: 'rounded-xl shadow-xl border border-white/30',
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
                htmlContainer: 'text-base text-gray-700',
            }
        });
    },
    error: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: 'error',
            background: '#fef2f2',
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
    },
    info: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: 'warning',
            iconColor: '#d97706',
            confirmButtonText: 'OK',
            backdrop: `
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
                    bg-amber-600 text-sm md:text-base text-white font-medium px-4 py-2
                    rounded-lg shadow-md hover:shadow-lg transition-all duration-300
                    focus:outline-none focus:ring-2 focus:ring-amber-600 focus:ring-opacity-50
                `,
            }
        });
    }
};

const EditThought = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [error, setError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [originalContent, setOriginalContent] = useState("");
    const [uploadedFile, setUploadedFile] = useState(null);
    const [originalFile, setOriginalFile] = useState(null);

    // Form validation schema
    const schema = yup.object().shape({
        content: yup
            .string()
            .required('Post content is required')
            .min(10, 'Minimum 10 characters')
            .max(2000, 'Maximum 2000 characters'),
        file_name: yup.string().nullable(),
        file_data: yup.string().nullable(),
        file_size: yup.number().nullable(),
        file_type: yup.string().nullable()
    });

    const { register, handleSubmit, reset, watch, setValue, formState: { errors, isDirty } } = useForm({
        resolver: yupResolver(schema)
    });

    const formData = watch();
    const isFormValid = formData.content;

    // Fetch the specific thought
    const { data: thought, isLoading, isError: isFetchError, error: fetchError } = useQuery({
        queryKey: ['thought', id],
        queryFn: async () => {
            const response = await axiosSecure.get(`/thoughts/${id}`);
            return response.data;
        },
        enabled: !!id,
    });

    // Set form values when thought is loaded
    useEffect(() => {
        if (thought) {
            setValue('content', thought.content || "");
            setOriginalContent(thought.content || "");

            // Set file data if exists
            if (thought.file_name && thought.file_data) {
                setOriginalFile({
                    name: thought.file_name,
                    type: thought.file_type,
                    size: thought.file_size,
                    data: thought.file_data
                });
                setUploadedFile({
                    name: thought.file_name,
                    type: thought.file_type,
                    size: thought.file_size
                });
                setValue('file_name', thought.file_name);
                setValue('file_type', thought.file_type);
                setValue('file_size', thought.file_size);
                setValue('file_data', thought.file_data);
            }
        }
    }, [thought, setValue]);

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

    // Check if user is authorized to edit this thought
    const isAuthorized = thought && user &&
        (thought.author_id === user.user_id || thought.author_email === user.email);

    // Mutation for updating the thought
    const updateThoughtMutation = useMutation({
        mutationFn: async (data) => {
            const response = await axiosSecure.put(`/thoughts/${id}`, {
                content: data.content.trim(),
                file_name: data.file_name,
                file_data: data.file_data,
                file_size: data.file_size,
                file_type: data.file_type
            });
            return response.data;
        },
        onSuccess: () => {
            // Close any open loading alerts
            Swal.close();
            showAlert
                .success("Success", "Thought updated successfully!")
                .then(() => {
                    queryClient.invalidateQueries(['thoughts', user?.department]);
                    queryClient.invalidateQueries(['thought', id]);
                    navigate('/thought-share');
                });
        },
        onError: (err) => {
            // Close any open loading alerts
            Swal.close();
            const errorMessage = err.response?.data?.error || "Failed to update thought. Please try again.";

            if (err.response?.status === 403) {
                setError("Access Denied: You can only edit your own thoughts.");
                showAlert.error("Access Denied", "You can only edit your own thoughts.");
            } else if (err.response?.status === 404) {
                setError("Thought not found.");
                showAlert.error("Not Found", "Thought not found.");
            } else if (err.response?.status === 400) {
                setError(errorMessage);
                showAlert.error("Validation Error", errorMessage);
            } else {
                setError(errorMessage);
                showAlert.error("Error", errorMessage);
            }
        },
        onSettled: () => {
            setIsSubmitting(false);
        }
    });

    // Handle form submission
    const onSubmit = async (data) => {
        // Check if content has actually changed
        const contentChanged = data.content.trim() !== originalContent.trim();

        // Improved file change detection
        let fileChanged = false;

        // Case 1: Both files exist - compare their properties
        if (originalFile && uploadedFile) {
            fileChanged = (
                originalFile.name !== uploadedFile.name ||
                originalFile.type !== uploadedFile.type ||
                originalFile.size !== uploadedFile.size
            );
        }
        // Case 2: Original file existed but was removed (user clicked remove)
        else if (originalFile && !uploadedFile) {
            fileChanged = true;
        }
        // Case 3: No original file but new file was uploaded
        else if (!originalFile && uploadedFile) {
            fileChanged = true;
        }
        // Case 4: Both files are null/undefined (no change)
        else {
            fileChanged = false;
        }

        // console.log("Content changed:", contentChanged);
        // console.log("File changed:", fileChanged);
        // console.log("Original file:", originalFile);
        // console.log("Uploaded file:", uploadedFile);

        if (!contentChanged && !fileChanged) {
            showAlert.info("No Changes", "You haven't made any changes to your thought.");
            return;
        }

        try {
            setIsSubmitting(true);
            // Show loading alert
            showAlert.loading();
            updateThoughtMutation.mutate(data);
        } catch (err) {
            // Close any open loading alerts
            Swal.close();
            setError(err.response?.data?.message || "Failed to update thought");
            setIsSubmitting(false);
        }
    };

    // Handle cancel
    const onCancel = () => {
        reset();
        setUploadedFile(originalFile);
        toast.success("Changes discarded", {
            icon: <FaTrash className="text-red-600 text-lg" />
        });
        navigate('/thought-share');
    };

    // Show loading state
    if (isLoading) {
        return (
            <div className="pt-20 pb-8 px-3 min-h-screen">
                <Helmet>
                    <title>Edit Thought | Smart Mentoring System</title>
                </Helmet>

                <div className="container mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                        <div className="lg:col-span-3">
                            <div className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[-1px_2px_6px_-1px_rgba(0,0,0,0.2)] border border-white/30">
                                <div className="animate-pulse">
                                    <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
                                    <div className="h-32 bg-gray-200 rounded mb-6"></div>
                                    <div className="h-12 bg-gray-200 rounded mb-6"></div>
                                    <div className="flex justify-between gap-3">
                                        <div className="h-10 bg-gray-200 rounded w-24"></div>
                                        <div className="h-10 bg-gray-200 rounded w-32"></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-2 bg-gray-50 rounded-xl shadow-lg border border-gray-200 p-4">
                            <div className="animate-pulse">
                                <div className="h-6 bg-gray-200 rounded w-1/2 mb-4"></div>
                                <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Show error state
    if (isFetchError) {
        return (
            <div className="pt-20 pb-8 px-3 min-h-screen">
                <div className="max-w-4xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-red-50 border-l-4 border-red-500 text-red-700 p-6 rounded-xl"
                    >
                        <div className="flex items-center gap-2 mb-4">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <h3 className="text-lg font-semibold">Error Loading Thought</h3>
                        </div>
                        <p className="mb-4">{fetchError?.response?.data?.error || "Failed to load thought. Please try again."}</p>
                        <button
                            onClick={() => navigate(-1)}
                            className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors"
                        >
                            Go Back
                        </button>
                    </motion.div>
                </div>
            </div>
        );
    }

    // Show unauthorized access
    if (thought && !isAuthorized) {
        return (
            <div className="pt-20 pb-8 px-3 min-h-screen">
                <div className="max-w-4xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-yellow-50 border-l-4 border-yellow-500 text-yellow-700 p-6 rounded-xl"
                    >
                        <div className="flex items-center gap-2 mb-4">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <h3 className="text-lg font-semibold">Unauthorized Access</h3>
                        </div>
                        <p className="mb-4">You can only edit your own thoughts.</p>
                        <button
                            onClick={() => navigate(-1)}
                            className="px-4 py-2 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 rounded-lg transition-colors"
                        >
                            Go Back
                        </button>
                    </motion.div>
                </div>
            </div>
        );
    }

    // Show thought not found
    if (!thought) {
        return (
            <div className="pt-20 pb-8 px-3 min-h-screen">
                <div className="max-w-4xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-red-50 border-l-4 border-red-500 text-red-700 p-6 rounded-xl"
                    >
                        <div className="flex items-center gap-2 mb-4">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <h3 className="text-lg font-semibold">Thought Not Found</h3>
                        </div>
                        <p className="mb-4">The thought you're trying to edit doesn't exist or has been deleted.</p>
                        <button
                            onClick={() => navigate(-1)}
                            className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors"
                        >
                            Go Back
                        </button>
                    </motion.div>
                </div>
            </div>
        );
    }

    return (
        <div className='container w-full mx-auto pt-20 pb-8 px-3 min-h-screen'>
            <Helmet>
                <title>Edit Thought | Smart Mentoring System</title>
            </Helmet>

            <div>
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                    {/* Form Section */}
                    <div className="lg:col-span-3">
                        {/* Error */}
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-red-50/80 backdrop-blur-sm border-l-4 border-red-500 text-red-700 p-2 mb-4 rounded-r-lg shadow-sm"
                                role="alert"
                            >
                                <div className="flex items-center gap-1.5">
                                    <FiAlertTriangle />
                                    <p className="font-medium">{error}</p>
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
                                    <FiUser className="text-teal-600" />
                                </span>
                                Edit Your Thought
                            </h3>

                            <form onSubmit={handleSubmit(onSubmit)}>
                                <div className="grid grid-cols-1 gap-6 mb-8">
                                    {/* Author Info (readonly fields) */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label htmlFor="author_name" className="block font-medium mb-2">
                                                Your Name
                                            </label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                                    <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                                </div>
                                                <input
                                                    id="author_name"
                                                    type="text"
                                                    value={thought.author_name}
                                                    readOnly
                                                    className="block w-full pl-[3.3rem] pr-3 py-3 text-sm lg:text-base rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:outline-none bg-gray-50 cursor-not-allowed"
                                                    autoComplete="off"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label htmlFor="author_department" className="block font-medium mb-2">
                                                Department
                                            </label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                                    <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                                </div>
                                                <input
                                                    id="author_department"
                                                    type="text"
                                                    value={thought.author_department}
                                                    readOnly
                                                    className="block w-full pl-[3.3rem] pr-3 py-3 text-sm lg:text-base rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:outline-none bg-gray-50 cursor-not-allowed"
                                                    autoComplete="off"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Post Content */}
                                    <div>
                                        <label htmlFor="content" className="block font-medium mb-2 ml-1">
                                            Your Thought <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <textarea
                                                id="content"
                                                {...register("content")}
                                                rows="10"
                                                className="block w-full pl-3 pr-3 py-3 text-sm lg:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                                placeholder="Share your thoughts, ideas, or experiences..."
                                                autoComplete="off"
                                            ></textarea>
                                            {errors.content && (
                                                <p className="mt-1 text-sm text-red-600 flex items-center">
                                                    <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                                    </svg>
                                                    {errors.content.message}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* File Upload */}
                                    <div>
                                        <label htmlFor="file-upload" className="block font-medium mb-2">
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
                                                            name="file-upload"
                                                            type="file"
                                                            className="hidden"
                                                            onChange={handleFileUpload}
                                                            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                                            aria-label="Upload file"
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
                                                        aria-label="Remove file"
                                                    >
                                                        <FaTrash className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Form Buttons */}
                                <div className="flex justify-between gap-3 mt-6">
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
                                        className={`px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center ${!isFormValid ? 'opacity-60 cursor-not-allowed' : ''}`}
                                        disabled={!isFormValid || isSubmitting}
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
                                                <FaSave className="hidden md:block mr-2" />
                                                Update Thought
                                            </>
                                        )}
                                    </motion.button>
                                </div>
                            </form>
                        </motion.div>
                    </div>

                    {/* Preview Section */}
                    <div className="lg:col-span-2 bg-gray-50 rounded-xl shadow-lg border border-gray-200 p-4 self-start sticky top-20">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                            <div className="flex items-center gap-3">
                                <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                                <h3 className="text-lg md:text-xl text-teal-800 font-bold">
                                    Post Preview
                                </h3>
                            </div>
                        </div>

                        <div className="bg-white p-4 md:p-6 rounded-lg border border-gray-300 shadow-sm">
                            <div className="flex justify-between items-start">
                                <div className="flex items-start">
                                    {thought.author_image && (
                                        <img
                                            src={thought.author_image}
                                            alt={thought.author_name}
                                            className="w-10 h-10 rounded-full mr-3 object-cover border-2 border-gray-300"
                                        />
                                    )}
                                    <div className="flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="font-semibold">{thought.author_name}</h3>
                                            {thought.author_designation && (
                                                <span className="px-2.5 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                                                    {thought.author_designation}
                                                </span>
                                            )}
                                        </div>
                                        <p className="hidden md:block text-sm">{thought.author_department}</p>
                                    </div>
                                </div>
                                <div className="text-xs">
                                    {new Date().toLocaleDateString('en-US', {
                                        year: 'numeric',
                                        month: 'short',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    })}
                                </div>
                            </div>

                            <div className="text-sm whitespace-pre-line break-all pt-3">
                                {formData.content ? (
                                    formData.content
                                ) : (
                                    <p className="italic text-gray-600">[Your post content will appear here]</p>
                                )}
                            </div>

                            {uploadedFile && (
                                <div className="flex items-center my-4 rounded-lg">
                                    <FaFile className="w-4 h-4 text-teal-700 mr-2" />
                                    <span className="text-sm font-medium text-teal-800">{uploadedFile.name}</span>
                                </div>
                            )}

                            {!formData.content && !uploadedFile && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
                                    className="mt-8 text-center text-teal-700 italic"
                                >
                                    <motion.div className="flex items-center justify-center space-x-1 pb-2">
                                        {[1, 2, 3].map((dot) => (
                                            <motion.div
                                                key={dot}
                                                className="w-2 h-2 bg-teal-700 rounded-full"
                                                animate={{
                                                    y: [0, -4, 0],
                                                    opacity: [0.5, 1, 0.5],
                                                }}
                                                transition={{
                                                    duration: 1,
                                                    repeat: Infinity,
                                                    delay: dot * 0.2,
                                                }}
                                            />
                                        ))}
                                    </motion.div>

                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        className="flex items-center justify-center"
                                    >
                                        <span className="text-teal-700 font-medium">
                                            Waiting for input...
                                        </span>
                                    </motion.div>
                                </motion.div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditThought;
