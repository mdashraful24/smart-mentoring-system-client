import { Helmet } from "react-helmet-async";
import useAuth from "../../../../../Hooks/useAuth";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import { useForm } from "react-hook-form";
import { FaCheck, FaPaperPlane, FaTrash } from "react-icons/fa";
import { IoIosArrowDown } from "react-icons/io";
import { useState } from "react";
import Swal from "sweetalert2";
import { motion } from "framer-motion";
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const AnnounceForm = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isPriorityOpen, setIsPriorityOpen] = useState(false);
    const navigate = useNavigate();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const schema = yup.object().shape({
        announcer_name: yup.string(),
        announcer_id: yup.string(),
        announcer_email: yup.string(),
        announcer_phone: yup.string(),
        announcer_role: yup.string(),
        announcer_department: yup.string(),
        announcer_image: yup.string(),
        announcement_title: yup.string().required('Title is required'),
        announcement_text: yup.string().required('Announcement text is required'),
        priority: yup.string().required('Priority level is required')
    });

    const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm({
        defaultValues: {
            announcer_name: `${user?.first_name} ${user?.last_name}`,
            announcer_id: user?.user_id,
            announcer_email: user?.email,
            announcer_phone: user?.phone_number,
            announcer_role: user?.role,
            announcer_department: user?.department,
            announcer_image: user?.image_url,
            announcement_title: '',
            announcement_text: '',
            priority: ''
        },
        resolver: yupResolver(schema)
    });

    // Watch all form data for live preview
    const formData = watch();

    // Check if all required fields are filled
    const isFormValid = formData.announcement_title && formData.announcement_text && formData.priority;

    // Check if any field has a value
    const hasInput = formData.announcement_title || formData.announcement_text || formData.priority;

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

    const onSubmit = async (data) => {
        Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-700">Publishing<span class="dot-animate inline-block w-[2ch] text-teal-800 text-left">.</span></span>',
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
                icon: 'scale-75 md:scale-100',
                htmlContainer: 'text-base text-gray-700',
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
            const res = await axiosSecure.post('/announcements', data);

            if (res.data?.insertedId || res.data?.id || res.data?._id) {
                Swal.fire({
                    title: "Success!",
                    text: "Announcement posted successfully!",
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
                        icon: 'scale-75 md:scale-100',
                        title: 'text-xl md:text-2xl font-bold text-teal-700',
                        htmlContainer: 'text-base text-gray-700',
                    },
                });
                reset();
            } else {
                Swal.fire({
                    title: 'Error!',
                    text: res.data || 'Announcement posted but with unexpected response',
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
                        icon: 'scale-75 md:scale-100',
                        title: 'text-xl md:text-2xl font-bold text-red-700',
                        htmlContainer: 'text-base text-gray-700',
                        confirmButton: `
                            bg-red-600 text-white font-medium py-2 px-4 rounded-md
                            shadow-md hover:shadow-lg transition-all duration-300
                        `,
                    }
                })
            }
        } catch (error) {
            Swal.fire({
                title: 'Error!',
                text: error.response?.data?.message || 'Failed to post announcement',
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
                    icon: 'scale-75 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-700',
                    htmlContainer: 'text-base text-gray-700',
                    confirmButton: `
                        bg-red-600 text-white font-medium py-2 px-4 rounded-md
                        shadow-md hover:shadow-lg transition-all duration-300
                    `,
                }
            })
        } finally {
            setIsSubmitting(false);
        }
    };

    const onCancel = () => {
        reset();
        toast.success("Announcement discarded", {
            icon: <FaTrash className="text-red-500 text-lg" />
        });

        setTimeout(() => {
            navigate('/dashboard');
        });
    };

    // const onCancel = () => {
    //     reset();
    //     Swal.fire({
    //         title: "Success!",
    //         text: "Announcement discarded",
    //         icon: "success",
    //         iconColor: '#0d9488',
    //         showConfirmButton: false,
    //         timer: 1000,
    //         backdrop: `
    //             url("/images/confetti-teal.svg")
    //             rgba(16,185,129,0.1)
    //             no-repeat
    //             center top
    //         `,
    //         customClass: {
    //             popup: 'rounded-xl shadow-xl border border-white/30',
    //             icon: 'scale-75 md:scale-100',
    //             title: 'text-xl md:text-2xl font-bold text-teal-700',
    //             htmlContainer: 'text-base text-gray-700',
    //         },
    //         didClose: () => navigate('/dashboard')
    //     });
    // };

    return (
        <div className='pt-20 pb-8 min-h-screen'>
            <Helmet>
                <title>Announcement Form | Smart Mentoring System</title>
            </Helmet>

            <div className="px-3">
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Form Section (Left) */}
                    <div className="w-full lg:w-7/12 bg-white rounded-xl shadow-xl overflow-hidden">
                        <div className="bg-gradient-to-r from-teal-900 to-teal-700 px-6 py-2">
                            <h2 className="text-xl font-bold text-white">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 inline-block mr-2 -mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                                </svg>
                                New Announcement
                            </h2>
                        </div>

                        <form onSubmit={handleSubmit(onSubmit)} className="px-4 md:px-6 pt-2 md:pt-4 pb-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5">
                                {[
                                    { label: "Announcer Name", field: "announcer_name" },
                                    { label: "Announcer ID", field: "announcer_id" },
                                    { label: "Department", field: "announcer_department" }
                                ].map((item, index) => (
                                    <div key={index} className="mb-4 md:mb-6">
                                        <label className="block font-semibold mb-1">
                                            {item.label}
                                        </label>
                                        <div>
                                            <input
                                                type="text"
                                                {...register(item.field)}
                                                readOnly
                                                className={`w-full px-3 py-2.5 border border-teal-600 rounded-md bg-gray-50 focus:outline-none cursor-not-allowed ${item.capitalize ? 'capitalize' : ''}`}
                                            />
                                        </div>
                                    </div>
                                ))}

                                {/* Priority Level - Custom Dropdown */}
                                <div className="mb-4 md:mb-6">
                                    <label className="block font-semibold mb-1">
                                        Priority Level <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => setIsPriorityOpen(!isPriorityOpen)}
                                            className={`w-full flex items-center justify-between px-3 py-2.5 border rounded-md text-left ${watch('priority')
                                                ? 'border-teal-600 bg-gray-50'
                                                : 'border-teal-600'
                                                } ${isPriorityOpen ? 'border-teal-600 ring-1 ring-teal-600' : ''
                                                } transition-all duration-200`}
                                        >
                                            <span className="capitalize">
                                                {watch('priority')
                                                    ? `${watch('priority')} priority`
                                                    : "Select priority"}
                                            </span>
                                            <IoIosArrowDown
                                                className={`ml-2 w-5 h-5 transition-transform ${isPriorityOpen ? 'transform rotate-180' : ''
                                                    }`}
                                            />
                                        </button>

                                        {/* Dropdown menu */}
                                        {isPriorityOpen && (
                                            <div className="absolute z-10 mt-1 w-full bg-white shadow-lg rounded-md border border-gray-200 py-0.5">
                                                {['normal', 'high', 'urgent'].map((option) => (
                                                    <div
                                                        key={option}
                                                        className={`px-3 py-2 hover:bg-teal-50 cursor-pointer capitalize flex items-center justify-between ${watch('priority') === option
                                                            ? "bg-teal-50 text-teal-800"
                                                            : "text-gray-800"
                                                            }`}
                                                        onClick={() => {
                                                            setValue('priority', option);
                                                            setIsPriorityOpen(false);
                                                        }}
                                                    >
                                                        {option} priority
                                                        {watch('priority') === option && (
                                                            <FaCheck className="h-4 w-4 text-teal-600" />
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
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

                            {/* Announcement content fields */}
                            <div className="mb-4 md:mb-6">
                                <label className="block font-semibold mb-1">
                                    Announcement Title <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        {...register("announcement_title", { required: "Title is required" })}
                                        className={`w-full px-3 py-2.5 border rounded-md placeholder:text-gray-500 focus:outline-none focus:ring-1 ${formData.announcement_title
                                            ? 'border-teal-600 bg-gray-50 focus:ring-teal-700'
                                            : 'border-teal-600 focus:ring-teal-700'
                                            }`}
                                        placeholder="Enter a clear and concise title"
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

                            <div className="mb-6">
                                <label className="block font-semibold mb-1">
                                    Announcement Text <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <textarea
                                        {...register("announcement_text", { required: "Announcement text is required" })}
                                        rows="6"
                                        className={`w-full px-3 py-2.5 border rounded-md placeholder:text-gray-500 focus:outline-none focus:ring-1 ${formData.announcement_text
                                            ? 'border-teal-600 bg-gray-50 focus:ring-teal-700'
                                            : 'border-teal-600 focus:ring-teal-700'
                                            }`}
                                        placeholder="Write your announcement details here..."
                                    ></textarea>
                                    {errors.announcement_text && (
                                        <p className="text-sm text-red-600 flex items-center">
                                            <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                            </svg>
                                            {errors.announcement_text.message}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-end space-x-4 text-sm md:text-base">
                                {hasInput && (
                                    <button
                                        type="button"
                                        onClick={onCancel}
                                        className="px-4 py-2 font-medium hover:font-semibold bg-white border border-gray-400 rounded-md shadow-sm hover:border-teal-600 hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-teal-600"
                                    >
                                        Cancel
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    disabled={!isFormValid || isSubmitting}
                                    className={`px-4 py-2 font-medium text-white rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500 ${!isFormValid
                                        ? 'bg-gray-400 cursor-not-allowed'
                                        : 'bg-teal-700 hover:bg-teal-800'
                                        }`}
                                >
                                    <FaPaperPlane className="mr-2 inline" />
                                    Publish Announcement
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Preview Section (Right) */}
                    <div className="w-full lg:w-5/12 bg-gray-50 rounded-xl shadow-xl overflow-hidden h-fit sticky top-20">
                        <div className="bg-gradient-to-r from-teal-900 to-teal-700 px-6 py-2">
                            <h2 className="text-xl font-bold text-white">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 inline-block mr-2 -mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                Live Preview
                            </h2>
                        </div>

                        <div className="p-4 md:p-6">
                            <div className="bg-gray-50 p-4 md:p-6 rounded-lg shadow-sm border border-gray-300">
                                <div className="flex justify-between items-start mb-3">
                                    <div className="flex items-center">
                                        {user?.image_url && (
                                            <img
                                                src={user.image_url}
                                                alt={formData.announcer_name}
                                                className="w-10 h-10 rounded-full mr-3 object-cover border-2 border-gray-300"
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

                                {/* Announcement Title */}
                                <div className="mb-4">
                                    <div className="flex items-center justify-between prose">
                                        <h4>
                                            {formData.announcement_title || '[No title yet]'}
                                        </h4>
                                    </div>
                                </div>

                                {/* Announcement Details */}
                                <div className="prose text-gray-800 max-w-none mb-2">
                                    {formData.announcement_text ? (
                                        <p className="whitespace-pre-line">{formData.announcement_text}</p>
                                    ) : (
                                        <p className="italic">[Announcement content will appear here]</p>
                                    )}
                                </div>

                                {/* Priority Level */}
                                {formData.priority && getPriorityBadge(formData.priority)}

                                {/* Animation */}
                                {!formData.announcement_title && !formData.announcement_text && (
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
            </div>
        </div>
    );
};

export default AnnounceForm;