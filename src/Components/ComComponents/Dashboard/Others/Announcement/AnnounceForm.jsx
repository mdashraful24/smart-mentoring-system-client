import { Helmet } from "react-helmet-async";
import useAuth from "../../../../../Hooks/useAuth";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import { useForm } from "react-hook-form";
import { FaPaperPlane } from "react-icons/fa";
import { IoIosArrowDown } from "react-icons/io";
import { useState } from "react";
import Swal from "sweetalert2";

const AnnounceForm = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isPriorityOpen, setIsPriorityOpen] = useState(false);

    const { register, handleSubmit, reset, watch, formState: { errors } } = useForm({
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
        }
    });

    // Watch changes in required fields
    const announcementTitle = watch("announcement_title");
    const announcementText = watch("announcement_text");
    const priority = watch("priority");

    // Check if all required fields are filled
    const isFormValid = announcementTitle && announcementText && priority;

    // Check if any field has a value
    const hasInput = announcementTitle || announcementText || priority;

    const onSubmit = async (data) => {
        Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-800">Publishing<span class="dot-animate inline-block w-[2ch] text-teal-800 text-left">.</span></span>',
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
                        title: 'text-xl md:text-2xl font-bold text-teal-800',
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
                        title: 'text-xl md:text-2xl font-bold text-red-800',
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
                    title: 'text-xl md:text-2xl font-bold text-red-800',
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
        Swal.fire({
            title: "Success!",
            text: "Announcement discarded",
            icon: "success",
            iconColor: '#0d9488',
            showConfirmButton: false,
            timer: 1000,
            backdrop: `
                url("/images/confetti-teal.svg")
                rgba(16,185,129,0.1)
                no-repeat
                center top
            `,
            customClass: {
                popup: 'rounded-xl shadow-xl border border-white/30',
                icon: 'scale-75 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-teal-800',
                htmlContainer: 'text-base text-gray-700',
            }
        });
    };

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Announcement Form | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-6 text-center bg-teal-50 p-1 shadow-md">
                Announcement Form
            </h2>

            <div className="max-w-5xl mx-auto px-3">
                <div className="bg-white rounded-xl shadow-xl overflow-hidden">
                    {/* Form Header */}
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
                                // { label: "Email", field: "announcer_email" },
                                // { label: "Phone", field: "announcer_phone" },
                                // { label: "Role", field: "announcer_role", capitalize: true },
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

                            {/* Priority Level */}
                            <div className="mb-4 md:mb-6">
                                <label className="block font-semibold mb-1">
                                    Priority Level <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <select
                                        {...register("priority", { required: "Priority level is required" })}
                                        onClick={() => setIsPriorityOpen(!isPriorityOpen)}
                                        className={`w-full px-3 py-2.5 border border-teal-600 rounded-md appearance-none focus:outline-none focus:ring-1 focus:ring-teal-700 ${priority ? 'bg-gray-50' : ''
                                            }`}
                                    >
                                        <option value="" disabled>
                                            Select Priority Level
                                        </option>
                                        <option value="normal">Normal Priority</option>
                                        <option value="high">High Priority</option>
                                        <option value="urgent">Urgent Priority</option>
                                    </select>
                                    <div className="absolute pointer-events-none top-3.5 right-0 flex items-center pr-3">
                                        <IoIosArrowDown className={` w-5 h-5 transition-transform ${isPriorityOpen ? 'transform rotate-180' : ''}`} />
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
                                    className={`w-full px-3 py-2.5 border rounded-md placeholder:text-gray-500 focus:outline-none focus:ring-1 ${announcementTitle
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
                                    className={`w-full px-3 py-2.5 border rounded-md placeholder:text-gray-500 focus:outline-none focus:ring-1 ${announcementText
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
            </div>
        </div>
    );
};

export default AnnounceForm;