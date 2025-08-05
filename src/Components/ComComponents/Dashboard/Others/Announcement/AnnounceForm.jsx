import { Helmet } from "react-helmet-async";
import useAuth from "../../../../../Hooks/useAuth";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import { useForm } from "react-hook-form";
import { toast } from "react-hot-toast";
import { FaPaperPlane } from "react-icons/fa";
import { IoIosArrowDown } from "react-icons/io";
import { useState } from "react";
import { CgSpinner } from "react-icons/cg";

const AnnounceForm = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [isSubmitting, setIsSubmitting] = useState(false);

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

    // Watch changes in editable fields
    const announcementTitle = watch("announcement_title");
    const announcementText = watch("announcement_text");
    const priority = watch("priority");

    // Check if any field has a value
    const hasInput = announcementTitle || announcementText || priority;

    const onSubmit = async (data) => {
        setIsSubmitting(true);
        try {
            const res = await axiosSecure.post('/announcements', data);
            console.log('Full response:', res);

            // More flexible success check
            if (res.data?.insertedId || res.data?.id || res.data?._id) {
                toast.success('Announcement posted successfully!');
                reset();
            } else {
                console.warn('Unexpected response format:', res.data);
                toast.error('Announcement posted but with unexpected response');
            }
        } catch (error) {
            console.error('Error details:', {
                message: error.message,
                response: error.response?.data,
                stack: error.stack
            });
            toast.error(error.response?.data?.message || 'Failed to post announcement');
        } finally {
            setIsSubmitting(false);
        }
    };

    const onCancel = () => {
        reset();
        toast('Announcement discarded', {
            icon: '🗑️',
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
                                        className={`w-full px-3 py-2.5 border border-teal-600 rounded-md appearance-none focus:outline-none focus:ring-1 focus:ring-teal-700 ${priority ? 'bg-gray-50' : ''
                                            }`}
                                    // className={`w-full px-3 py-2.5 border rounded-md appearance-none focus:outline-none focus:ring-1 ${priority === 'urgent' ? 'border-red-500 bg-red-50 focus:ring-red-500' :
                                    //         priority === 'high' ? 'border-orange-500 bg-orange-50 focus:ring-orange-500' :
                                    //             priority === 'normal' ? 'border-teal-600 bg-teal-50 focus:ring-teal-500' :
                                    //                 'border-teal-600 focus:ring-teal-500'
                                    //     }`}
                                    >
                                        <option value="" disabled>
                                            Select Priority Level
                                        </option>
                                        <option value="normal">Normal Priority</option>
                                        <option value="high">High Priority</option>
                                        <option value="urgent">Urgent Priority</option>
                                    </select>
                                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                                        <IoIosArrowDown className="w-5 h-5" />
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
                                    className={`w-full px-3 py-2.5 border rounded-md focus:outline-none focus:ring-1 ${announcementTitle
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
                                    rows="3"
                                    className={`w-full px-3 py-2.5 border rounded-md focus:outline-none focus:ring-1 ${announcementText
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
                                disabled={isSubmitting}
                                className={`px-4 py-2 font-medium text-white bg-teal-700 border border-transparent rounded-md shadow-sm hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 ${isSubmitting ? 'opacity-90 cursor-not-allowed' : ''}`}
                            >
                                {isSubmitting ? (
                                    <span className="flex items-center justify-center">
                                        <CgSpinner className="mr-2 text-xl inline animate-spin" />
                                        Publishing...
                                    </span>
                                ) : (
                                    <>
                                        <FaPaperPlane className="mr-2 inline" />
                                        Publish Announcement
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AnnounceForm;