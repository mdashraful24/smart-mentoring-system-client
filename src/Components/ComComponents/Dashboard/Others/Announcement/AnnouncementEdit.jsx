import { Helmet } from "react-helmet-async";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import { useForm } from "react-hook-form";
import { format } from "date-fns";
import Swal from "sweetalert2";
import { useEffect, useState } from "react";
import { FaArrowLeft } from "react-icons/fa";
import { IoIosArrowDown } from "react-icons/io";

const AnnouncementEdit = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [isPriorityOpen, setIsPriorityOpen] = useState(false);

    const { data: announcement, isLoading, isError } = useQuery({
        queryKey: ['announcement', id],
        queryFn: () => axiosSecure.get(`/announcements/${id}`).then(res => res.data)
    });

    const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm();

    useEffect(() => {
        if (announcement) {
            reset({
                announcement_title: announcement.announcement_title,
                announcement_text: announcement.announcement_text,
                priority: announcement.priority
            });
        }
    }, [announcement, reset]);

    const updateAnnouncement = useMutation({
        mutationFn: data => axiosSecure.patch(`/announcements/${id}`, data).then(res => res.data),
        onSuccess: () => {
            queryClient.invalidateQueries(['announcement', id]);
            queryClient.invalidateQueries(['announcer-announcements']);
            Swal.fire({
                title: "Success!",
                text: "Announcement updated successfully.",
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
                // timerProgressBar: true,
                didClose: () => navigate('/announcements-list')
            });
        },
        onError: error =>
            Swal.fire({
                title: 'Error!',
                text: error?.response?.data?.message || 'Failed to update announcement',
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
    });

    const onSubmit = async (data) => {
        // Check if any field has changed
        const hasChanges =
            data.announcement_title !== announcement.announcement_title ||
            data.announcement_text !== announcement.announcement_text ||
            data.priority !== announcement.priority;

        if (!hasChanges) {
            Swal.fire({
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
                    icon: 'scale-75 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-amber-800',
                    htmlContainer: 'text-base text-gray-700',
                    confirmButton: `
                                    bg-amber-600 text-white font-medium py-2 px-4 rounded-md
                                    shadow-md hover:shadow-lg transition-all duration-300
                                `,
                }
            });
            return;
        }

        Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-800">Updating<span class="dot-animate inline-block w-[2ch] text-teal-800 text-left">.</span></span>',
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
            await updateAnnouncement.mutateAsync(data);
        } catch (error) {
            Swal.close();
        }
    };

    if (isLoading) return <div className="flex justify-center h-screen items-center"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div></div>;

    if (isError || !announcement) {
        return (
            <div className="text-center py-12">
                <p className="text-red-500 text-lg">Failed to load announcement.</p>
                <button onClick={() => navigate('/announcements-list')} className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700">Back to Announcements</button>
            </div>
        );
    }

    return (
        <div className="pt-16 pb-8 bg-gray-50 min-h-screen">
            <Helmet><title>Edit Announcement | Smart Mentoring System</title></Helmet>

            <h2 className="text-xl md:text-2xl text-center font-bold text-teal-800 mb-6 bg-teal-50 p-2 shadow-md">
                Edit Announcement
            </h2>

            <div className="grid lg:grid-cols-3 gap-5 px-3">
                <div className="lg:col-span-2">
                    <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                        <div className="bg-gradient-to-r from-teal-900 to-teal-700 px-6 py-3">
                            <h2 className="text-lg font-bold text-white"><FaArrowLeft onClick={() => navigate('/announcements-list')} className="inline mr-2 cursor-pointer" />Edit Your Announcement</h2>
                        </div>

                        <form onSubmit={handleSubmit(onSubmit)} className="px-4 md:px-6 pt-4 pb-6 space-y-6">
                            {/* Fields: Priority, Title, Text */}
                            <div className="flex flex-col md:flex-row lg:items-center justify-between gap-5">
                                {/* Priority */}
                                <div className="md:w-4/12">
                                    <label className="block font-semibold mb-1">
                                        Priority Level <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <select
                                            {...register("priority", { required: "Priority is required" })}
                                            onClick={() => setIsPriorityOpen(!isPriorityOpen)}
                                            className={`w-full px-3 py-2.5 border rounded-md appearance-none focus:outline-none focus:ring-1 focus:ring-teal-700 ${watch('priority') ? 'bg-gray-50' : 'bg-white'}`}
                                        >
                                            <option value="" disabled>Select Priority Level</option>
                                            <option value="normal">Normal Priority</option>
                                            <option value="high">High Priority</option>
                                            <option value="urgent">Urgent Priority</option>
                                        </select>
                                        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                            <IoIosArrowDown className={`w-5 h-5 transform ${isPriorityOpen ? 'rotate-180' : ''}`} />
                                        </div>
                                        {errors.priority && <p className="text-red-600 text-sm mt-1">{errors.priority.message}</p>}
                                    </div>
                                </div>

                                {/* Title */}
                                <div className="md:w-full">
                                    <label className="block font-semibold mb-1">
                                        Announcement Title <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Edit your title"
                                        {...register("announcement_title", {
                                            required: "Title is required",
                                            minLength: { value: 5, message: "Minimum 5 characters" },
                                            maxLength: { value: 100, message: "Maximum 100 characters" }
                                        })}
                                        className={`w-full px-3 py-2.5 border rounded-md focus:outline-none focus:ring-1 ${watch('announcement_title') ? 'border-teal-600 bg-gray-50 focus:ring-teal-700' : 'border-teal-600 focus:ring-teal-700'}`}
                                    />
                                    {errors.announcement_title && <p className="text-red-600 text-sm mt-1">{errors.announcement_title.message}</p>}
                                </div>
                            </div>

                            {/* Announcement Text */}
                            <div>
                                <label className="block font-semibold mb-1">
                                    Announcement Text <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    rows="8"
                                    placeholder="Update your announcement..."
                                    {...register("announcement_text", {
                                        required: "Content is required",
                                        minLength: { value: 10, message: "Minimum 10 characters" },
                                        maxLength: { value: 2000, message: "Maximum 2000 characters" }
                                    })}
                                    className={`w-full px-3 py-2.5 border rounded-md focus:outline-none focus:ring-1 ${watch('announcement_text') ? 'border-teal-600 bg-gray-50 focus:ring-teal-700' : 'border-teal-600 focus:ring-teal-700'}`}
                                ></textarea>
                                {errors.announcement_text && <p className="text-red-600 text-sm mt-1">{errors.announcement_text.message}</p>}
                            </div>

                            {/* Action Buttons */}
                            <div className="flex justify-end space-x-4 text-sm md:text-base mt-6">
                                <button
                                    type="button"
                                    onClick={() => navigate('/announcements-list')}
                                    className="px-4 py-2 font-medium bg-white border border-gray-400 rounded-md shadow-sm hover:border-teal-600 hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-teal-600"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting || (
                                        watch('announcement_title') === announcement.announcement_title &&
                                        watch('announcement_text') === announcement.announcement_text &&
                                        watch('priority') === announcement.priority
                                    )}
                                    className={`flex items-center px-4 py-2 font-medium text-white bg-teal-700 border border-transparent rounded-md shadow-sm hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 ${isSubmitting || (
                                        watch('announcement_title') === announcement.announcement_title &&
                                        watch('announcement_text') === announcement.announcement_text &&
                                        watch('priority') === announcement.priority
                                    ) ? 'opacity-70 cursor-not-allowed' : ''
                                        }`}
                                >
                                    Save Changes
                                    {/* {isSubmitting ? <><CgSpinner className="mr-2 animate-spin" />Saving...</> : <><FaPaperPlane className="mr-2" />Save Changes</>} */}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                <div className="lg:col-span-1">
                    {/* Announcement Details & Preview */}
                    <div className="grid grid-cols-1 gap-y-5">
                        {/* Details */}
                        <div className="bg-gray-50 p-4 rounded-lg shadow-lg border border-gray-200">
                            <h3 className="font-bold text-lg text-teal-800 mb-2">Announcement Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-5 text-sm">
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
                                <div>
                                    <p className="font-semibold">Current Priority</p>
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${announcement.priority === 'urgent'
                                        ? 'bg-red-100 text-red-800'
                                        : announcement.priority === 'high'
                                            ? 'bg-blue-100 text-blue-800'
                                            : 'bg-green-100 text-green-800'
                                        }`}>
                                        {announcement.priority}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Preview */}
                        <div className="bg-gray-50 p-4 rounded-lg shadow-lg border border-gray-200 prose max-w-full text-sm">
                            <h3 className="font-bold text-teal-800">Preview</h3>
                            <h4 className="text-teal-900">{watch('announcement_title') || "Your announcement title"}</h4>
                            <div className="whitespace-pre-line text-gray-800 mt-2">
                                {watch('announcement_text') || "Your announcement content will appear here"}
                            </div>
                            <div className="mt-4 capitalize">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${watch('priority') === 'urgent'
                                    ? 'bg-red-100 text-red-800'
                                    : watch('priority') === 'high'
                                        ? 'bg-blue-100 text-blue-800'
                                        : 'bg-green-100 text-green-800'
                                    }`}>
                                    {watch('priority') ? `${watch('priority')} priority` : "Priority"}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnnouncementEdit;