import React, { useContext, useState, useRef } from "react";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import { AuthContext } from "../../../../../Providers/AuthProviders";
import { Helmet } from "react-helmet-async";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import Swal from "sweetalert2";
import { FiMessageSquare, FiSend, FiX } from "react-icons/fi";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { FaBan, FaWindowClose } from "react-icons/fa";

// Utility functions for time conversion
const convertToBangladeshTime = (utcDate) => {
    const date = new Date(utcDate);
    date.setHours(date.getHours() + 6);
    return date;
};

const formatBangladeshDate = (dateString) => {
    return convertToBangladeshTime(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
};

const formatBangladeshTime = (dateString) => {
    return convertToBangladeshTime(dateString).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
};

const CounsellingRequestFromMentor = () => {
    const axiosSecure = useAxiosSecure();
    const { user } = useContext(AuthContext);
    const [sortOption, setSortOption] = useState('recent');
    const [expandedRow, setExpandedRow] = useState(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [responseRequest, setResponseRequest] = useState(null);
    const [originalRequest, setOriginalRequest] = useState(null);
    const [responseDetails, setResponseDetails] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const tableRef = useRef(null);

    // // Prevent body scrolling when modal is open
    // useEffect(() => {
    //     const handleTouchMove = (e) => {
    //         if (isEditModalOpen) {
    //             e.preventDefault();
    //         }
    //     };

    //     if (isEditModalOpen) {
    //         document.body.style.overflow = 'hidden';
    //         document.addEventListener('touchmove', handleTouchMove, { passive: false });
    //     } else {
    //         document.body.style.overflow = 'auto';
    //         document.removeEventListener('touchmove', handleTouchMove);
    //     }

    //     return () => {
    //         document.body.style.overflow = 'auto';
    //         document.removeEventListener('touchmove', handleTouchMove);
    //     };
    // }, [isEditModalOpen]);

    // Fetch counselling requests
    const { data: requests = [], isLoading, isError, refetch } = useQuery({
        queryKey: ['counselling-requests', user?.email, sortOption],
        queryFn: async () => {
            const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}?sort=${sortOption}`);
            return res.data;
        },
        enabled: !!user?.email
    });

    // Fetch response data when a row is expanded
    const { data: responsesData = [] } = useQuery({
        queryKey: ['counselling-responses', expandedRow],
        queryFn: async () => {
            if (!expandedRow) return {};
            const res = await axiosSecure.get(`/requests-from-mentor/${expandedRow}`);
            return res.data.reduce((acc, response) => {
                acc[response.original_request_id] = response;
                return acc;
            }, {});
        },
        enabled: !!expandedRow
    });

    // Mutation for updating request status
    const { mutateAsync: updateRequestStatus } = useMutation({
        mutationFn: async ({ id, status }) => {
            const res = await axiosSecure.patch(`/requests-to-mentor/${id}`, { status });
            return res.data;
        },
        onSuccess: () => {
            refetch();
        },
        onError: (error) => {
            console.error('Update error:', error);
            Swal.fire({
                title: 'Update Error',
                text: `Failed to update request status: ${error.message}`,
                icon: 'error',
                // background: '#fef2f2',
                color: '#7f1d1d',
                iconColor: '#dc2626',
                confirmButtonText: 'Try again',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `
                        bg-gradient-to-r from-red-500 to-red-600
                        text-white font-medium py-2.5 px-6 rounded-lg
                        shadow-md hover:shadow-lg transition-all duration-300
                    `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                },
                backdrop: `
                    rgba(226, 55, 68, 0.1)
                    center top
                    no-repeat
                `,
                buttonsStyling: false
            });
        }
    });

    // Mutation for creating response
    const { mutateAsync: createResponse } = useMutation({
        mutationFn: async (responseData) => {
            const res = await axiosSecure.post('/requests-from-mentor', responseData);
            return res.data;
        },
        onError: (error) => {
            console.error('Create response error:', error);
            Swal.fire({
                title: 'Submission Error',
                text: `Failed to submit response: ${error.message}`,
                icon: 'error',
                // background: '#fef2f2',
                color: '#7f1d1d',
                iconColor: '#dc2626',
                confirmButtonText: 'Try again',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `
                        bg-gradient-to-r from-red-500 to-red-600
                        text-white font-medium py-2.5 px-6 rounded-lg
                        shadow-md hover:shadow-lg transition-all duration-300
                    `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                },
                backdrop: `
                    rgba(226, 55, 68, 0.1)
                    center top
                    no-repeat
                `,
                buttonsStyling: false
            });
        }
    });

    const handleRowClick = (request, e) => {
        if (e.target.closest('button, a')) {
            return;
        }
        setExpandedRow(expandedRow === request.id ? null : request.id);
    };

    const handleEditClick = (request, e) => {
        e.stopPropagation();
        if (request.status === 'approved') return;

        setResponseRequest({ ...request });
        setOriginalRequest({ ...request });
        setResponseDetails("");
        setIsEditModalOpen(true);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setResponseRequest(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const hasChanges = () => {
        if (!originalRequest || !responseRequest) return false;
        return (
            originalRequest.counselling_details !== responseRequest.counselling_details
        );
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();

        if (!hasChanges() && !responseDetails.trim()) {
            Swal.fire({
                title: 'No Changes Made',
                text: 'You have not made any changes to the request or added a response.',
                icon: 'info',
                iconColor: '#d97706',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    title: 'text-xl md:text-2xl font-bold text-amber-600',
                    icon: 'scale-100',
                    htmlContainer: 'text-base',
                    confirmButton: `
                        bg-gradient-to-r from-amber-500 to-amber-700
                        text-white font-medium py-2 px-5 rounded-lg
                        shadow-md hover:shadow-lg transition-all duration-300
                    `,
                    popup: 'rounded-2xl shadow-xl border border-white/30'
                },
                backdrop: `
                    rgba(251,191,36,0.1)
                    center top
                    no-repeat
                `,
                buttonsStyling: false
            });
            return;
        }

        const confirmResult = await Swal.fire({
            title: 'Confirm Update',
            text: 'Are you sure you want to update this counseling request?',
            icon: 'question',
            iconColor: '#0d9488',
            showCancelButton: true,
            confirmButtonColor: '#0d9488',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Yes, update it!',
            backdrop: `
                rgba(16,185,129,0.1)
                url("/images/confetti-teal.svg")
                center top
                no-repeat
            `,
            customClass: {
                popup: 'rounded-2xl shadow-xl border border-white/30',
                title: 'text-xl md:text-2xl font-bold text-teal-600',
                icon: 'scale-100',
                htmlContainer: 'text-base',
                confirmButton: `
                    bg-gradient-to-r from-teal-600 to-teal-500
                    text-white font-medium py-2 px-4 rounded-lg
                    shadow-md hover:shadow-lg transition-all duration-300
                    focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-opacity-50
                `,
                cancelButton: `
                    py-2 px-4 rounded-lg p-1 transition-colors
                `
            },
        });

        if (!confirmResult.isConfirmed) {
            return;
        }

        setSubmitting(true);
        Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-600">Responding<span class="dot-animate inline-block w-[2ch] text-teal-600 text-left">.</span></span>',
            html: 'Please wait while we submit your counselling request response.',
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

        try {
            // If response details are provided, create a response
            if (responseDetails.trim()) {
                await updateRequestStatus({ id: responseRequest.id, status: 'approved' });

                const responseData = {
                    original_request_id: responseRequest.id,
                    student_id: responseRequest.student_id,
                    student_name: responseRequest.student_name,
                    student_email: responseRequest.student_email,
                    student_phone: responseRequest.student_phone,
                    student_department: responseRequest.student_department,
                    student_semester: responseRequest.student_semester,
                    mentor_name: responseRequest.mentor_name,
                    mentor_id: responseRequest.mentor_id,
                    mentor_email: responseRequest.mentor_email,
                    mentor_phone: responseRequest.mentor_phone,
                    mentor_designation: responseRequest.mentor_designation,
                    mentor_department: responseRequest.mentor_department,
                    counselling_reason: responseRequest.counselling_reason,
                    counselling_title: `Re: ${responseRequest.counselling_title}`,
                    counselling_details: responseDetails,
                    requester_id: user?.user_id || user?.id,
                    requester_name: `${user?.first_name} ${user?.last_name}`,
                    requester_email: user?.email,
                    requester_phone: user?.phone_number,
                    requester_designation: user?.designation,
                    requester_department: user?.department,
                    requester_role: user?.role,
                    status: 'approved'
                };

                await createResponse(responseData);
            }

            // If request details were changed, update the request
            if (hasChanges()) {
                await updateRequest(responseRequest);
            }

            Swal.fire({
                icon: 'success',
                iconColor: '#0d9488',
                title: responseDetails.trim() ? 'Response Sent Successfully' : 'Request Updated Successfully',
                text: responseDetails.trim()
                    ? 'Your response has been sent to the student'
                    : 'The counseling request has been updated',
                showConfirmButton: false,
                timer: 2000,
                backdrop: `
                    rgba(16,185,129,0.1)
                    url("/images/confetti-teal.svg")
                    center top
                    no-repeat
                `,
                customClass: {
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    title: 'text-2xl font-bold text-teal-600',
                    htmlContainer: 'text-base'
                },
            });

            // Reset form and close modal
            setIsEditModalOpen(false);
            setResponseRequest(null);
            setResponseDetails("");
            setSubmitting(false);
            await refetch();

        } catch (error) {
            setSubmitting(false);
            Swal.fire({
                title: 'Submission Error',
                text: `An error occurred while processing your request: ${error.message}`,
                icon: 'error',
                // background: '#fef2f2',
                // color: '#7f1d1d',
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
                    title: 'text-xl md:text-2xl font-bold text-red-600',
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

    if (isError) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p className="text-red-500">Failed to load counseling requests. Please try again later.</p>
            </div>
        );
    }

    return (
        <div className='pt-16 pb-8 min-h-screen'>
            <Helmet>
                <title>Counselling Request From Mentor | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl lg:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Counselling Request From Mentor
            </h2>

            <div className="px-3">
                <div className="w-full mx-auto overflow-x-auto max-h-[700px] relative" ref={tableRef}>
                    <table className="w-full text-sm text-left border border-gray-200">
                        <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white sticky top-0 z-10">
                            <tr>
                                <th className="px-3 py-3 border-b">Student Id</th>
                                <th className="px-3 py-3 border-b">Student Name</th>
                                <th className="px-3 py-3 border-b">Email</th>
                                <th className="px-3 py-3 border-b">Department</th>
                                <th className="px-3 py-3 border-b">Semester</th>
                                <th className="px-3 py-3 border-b">Reason</th>
                                <th className="px-3 py-3 border-b">Request Date</th>
                                <th className="px-3 py-3 border-b">Status</th>
                                <th className="px-3 py-3 text-center border-b">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={10} className="py-8 text-center">
                                        <div className="flex justify-center items-center">
                                            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
                                        </div>
                                    </td>
                                </tr>
                            ) : requests.length === 0 ? (
                                <tr>
                                    <td colSpan={10} className="py-8 text-center text-base">
                                        <p>No counselling requests found.</p>
                                    </td>
                                </tr>
                            ) : (
                                requests.map((request) => (
                                    <React.Fragment key={request.id}>
                                        <tr
                                            className={`cursor-pointer transition-colors duration-200 ${expandedRow === request.id
                                                ? 'bg-teal-50 border-l-4 border-teal-500'
                                                : 'bg-white hover:bg-teal-50'
                                                }`}
                                            onClick={(e) => handleRowClick(request, e)}
                                        >
                                            <td className="px-3 py-3 border-b text-teal-700 font-medium">{request.student_id}</td>
                                            <td className="px-3 py-3 border-b font-medium">{request.student_name}</td>
                                            <td className="px-3 py-3 border-b">{request.student_email}</td>
                                            <td className="px-3 py-3 border-b">{request.student_department}</td>
                                            <td className="px-3 py-3 border-b font-medium">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">
                                                    {request.student_semester}
                                                </span>
                                            </td>
                                            <td className="px-3 py-3 border-b">{request.counselling_reason}</td>
                                            <td className="px-3 py-3 border-b">
                                                {/* {formatBangladeshDate(request.request_date || request.updated_at)} */}
                                                {format(new Date(request.request_date || request.updated_at), 'MMMM d, yyyy')}
                                            </td>
                                            <td className="px-3 py-3 border-b font-semibold">
                                                {request.status === 'pending' && (
                                                    <span className="px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">
                                                        Pending
                                                    </span>
                                                )}
                                                {request.status === 'approved' && (
                                                    <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                                                        Accepted & Responded
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3 py-1 text-center border-b">
                                                <button
                                                    onClick={(e) => handleEditClick(request, e)}
                                                    className={`px-3 py-2 text-white font-medium rounded-md transition-colors duration-200 ${request.status === 'approved'
                                                        ? 'bg-gray-400 cursor-not-allowed'
                                                        : 'bg-teal-800 hover:bg-teal-900 hover:shadow-md'
                                                        }`}
                                                    disabled={request.status === 'approved'}
                                                >
                                                    <FiSend />
                                                </button>
                                            </td>
                                        </tr>

                                        {expandedRow === request.id && (
                                            <tr className="bg-teal-50">
                                                <td colSpan={9} className="px-3 py-3 border">
                                                    <motion.div
                                                        initial={{ opacity: 0, height: 0 }}
                                                        animate={{ opacity: 1, height: 'auto' }}
                                                        transition={{ duration: 0.2 }}
                                                        className="overflow-hidden"
                                                    >
                                                        <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                                <div className="space-y-1">
                                                                    <h4 className="font-bold text-teal-800">Student's Information:</h4>
                                                                    <p><span className="font-semibold">ID:</span> {request.student_id}</p>
                                                                    <p><span className="font-semibold">Name:</span> {request.student_name}</p>
                                                                    <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.student_email}`} className="text-blue-700 hover:underline">
                                                                        {request.student_email}
                                                                    </a></p>
                                                                    <p><span className="font-semibold">Phone:</span> <a href={`mailto:${request.student_phone}`} className="text-blue-700 hover:underline">
                                                                        {request.student_phone}
                                                                    </a></p>
                                                                    <p><span className="font-semibold">Semester:</span> {request.student_semester}</p>
                                                                    <p><span className="font-semibold">Department:</span> {request.student_department}</p>
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <h4 className="font-bold text-teal-800">Requester Information:</h4>
                                                                    <p><span className="font-semibold">ID:</span> {request.requester_id}</p>
                                                                    <p><span className="font-semibold">Name:</span> {request.requester_name}</p>
                                                                    <p><span className="font-semibold">Designation:</span> {request.requester_designation}</p>
                                                                    <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.requester_email}`} className="text-blue-700 hover:underline">
                                                                        {request.requester_email}
                                                                    </a></p>
                                                                    <p><span className="font-semibold">Phone:</span> <a href={`tel:${request.requester_phone}`} className="text-blue-700 hover:underline">
                                                                        {request.requester_phone}
                                                                    </a></p>
                                                                    <p><span className="font-semibold">Department:</span> {request.requester_department}</p>
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
                                                                    <p><span className="font-semibold">Reason:</span> {request.counselling_reason}</p>
                                                                    <p><span className="font-semibold">Title:</span> {request.counselling_title}</p>
                                                                    <p><span className="font-semibold">Details:</span> {request.counselling_details}</p>
                                                                    <p><span className="font-semibold">Request Date:
                                                                        {/* </span> {formatBangladeshDate(request.request_date)} at {formatBangladeshTime(request.request_date)} */}
                                                                    </span> {format(new Date(request.request_date), 'MMMM d, yyyy - h:mm a')}
                                                                    </p>
                                                                    {request.updated_at && (
                                                                        // <p><span className="font-semibold">Last Updated:</span> {formatBangladeshDate(request.updated_at)} at {formatBangladeshTime(request.updated_at)}</p>
                                                                        <p><span className="font-semibold">Last Updated:</span> {format(new Date(request.updated_at), 'MMMM d, yyyy - h:mm a')}</p>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Display Counselling response if available */}
                                                            {responsesData[request.id] && (
                                                                <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
                                                                    <h4 className="font-bold text-teal-800 mb-3">Counselling Response:</h4>
                                                                    <div className="flex items-start space-x-2">
                                                                        <div className="flex-shrink-0">
                                                                            <FiMessageSquare className="h-5 w-5 text-teal-600" />
                                                                        </div>
                                                                        <div className="flex-1 min-w-0">
                                                                            <p className="whitespace-pre-wrap">
                                                                                {responsesData[request.id].counselling_details}
                                                                            </p>
                                                                            <p className="text-xs mt-2">
                                                                                {/* Responded on: {formatBangladeshDate(responsesData[request.id].created_at)} at {formatBangladeshTime(responsesData[request.id].created_at)} */}
                                                                                Responded on: {format(new Date(responsesData[request.id].created_at), 'MMMM d, yyyy - h:mm a')}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </motion.div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Combined Edit and Response Modal */}
            <AnimatePresence>
                {isEditModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-3"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ type: "spring", damping: 25, stiffness: 400 }}
                            className="bg-white/90 backdrop-blur-lg border border-teal-100 shadow-2xl rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
                        >
                            <div className="p-4 md:p-6 overflow-hidden">
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="text-lg md:text-xl text-teal-800 font-semibold">
                                        {responseRequest?.status === 'pending' ? 'Respond to Counseling Request' : 'Edit Counseling Request'}
                                    </h3>
                                    <button
                                        onClick={() => {
                                            setIsEditModalOpen(false);
                                            toast.success("Respond Counseling Request Modal Closed", {
                                                icon: <FaWindowClose className="text-blue-600 text-lg" />
                                            });
                                        }}
                                        className="p-0.5 md:p-1 hover:bg-gray-300 rounded-full transition"
                                    >
                                        <FiX className="h-5 w-5" />
                                    </button>
                                </div>

                                {responseRequest && (
                                    <form onSubmit={handleEditSubmit}>
                                        {responseRequest.status === 'pending' && (
                                            <div>
                                                <label className="block font-medium mb-2">
                                                    Your Response <span className="text-red-500">*</span>
                                                </label>
                                                <div className="relative">
                                                    <div className="absolute top-2 left-3">
                                                        <FiMessageSquare className="h-9 w-9 text-teal-600 mr-5 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm" />
                                                    </div>
                                                    <textarea
                                                        rows={5}
                                                        value={responseDetails}
                                                        onChange={(e) => setResponseDetails(e.target.value)}
                                                        className="w-full pl-14 pr-3 py-2 border border-teal-600 rounded-lg focus:ring-1 focus:ring-teal-500 focus:outline-none focus:shadow-md bg-white resize-none"
                                                        placeholder="Enter your response to the student"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex justify-between items-center space-x-4 mt-5">
                                            <motion.button
                                                type="button"
                                                onClick={() => {
                                                    setIsEditModalOpen(false);
                                                    toast.success("Respond Counseling Request Canceled", {
                                                        icon: <FaBan className="text-red-600 text-lg" />
                                                    });
                                                }}
                                                whileHover={{ scale: 1.03 }}
                                                whileTap={{ scale: 0.97 }}
                                                className="px-4 py-2 border border-gray-500 rounded-lg text-sm md:text-base font-medium hover:bg-gray-50 transition"
                                            >
                                                Cancel
                                            </motion.button>

                                            <motion.button
                                                type="submit"
                                                whileHover={{ scale: 1.03 }}
                                                whileTap={{ scale: 0.97 }}
                                                disabled={submitting}
                                                className={`px-4 py-2 text-white text-sm md:text-base font-medium rounded-lg transition ${submitting
                                                    ? 'bg-teal-800 cursor-not-allowed'
                                                    : 'bg-teal-800 hover:bg-teal-700'
                                                    }`}
                                            >
                                                {submitting ? (
                                                    <>
                                                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                        </svg>
                                                        Processing...
                                                    </>
                                                ) : (
                                                    <>
                                                        <FiSend className="hidden md:inline mr-2" />
                                                        Accept & Send Response
                                                    </>
                                                )}
                                            </motion.button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CounsellingRequestFromMentor;









// // Reserve Code
// import React, { useContext, useState, useRef } from "react";
// import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
// import { AuthContext } from "../../../../../Providers/AuthProviders";
// import { Helmet } from "react-helmet-async";
// import { useQuery, useMutation } from "@tanstack/react-query";
// import { motion, AnimatePresence } from "framer-motion";
// import Swal from "sweetalert2";
// import { FiMessageSquare, FiSend, FiX } from "react-icons/fi";
// import { format } from "date-fns";
// import toast from "react-hot-toast";
// import { FaBan, FaWindowClose } from "react-icons/fa";
// import MessageComponent from "../../../../../Shared/MessageCom/MessageComponent";

// // Utility functions for time conversion
// const convertToBangladeshTime = (utcDate) => {
//     const date = new Date(utcDate);
//     date.setHours(date.getHours() + 6);
//     return date;
// };

// const formatBangladeshDate = (dateString) => {
//     return convertToBangladeshTime(dateString).toLocaleDateString('en-US', {
//         year: 'numeric',
//         month: 'short',
//         day: 'numeric'
//     });
// };

// const formatBangladeshTime = (dateString) => {
//     return convertToBangladeshTime(dateString).toLocaleTimeString('en-US', {
//         hour: '2-digit',
//         minute: '2-digit',
//         hour12: true
//     });
// };

// const CounsellingRequestFromMentor = () => {
//     const axiosSecure = useAxiosSecure();
//     const { user } = useContext(AuthContext);
//     const [sortOption, setSortOption] = useState('recent');
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [isEditModalOpen, setIsEditModalOpen] = useState(false);
//     const [responseRequest, setResponseRequest] = useState(null);
//     const [originalRequest, setOriginalRequest] = useState(null);
//     const [responseDetails, setResponseDetails] = useState("");
//     const [submitting, setSubmitting] = useState(false);
//     const [selectedConversation, setSelectedConversation] = useState(null);
//     const [unreadCounts, setUnreadCounts] = useState({});
//     const tableRef = useRef(null);

//     // Fetch counselling requests
//     const { data: requests = [], isLoading, isError, refetch } = useQuery({
//         queryKey: ['counselling-requests', user?.email, sortOption],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}?sort=${sortOption}`);
//             return res.data;
//         },
//         enabled: !!user?.email
//     });

//     // Fetch response data when a row is expanded
//     const { data: responsesData = [] } = useQuery({
//         queryKey: ['counselling-responses', expandedRow],
//         queryFn: async () => {
//             if (!expandedRow) return {};
//             const res = await axiosSecure.get(`/requests-from-mentor/${expandedRow}`);
//             return res.data.reduce((acc, response) => {
//                 acc[response.original_request_id] = response;
//                 return acc;
//             }, {});
//         },
//         enabled: !!expandedRow
//     });

//     // Mutation for updating request status
//     const { mutateAsync: updateRequestStatus } = useMutation({
//         mutationFn: async ({ id, status }) => {
//             const res = await axiosSecure.patch(`/requests-to-mentor/${id}`, { status });
//             return res.data;
//         },
//         onSuccess: () => {
//             refetch();
//         },
//         onError: (error) => {
//             console.error('Update error:', error);
//             Swal.fire({
//                 title: 'Update Error',
//                 text: `Failed to update request status: ${error.message}`,
//                 icon: 'error',
//                 color: '#7f1d1d',
//                 iconColor: '#dc2626',
//                 confirmButtonText: 'Try again',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-red-500 to-red-600
//                         text-white font-medium py-2.5 px-6 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                 },
//                 backdrop: `
//                     rgba(226, 55, 68, 0.1)
//                     center top
//                     no-repeat
//                 `,
//                 buttonsStyling: false
//             });
//         }
//     });

//     // Mutation for creating response
//     const { mutateAsync: createResponse } = useMutation({
//         mutationFn: async (responseData) => {
//             const res = await axiosSecure.post('/requests-from-mentor', responseData);
//             return res.data;
//         },
//         onError: (error) => {
//             console.error('Create response error:', error);
//             Swal.fire({
//                 title: 'Submission Error',
//                 text: `Failed to submit response: ${error.message}`,
//                 icon: 'error',
//                 color: '#7f1d1d',
//                 iconColor: '#dc2626',
//                 confirmButtonText: 'Try again',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-red-500 to-red-600
//                         text-white font-medium py-2.5 px-6 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                 },
//                 backdrop: `
//                     rgba(226, 55, 68, 0.1)
//                     center top
//                     no-repeat
//                 `,
//                 buttonsStyling: false
//             });
//         }
//     });

//     // Mutation for updating request
//     const { mutateAsync: updateRequest } = useMutation({
//         mutationFn: async (requestData) => {
//             const res = await axiosSecure.put(`/requests-to-mentor/${requestData.id}`, requestData);
//             return res.data;
//         },
//         onError: (error) => {
//             console.error('Update request error:', error);
//             Swal.fire({
//                 title: 'Update Error',
//                 text: `Failed to update request: ${error.message}`,
//                 icon: 'error',
//                 color: '#7f1d1d',
//                 iconColor: '#dc2626',
//                 confirmButtonText: 'Try again',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-red-500 to-red-600
//                         text-white font-medium py-2.5 px-6 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                 },
//                 backdrop: `
//                     rgba(226, 55, 68, 0.1)
//                     center top
//                     no-repeat
//                 `,
//                 buttonsStyling: false
//             });
//         }
//     });

//     const handleRowClick = (request, e) => {
//         if (e.target.closest('button, a')) {
//             return;
//         }
//         setExpandedRow(expandedRow === request.id ? null : request.id);
//     };

//     const handleEditClick = (request, e) => {
//         e.stopPropagation();
//         if (request.status === 'approved') return;

//         setResponseRequest({ ...request });
//         setOriginalRequest({ ...request });
//         setResponseDetails("");
//         setIsEditModalOpen(true);
//     };

//     const hasChanges = () => {
//         if (!originalRequest || !responseRequest) return false;
//         return (
//             originalRequest.counselling_details !== responseRequest.counselling_details
//         );
//     };

//     const handleEditSubmit = async (e) => {
//         e.preventDefault();

//         if (!hasChanges() && !responseDetails.trim()) {
//             Swal.fire({
//                 title: 'No Changes Made',
//                 text: 'You have not made any changes to the request or added a response.',
//                 icon: 'info',
//                 iconColor: '#d97706',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     title: 'text-xl md:text-2xl font-bold text-amber-600',
//                     icon: 'scale-100',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                         bg-gradient-to-r from-amber-500 to-amber-700
//                         text-white font-medium py-2 px-5 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30'
//                 },
//                 backdrop: `
//                     rgba(251,191,36,0.1)
//                     center top
//                     no-repeat
//                 `,
//                 buttonsStyling: false
//             });
//             return;
//         }

//         const confirmResult = await Swal.fire({
//             title: 'Confirm Update',
//             text: 'Are you sure you want to update this counseling request?',
//             icon: 'question',
//             iconColor: '#0d9488',
//             showCancelButton: true,
//             confirmButtonColor: '#0d9488',
//             cancelButtonColor: '#d33',
//             confirmButtonText: 'Yes, update it!',
//             backdrop: `
//                 rgba(16,185,129,0.1)
//                 center top
//                 no-repeat
//             `,
//             customClass: {
//                 popup: 'rounded-2xl shadow-xl border border-white/30',
//                 title: 'text-xl md:text-2xl font-bold text-teal-600',
//                 icon: 'scale-100',
//                 htmlContainer: 'text-base',
//                 confirmButton: `
//                     bg-gradient-to-r from-teal-600 to-teal-500
//                     text-white font-medium py-2 px-4 rounded-lg
//                     shadow-md hover:shadow-lg transition-all duration-300
//                     focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-opacity-50
//                 `,
//                 cancelButton: `
//                     py-2 px-4 rounded-lg p-1 transition-colors
//                 `
//             },
//         });

//         if (!confirmResult.isConfirmed) {
//             return;
//         }

//         setSubmitting(true);
//         Swal.fire({
//             title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-600">Responding<span class="dot-animate inline-block w-[2ch] text-teal-600 text-left">.</span></span>',
//             html: 'Please wait while we submit your counselling request response.',
//             icon: 'info',
//             iconColor: '#0d9488',
//             allowOutsideClick: false,
//             showConfirmButton: false,
//             backdrop: `
//                     rgba(16,185,129,0.1)
//                     no-repeat
//                     center top
//                 `,
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-100',
//                 htmlContainer: 'text-base',
//             },
//             didOpen: () => {
//                 const dotSpan = document.querySelector('.dot-animate');
//                 if (!dotSpan) return;
//                 let dots = 1;
//                 const interval = setInterval(() => {
//                     dots = (dots % 3) + 1;
//                     dotSpan.textContent = '.'.repeat(dots);
//                 }, 400);

//                 // Store interval ID to clear later
//                 dotSpan._interval = interval;
//             },
//             willClose: () => {
//                 const dotSpan = document.querySelector('.dot-animate');
//                 if (dotSpan && dotSpan._interval) {
//                     clearInterval(dotSpan._interval);
//                 }
//             }
//         });

//         try {
//             // If response details are provided, create a response
//             if (responseDetails.trim()) {
//                 await updateRequestStatus({ id: responseRequest.id, status: 'approved' });

//                 const responseData = {
//                     original_request_id: responseRequest.id,
//                     student_id: responseRequest.student_id,
//                     student_name: responseRequest.student_name,
//                     student_email: responseRequest.student_email,
//                     student_phone: responseRequest.student_phone,
//                     student_department: responseRequest.student_department,
//                     student_semester: responseRequest.student_semester,
//                     mentor_name: responseRequest.mentor_name,
//                     mentor_id: responseRequest.mentor_id,
//                     mentor_email: responseRequest.mentor_email,
//                     mentor_phone: responseRequest.mentor_phone,
//                     mentor_designation: responseRequest.mentor_designation,
//                     mentor_department: responseRequest.mentor_department,
//                     counselling_reason: responseRequest.counselling_reason,
//                     counselling_title: `Re: ${responseRequest.counselling_title}`,
//                     counselling_details: responseDetails,
//                     requester_id: user?.user_id || user?.id,
//                     requester_name: `${user?.first_name} ${user?.last_name}`,
//                     requester_email: user?.email,
//                     requester_phone: user?.phone_number,
//                     requester_designation: user?.designation,
//                     requester_department: user?.department,
//                     requester_role: user?.role,
//                     status: 'approved'
//                 };

//                 await createResponse(responseData);
//             }

//             // If request details were changed, update the request
//             if (hasChanges()) {
//                 await updateRequest(responseRequest);
//             }

//             Swal.fire({
//                 icon: 'success',
//                 iconColor: '#0d9488',
//                 title: responseDetails.trim() ? 'Response Sent Successfully' : 'Request Updated Successfully',
//                 text: responseDetails.trim()
//                     ? 'Your response has been sent to the student'
//                     : 'The counseling request has been updated',
//                 showConfirmButton: false,
//                 timer: 2000,
//                 backdrop: `
//                     rgba(16,185,129,0.1)
//                     center top
//                     no-repeat
//                 `,
//                 customClass: {
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     title: 'text-2xl font-bold text-teal-600',
//                     htmlContainer: 'text-base'
//                 },
//             });

//             // Reset form and close modal
//             setIsEditModalOpen(false);
//             setResponseRequest(null);
//             setResponseDetails("");
//             setSubmitting(false);
//             await refetch();

//         } catch (error) {
//             setSubmitting(false);
//             Swal.fire({
//                 title: 'Submission Error',
//                 text: `An error occurred while processing your request: ${error.message}`,
//                 icon: 'error',
//                 iconColor: '#dc2626',
//                 confirmButtonText: 'Try again',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-red-500 to-red-600 text-sm md:text-base
//                         text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
//                         transition-all duration-300 focus:outline-none focus:ring-2
//                         focus:ring-red-600 focus:ring-opacity-50
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base',
//                 },
//                 backdrop: `
//                     rgba(226, 55, 68, 0.1)
//                     center top
//                     no-repeat
//                 `,
//                 buttonsStyling: false
//             });
//         }
//     };

//     // Message modal functions
//     const openMessageModal = (studentEmail, studentId) => {
//         setSelectedConversation({
//             email: studentEmail,
//             counselingId: studentId
//         });
//     };

//     const closeMessageModal = () => {
//         setSelectedConversation(null);
//     };

//     if (isError) {
//         return (
//             <div className="flex justify-center items-center min-h-screen">
//                 <p className="text-red-500">Failed to load counseling requests. Please try again later.</p>
//             </div>
//         );
//     }

//     return (
//         <div className='pt-16 pb-8 min-h-screen'>
//             <Helmet>
//                 <title>Counselling Request From Mentor | Smart Mentoring System</title>
//             </Helmet>

//             <h2 className="text-xl lg:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
//                 Counselling Request From Mentor
//             </h2>

//             <div className="px-3">
//                 <div className="w-full mx-auto overflow-x-auto max-h-[700px] relative" ref={tableRef}>
//                     <table className="w-full text-sm text-left border border-gray-200">
//                         <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white sticky top-0 z-10">
//                             <tr>
//                                 <th className="px-3 py-3 border-b">Student Id</th>
//                                 <th className="px-3 py-3 border-b">Student Name</th>
//                                 <th className="px-3 py-3 border-b">Email</th>
//                                 <th className="px-3 py-3 border-b">Department</th>
//                                 <th className="px-3 py-3 border-b">Semester</th>
//                                 <th className="px-3 py-3 border-b">Reason</th>
//                                 <th className="px-3 py-3 border-b">Request Date</th>
//                                 <th className="px-3 py-3 border-b">Status</th>
//                                 <th className="px-3 py-3 border-b text-center">Message</th>
//                                 <th className="px-3 py-3 text-center border-b">Action</th>
//                             </tr>
//                         </thead>
//                         <tbody>
//                             {isLoading ? (
//                                 <tr>
//                                     <td colSpan={10} className="py-8 text-center">
//                                         <div className="flex justify-center items-center">
//                                             <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
//                                         </div>
//                                     </td>
//                                 </tr>
//                             ) : requests.length === 0 ? (
//                                 <tr>
//                                     <td colSpan={10} className="py-8 text-center text-base">
//                                         <p>No counselling requests found.</p>
//                                     </td>
//                                 </tr>
//                             ) : (
//                                 requests.map((request) => (
//                                     <React.Fragment key={request.id}>
//                                         <tr
//                                             className={`cursor-pointer transition-colors duration-200 ${expandedRow === request.id
//                                                 ? 'bg-teal-50 border-l-4 border-teal-500'
//                                                 : 'bg-white hover:bg-teal-50'
//                                                 }`}
//                                             onClick={(e) => handleRowClick(request, e)}
//                                         >
//                                             <td className="px-3 py-3 border-b text-teal-700 font-medium">{request.student_id}</td>
//                                             <td className="px-3 py-3 border-b font-medium">{request.student_name}</td>
//                                             <td className="px-3 py-3 border-b">{request.student_email}</td>
//                                             <td className="px-3 py-3 border-b">{request.student_department}</td>
//                                             <td className="px-3 py-3 border-b font-medium">
//                                                 <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">
//                                                     {request.student_semester}
//                                                 </span>
//                                             </td>
//                                             <td className="px-3 py-3 border-b">{request.counselling_reason}</td>
//                                             <td className="px-3 py-3 border-b">
//                                                 {format(new Date(request.request_date || request.updated_at), 'MMMM d, yyyy')}
//                                             </td>
//                                             <td className="px-3 py-3 border-b font-semibold">
//                                                 {request.status === 'pending' && (
//                                                     <span className="px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">
//                                                         Pending
//                                                     </span>
//                                                 )}
//                                                 {request.status === 'approved' && (
//                                                     <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
//                                                         Accepted & Responded
//                                                     </span>
//                                                 )}
//                                             </td>
//                                             <td className="text-center">
//                                                 <button
//                                                     onClick={(e) => {
//                                                         e.stopPropagation();
//                                                         openMessageModal(request.student_email, request.student_id);
//                                                     }}
//                                                     className="px-2 py-1 bg-gradient-to-tr from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-tl text-white font-semibold message-button rounded-lg transition-colors duration-200"
//                                                     title="Send message"
//                                                 >
//                                                     Message
//                                                 </button>
//                                             </td>
//                                             <td className="px-3 py-1 text-center border-b">
//                                                 <button
//                                                     onClick={(e) => handleEditClick(request, e)}
//                                                     className={`px-3 py-2 text-white font-medium rounded-md transition-colors duration-200 ${request.status === 'approved'
//                                                         ? 'bg-gray-400 cursor-not-allowed'
//                                                         : 'bg-teal-800 hover:bg-teal-900 hover:shadow-md'
//                                                         }`}
//                                                     disabled={request.status === 'approved'}
//                                                     title={request.status === 'approved' ? "Already Responded" : "Send Response"}
//                                                 >
//                                                     <FiSend />
//                                                 </button>
//                                             </td>
//                                         </tr>

//                                         {expandedRow === request.id && (
//                                             <tr className="bg-teal-50">
//                                                 <td colSpan={10} className="px-3 py-3 border">
//                                                     <motion.div
//                                                         initial={{ opacity: 0, height: 0 }}
//                                                         animate={{ opacity: 1, height: 'auto' }}
//                                                         transition={{ duration: 0.2 }}
//                                                         className="overflow-hidden"
//                                                     >
//                                                         <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
//                                                                 <div className="space-y-1">
//                                                                     <h4 className="font-bold text-teal-800">Student's Information:</h4>
//                                                                     <p><span className="font-semibold">ID:</span> {request.student_id}</p>
//                                                                     <p><span className="font-semibold">Name:</span> {request.student_name}</p>
//                                                                     <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.student_email}`} className="text-blue-700 hover:underline">
//                                                                         {request.student_email}
//                                                                     </a></p>
//                                                                     <p><span className="font-semibold">Phone:</span> <a href={`tel:${request.student_phone}`} className="text-blue-700 hover:underline">
//                                                                         {request.student_phone}
//                                                                     </a></p>
//                                                                     <p><span className="font-semibold">Semester:</span> {request.student_semester}</p>
//                                                                     <p><span className="font-semibold">Department:</span> {request.student_department}</p>
//                                                                 </div>
//                                                                 <div className="space-y-1">
//                                                                     <h4 className="font-bold text-teal-800">Requester Information:</h4>
//                                                                     <p><span className="font-semibold">ID:</span> {request.requester_id}</p>
//                                                                     <p><span className="font-semibold">Name:</span> {request.requester_name}</p>
//                                                                     <p><span className="font-semibold">Designation:</span> {request.requester_designation}</p>
//                                                                     <p><span className="font-semibold">Email:</span> <a href={`mailto:${request.requester_email}`} className="text-blue-700 hover:underline">
//                                                                         {request.requester_email}
//                                                                     </a></p>
//                                                                     <p><span className="font-semibold">Phone:</span> <a href={`tel:${request.requester_phone}`} className="text-blue-700 hover:underline">
//                                                                         {request.requester_phone}
//                                                                     </a></p>
//                                                                     <p><span className="font-semibold">Department:</span> {request.requester_department}</p>
//                                                                 </div>
//                                                                 <div className="space-y-1">
//                                                                     <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
//                                                                     <p><span className="font-semibold">Reason:</span> {request.counselling_reason}</p>
//                                                                     <p><span className="font-semibold">Title:</span> {request.counselling_title}</p>
//                                                                     <p><span className="font-semibold">Details:</span> {request.counselling_details}</p>
//                                                                     <p><span className="font-semibold">Request Date:</span> {format(new Date(request.request_date), 'MMMM d, yyyy - h:mm a')}
//                                                                     </p>
//                                                                     {request.updated_at && (
//                                                                         <p><span className="font-semibold">Last Updated:</span> {format(new Date(request.updated_at), 'MMMM d, yyyy - h:mm a')}</p>
//                                                                     )}
//                                                                 </div>
//                                                             </div>

//                                                             {/* Display Counselling response if available */}
//                                                             {responsesData[request.id] && (
//                                                                 <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
//                                                                     <h4 className="font-bold text-teal-800 mb-3">Counselling Response:</h4>
//                                                                     <div className="flex items-start space-x-2">
//                                                                         <div className="flex-shrink-0">
//                                                                             <FiMessageSquare className="h-5 w-5 text-teal-600" />
//                                                                         </div>
//                                                                         <div className="flex-1 min-w-0">
//                                                                             <p className="whitespace-pre-wrap">
//                                                                                 {responsesData[request.id].counselling_details}
//                                                                             </p>
//                                                                             <p className="text-xs mt-2">
//                                                                                 Responded on: {format(new Date(responsesData[request.id].created_at), 'MMMM d, yyyy - h:mm a')}
//                                                                             </p>
//                                                                         </div>
//                                                                     </div>
//                                                                 </div>
//                                                             )}
//                                                         </div>
//                                                     </motion.div>
//                                                 </td>
//                                             </tr>
//                                         )}
//                                     </React.Fragment>
//                                 ))
//                             )}
//                         </tbody>
//                     </table>
//                 </div>
//             </div>

//             {/* Combined Edit and Response Modal */}
//             <AnimatePresence>
//                 {isEditModalOpen && (
//                     <motion.div
//                         initial={{ opacity: 0 }}
//                         animate={{ opacity: 1 }}
//                         exit={{ opacity: 0 }}
//                         transition={{ duration: 0.2 }}
//                         className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-3"
//                     >
//                         <motion.div
//                             initial={{ opacity: 0, scale: 0.95 }}
//                             animate={{ opacity: 1, scale: 1 }}
//                             exit={{ opacity: 0, scale: 0.95 }}
//                             transition={{ type: "spring", damping: 25, stiffness: 400 }}
//                             className="bg-white/90 backdrop-blur-lg border border-teal-100 shadow-2xl rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
//                         >
//                             <div className="p-4 md:p-6 overflow-hidden">
//                                 <div className="flex justify-between items-center mb-3">
//                                     <h3 className="text-lg md:text-xl text-teal-800 font-semibold">
//                                         {responseRequest?.status === 'pending' ? 'Respond to Counseling Request' : 'Edit Counseling Request'}
//                                     </h3>
//                                     <button
//                                         onClick={() => {
//                                             setIsEditModalOpen(false);
//                                             toast.success("Respond Counseling Request Modal Closed", {
//                                                 icon: <FaWindowClose className="text-blue-600 text-lg" />
//                                             });
//                                         }}
//                                         className="p-0.5 md:p-1 hover:bg-gray-300 rounded-full transition"
//                                     >
//                                         <FiX className="h-5 w-5" />
//                                     </button>
//                                 </div>

//                                 {responseRequest && (
//                                     <form onSubmit={handleEditSubmit}>
//                                         {responseRequest.status === 'pending' && (
//                                             <div>
//                                                 <label className="block font-medium mb-2">
//                                                     Your Response <span className="text-red-500">*</span>
//                                                 </label>
//                                                 <div className="relative">
//                                                     <div className="absolute top-2 left-3">
//                                                         <FiMessageSquare className="h-9 w-9 text-teal-600 mr-5 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm" />
//                                                     </div>
//                                                     <textarea
//                                                         rows={5}
//                                                         value={responseDetails}
//                                                         onChange={(e) => setResponseDetails(e.target.value)}
//                                                         className="w-full pl-14 pr-3 py-2 border border-teal-600 rounded-lg focus:ring-1 focus:ring-teal-500 focus:outline-none focus:shadow-md bg-white resize-none"
//                                                         placeholder="Enter your response to the student"
//                                                         required
//                                                     />
//                                                 </div>
//                                             </div>
//                                         )}

//                                         <div className="flex justify-between items-center space-x-4 mt-5">
//                                             <motion.button
//                                                 type="button"
//                                                 onClick={() => {
//                                                     setIsEditModalOpen(false);
//                                                     toast.success("Respond Counseling Request Canceled", {
//                                                         icon: <FaBan className="text-red-600 text-lg" />
//                                                     });
//                                                 }}
//                                                 whileHover={{ scale: 1.03 }}
//                                                 whileTap={{ scale: 0.97 }}
//                                                 className="px-4 py-2 border border-gray-500 rounded-lg text-sm md:text-base font-medium hover:bg-gray-50 transition"
//                                             >
//                                                 Cancel
//                                             </motion.button>

//                                             <motion.button
//                                                 type="submit"
//                                                 whileHover={{ scale: 1.03 }}
//                                                 whileTap={{ scale: 0.97 }}
//                                                 disabled={submitting}
//                                                 className={`px-4 py-2 text-white text-sm md:text-base font-medium rounded-lg transition ${submitting
//                                                     ? 'bg-teal-800 cursor-not-allowed'
//                                                     : 'bg-teal-800 hover:bg-teal-700'
//                                                     }`}
//                                             >
//                                                 {submitting ? (
//                                                     <>
//                                                         <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                             <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                                                             <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
//                                                         </svg>
//                                                         Processing...
//                                                     </>
//                                                 ) : (
//                                                     <>
//                                                         <FiSend className="hidden md:inline mr-2" />
//                                                         Accept & Send Response
//                                                     </>
//                                                 )}
//                                             </motion.button>
//                                         </div>
//                                     </form>
//                                 )}
//                             </div>
//                         </motion.div>
//                     </motion.div>
//                 )}
//             </AnimatePresence>

//             {/* Message Modal */}
//             <AnimatePresence>
//                 {selectedConversation && (
//                     <>
//                         <motion.div
//                             initial={{ opacity: 0 }}
//                             animate={{ opacity: 1 }}
//                             exit={{ opacity: 0 }}
//                             transition={{ duration: 0.2 }}
//                             className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50"
//                             onClick={closeMessageModal}
//                         />

//                         <motion.div
//                             initial={{ opacity: 0, y: 20, scale: 0.95 }}
//                             animate={{ opacity: 1, y: 0, scale: 1 }}
//                             exit={{ opacity: 0, y: 20, scale: 0.95 }}
//                             transition={{
//                                 type: "spring",
//                                 damping: 20,
//                                 stiffness: 300,
//                                 duration: 0.3
//                             }}
//                             className="fixed inset-0 flex items-center justify-center z-50 px-2"
//                         >
//                             <div className="bg-white rounded-xl w-full max-w-2xl h-[90vh]">
//                                 {selectedConversation && (
//                                     <MessageComponent
//                                         receiverEmail={selectedConversation.email}
//                                         counselingId={selectedConversation.counselingId}
//                                         onClose={closeMessageModal}
//                                         updateUnreadCount={(key, count) => {
//                                             setUnreadCounts(prev => ({ ...prev, [key]: count }));
//                                         }}
//                                     />
//                                 )}
//                             </div>
//                         </motion.div>
//                     </>
//                 )}
//             </AnimatePresence>
//         </div>
//     );
// };

// export default CounsellingRequestFromMentor;