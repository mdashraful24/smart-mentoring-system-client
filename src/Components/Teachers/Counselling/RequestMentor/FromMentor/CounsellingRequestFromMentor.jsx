import React, { useContext, useState, useRef } from "react";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import { AuthContext } from "../../../../../Providers/AuthProviders";
import { Helmet } from "react-helmet-async";
import { useQuery, useMutation } from "@tanstack/react-query";
import { FaEdit } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-hot-toast";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";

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
    const [editingRequest, setEditingRequest] = useState(null);
    const navigate = useNavigate();
    const tableRef = useRef(null);

    // Fetch counselling requests
    const { data: requests = [], isLoading, isError, refetch } = useQuery({
        queryKey: ['counselling-requests', user?.email, sortOption],
        queryFn: async () => {
            const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}?sort=${sortOption}`);
            return res.data;
        },
        enabled: !!user?.email
    });

    // Mutation for updating request status
    const { mutate: updateRequestStatus } = useMutation({
        mutationFn: async ({ id, status }) => {
            const res = await axiosSecure.patch(`/requests-to-mentor/${id}`, { status });
            return res.data;
        },
        onSuccess: () => {
            toast.success('Request status updated successfully');
            refetch();
        },
        onError: (error) => {
            toast.error('Failed to update request status');
            console.error('Update error:', error);
        }
    });

    const handleRowClick = (request, e) => {
        // Prevent action when clicking on buttons
        if (e.target.closest('button, a')) {
            return;
        }

        // Toggle row expansion
        setExpandedRow(expandedRow === request.id ? null : request.id);

        // Automatically accept if request is pending
        if (request.status === 'pending') {
            updateRequestStatus({ id: request.id, status: 'approved' });
        }
    };

    const handleEditClick = (request, e) => {
        e.stopPropagation();
        setEditingRequest({ ...request });
        setIsEditModalOpen(true);
    };

    const confirmStatusUpdate = (status) => {
        Swal.fire({
            title: `Are you sure you want to ${status} this request?`,
            text: "This action cannot be undone!",
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#0d9488',
            cancelButtonColor: '#d33',
            confirmButtonText: `Yes, ${status} it!`,
            customClass: {
                popup: 'rounded-2xl shadow-xl border border-white/30',
                title: 'text-2xl font-bold text-teal-800',
                htmlContainer: 'text-base text-gray-700',
                confirmButton: `
                    bg-gradient-to-r from-teal-600 to-teal-500
                    text-white font-medium py-2.5 px-6 rounded-lg
                    shadow-md hover:shadow-lg transition-all duration-300
                    focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-opacity-50
                `,
                cancelButton: `
                    py-2.5 px-6 rounded-lg p-1 transition-colors
                `
            },
        }).then((result) => {
            if (result.isConfirmed) {
                updateRequestStatus({ id: editingRequest.id, status });
                setIsEditModalOpen(false);
            }
        });
    };

    if (isError) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p className="text-red-500">Failed to load counseling requests. Please try again later.</p>
            </div>
        );
    }

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Counselling Request From Mentor | Smart Mentoring System</title>
            </Helmet>

            {/* Top Title and Form Button */}
            <div className="bg-teal-50 shadow-md px-5 py-2 mb-5 gap-4">
                <div className="flex justify-between items-center ">
                    <h2 className="text-lg md:text-2xl font-bold text-teal-800">
                        Counselling Request From Mentor
                    </h2>
                    <button
                        onClick={() => navigate('/courseCounselling/requestFromMentor/requestForm')}
                        className="px-2 py-1 bg-gradient-to-r from-teal-700 to-teal-600 text-sm md:text-lg text-white font-bold rounded-md hover:shadow-lg transition-all duration-300 flex items-center shadow-md"
                    >
                        From Mentor
                    </button>
                </div>
            </div>

            <div className="px-4">
                {isLoading ? (
                    <div className="flex flex-col justify-center items-center py-40">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                    </div>
                ) : requests.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 bg-white rounded-lg shadow-sm">
                        <p className="text-lg mb-2">No counselling requests found.</p>
                        <p className="text-sm">When students send you requests, they'll appear here.</p>
                    </div>
                ) : (
                    <div className="w-full mx-auto overflow-x-auto" ref={tableRef}>
                        <table className="w-full text-sm text-left text-gray-700 border border-gray-200">
                            <thead className="bg-teal-600 text-white">
                                <tr>
                                    <th className="px-3 py-3 border">Student Id</th>
                                    <th className="px-3 py-3 border">Student Name</th>
                                    <th className="px-3 py-3 border">Email</th>
                                    <th className="px-3 py-3 border">Department</th>
                                    <th className="px-3 py-3 border">Reason</th>
                                    <th className="px-3 py-3 border">Title</th>
                                    <th className="px-3 py-3 border">Date</th>
                                    <th className="px-3 py-3 text-center border">Status</th>
                                    <th className="px-3 py-3 text-center border">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {requests.map((request) => (
                                    <React.Fragment key={request.id}>
                                        <tr
                                            className={`cursor-pointer transition-colors duration-200 ${expandedRow === request.id
                                                ? 'bg-teal-50 border-l-4 border-teal-500'
                                                : 'bg-white hover:bg-teal-50'
                                                }`}
                                            onClick={(e) => handleRowClick(request, e)}
                                        >
                                            <td className="px-3 py-3 border">{request.student_id}</td>
                                            <td className="px-3 py-3 border">{request.student_name}</td>
                                            <td className="px-3 py-3 border">{request.student_email}</td>
                                            <td className="px-3 py-3 border">{request.student_department}</td>
                                            <td className="px-3 py-3 border">{request.counselling_reason}</td>
                                            <td className="px-3 py-3 border">{request.counselling_title}</td>
                                            <td className="px-3 py-3 border">
                                                {formatBangladeshDate(request.request_date || request.updated_at)}, {formatBangladeshTime(request.request_date || request.updated_at)}
                                            </td>
                                            <td className="px-3 py-3 text-center border">
                                                {request.status === 'pending' && (
                                                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                                        Pending
                                                    </span>
                                                )}
                                                {request.status === 'approved' && (
                                                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                        Accepted
                                                    </span>
                                                )}
                                                {request.status === 'rejected' && (
                                                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                                        Rejected
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3 py-1 text-center border">
                                                <button
                                                    onClick={(e) => handleEditClick(request, e)}
                                                    className="px-3 py-2 bg-teal-600 hover:bg-teal-500 text-white font-medium rounded-md transition-colors duration-200"
                                                >
                                                    <FaEdit />
                                                </button>
                                            </td>
                                        </tr>

                                        {expandedRow === request.id && (
                                            <tr className="bg-teal-50">
                                                <td
                                                    colSpan={9}
                                                    className="px-3 py-3 border"
                                                >
                                                    <motion.div
                                                        initial={{ opacity: 0, height: 0 }}
                                                        animate={{ opacity: 1, height: 'auto' }}
                                                        transition={{ duration: 0.2 }}
                                                        className="overflow-hidden"
                                                    >
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Student Information:</h4>
                                                                        <p><span className="font-semibold">ID:</span> {request.student_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {request.student_name}</p>
                                                                        <p><span className="font-semibold">Email:</span> {request.student_email}</p>
                                                                        <p><span className="font-semibold">Phone:</span> {request.student_phone}</p>
                                                                        <p><span className="font-semibold">Department:</span> {request.student_department}</p>
                                                                        <p><span className="font-semibold">Semester:</span> {request.student_semester}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Requester Information:</h4>
                                                                        <p><span className="font-semibold">ID:</span> {request.requester_id}</p>
                                                                        <p><span className="font-semibold">Name:</span> {request.requester_name}</p>
                                                                        <p><span className="font-semibold">Email:</span> {request.requester_email}</p>
                                                                        <p><span className="font-semibold">Phone:</span> {request.requester_phone}</p>
                                                                        <p className="capitalize"><span className="font-semibold">Role:</span> {request.requester_role}</p>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
                                                                        <p><span className="font-semibold">Reason:</span> {request.counselling_reason}</p>
                                                                        <p><span className="font-semibold">Title:</span> {request.counselling_title}</p>
                                                                        <p><span className="font-semibold">Details:</span> {request.counselling_details}</p>
                                                                        <p><span className="font-semibold">Request Date & Time:</span> {formatBangladeshDate(request.request_date)} at {formatBangladeshTime(request.request_date)}</p>
                                                                        {request.updated_at && (
                                                                            <p><span className="font-semibold">Last Updated:</span> {formatBangladeshDate(request.updated_at)} at {formatBangladeshTime(request.updated_at)}</p>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </motion.div>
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

            {/* Update Status Modal */}
            <AnimatePresence>
                {isEditModalOpen && editingRequest && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ type: "spring", damping: 25, stiffness: 400 }}
                            className="bg-white/90 backdrop-blur-lg border border-teal-100 shadow-2xl rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
                        >
                            <div className="px-5 md:px-8 py-6">
                                <div className="flex justify-between items-center border-b pb-4 mb-3">
                                    <h3 className="text-xl md:text-2xl font-semibold">Request Status</h3>
                                    <button
                                        onClick={() => setIsEditModalOpen(false)}
                                        className="p-0.5 hover:bg-gray-300 rounded-full transition"
                                    >
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>

                                <div className="space-y-2">
                                    <div>
                                        <p className="font-medium">Student: <span className="font-normal">{editingRequest.student_name} ({editingRequest.student_id})</span></p>
                                    </div>

                                    <div>
                                        <p className="font-medium">Request Title: <span className="font-normal">{editingRequest.counselling_title}</span></p>
                                    </div>

                                    <div>
                                        <p className="font-medium">Current Status:
                                            <span className="pl-1.5">
                                                {editingRequest.status === 'pending' && (
                                                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                                        Pending
                                                    </span>
                                                )}
                                                {editingRequest.status === 'approved' && (
                                                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                        Accepted
                                                    </span>
                                                )}
                                                {editingRequest.status === 'rejected' && (
                                                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                                        Rejected
                                                    </span>
                                                )}
                                            </span>
                                        </p>
                                    </div>

                                    {editingRequest.status === 'pending' && (
                                        <div className="pt-4">
                                            <h4 className="font-medium mb-3">Update Status:</h4>
                                            <div className="flex flex-col sm:flex-row gap-3">
                                                <button
                                                    onClick={() => confirmStatusUpdate('approved')}
                                                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg transition-colors"
                                                >
                                                    Approve
                                                </button>
                                                <button
                                                    onClick={() => confirmStatusUpdate('rejected')}
                                                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg transition-colors"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CounsellingRequestFromMentor;




{/* <div className="px-4">
    <div className="w-full mx-auto overflow-x-auto" ref={tableRef}>
        <table className="w-full text-sm text-left text-gray-700 border border-gray-200">
            <thead className="bg-teal-600 text-white">
                <tr>
                    <th className="px-3 py-3 border">Student Id</th>
                    <th className="px-3 py-3 border">Student Name</th>
                    <th className="px-3 py-3 border">Email</th>
                    <th className="px-3 py-3 border">Department</th>
                    <th className="px-3 py-3 border">Reason</th>
                    <th className="px-3 py-3 border">Title</th>
                    <th className="px-3 py-3 border">Date</th>
                    <th className="px-3 py-3 text-center border">Status</th>
                    <th className="px-3 py-3 text-center border">Action</th>
                </tr>
            </thead>
            <tbody>
                {isLoading ? (
                    <tr>
                        <td colSpan={9} className="py-8 text-center">
                            <div className="flex justify-center items-center">
                                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
                            </div>
                        </td>
                    </tr>
                ) : requests.length === 0 ? (
                    <tr>
                        <td colSpan={9} className="py-8 text-center text-gray-500">
                            <p className="text-lg mb-2">No counselling requests found.</p>
                            <p className="text-sm">When students send you requests, they'll appear here.</p>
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
                                <td className="px-3 py-3 border">{request.student_id}</td>
                                <td className="px-3 py-3 border">{request.student_name}</td>
                                <td className="px-3 py-3 border">{request.student_email}</td>
                                <td className="px-3 py-3 border">{request.student_department}</td>
                                <td className="px-3 py-3 border">{request.counselling_reason}</td>
                                <td className="px-3 py-3 border">{request.counselling_title}</td>
                                <td className="px-3 py-3 border">
                                    {formatBangladeshDate(request.request_date || request.updated_at)}, {formatBangladeshTime(request.request_date || request.updated_at)}
                                </td>
                                <td className="px-3 py-3 text-center border">
                                    {request.status === 'pending' && (
                                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                            Pending
                                        </span>
                                    )}
                                    {request.status === 'approved' && (
                                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                            Accepted
                                        </span>
                                    )}
                                    {request.status === 'rejected' && (
                                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                            Rejected
                                        </span>
                                    )}
                                </td>
                                <td className="px-3 py-1 text-center border">
                                    <button
                                        onClick={(e) => handleEditClick(request, e)}
                                        className="px-3 py-2 bg-teal-600 hover:bg-teal-500 text-white font-medium rounded-md transition-colors duration-200"
                                    >
                                        <FaEdit />
                                    </button>
                                </td>
                            </tr>

                            {expandedRow === request.id && (
                                <tr className="bg-teal-50">
                                    <td
                                        colSpan={9}
                                        className="px-3 py-3 border"
                                    >
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            transition={{ duration: 0.2 }}
                                            className="overflow-hidden"
                                        >
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                transition={{ duration: 0.2 }}
                                                className="overflow-hidden"
                                            >
                                                <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                        <div className="space-y-1">
                                                            <h4 className="font-bold text-teal-800">Student Information:</h4>
                                                            <p><span className="font-semibold">ID:</span> {request.student_id}</p>
                                                            <p><span className="font-semibold">Name:</span> {request.student_name}</p>
                                                            <p><span className="font-semibold">Email:</span> {request.student_email}</p>
                                                            <p><span className="font-semibold">Phone:</span> {request.student_phone}</p>
                                                            <p><span className="font-semibold">Department:</span> {request.student_department}</p>
                                                            <p><span className="font-semibold">Semester:</span> {request.student_semester}</p>
                                                        </div>
                                                        <div className="space-y-1">
                                                            <h4 className="font-bold text-teal-800">Requester Information:</h4>
                                                            <p><span className="font-semibold">ID:</span> {request.requester_id}</p>
                                                            <p><span className="font-semibold">Name:</span> {request.requester_name}</p>
                                                            <p><span className="font-semibold">Email:</span> {request.requester_email}</p>
                                                            <p><span className="font-semibold">Phone:</span> {request.requester_phone}</p>
                                                            <p className="capitalize"><span className="font-semibold">Role:</span> {request.requester_role}</p>
                                                        </div>
                                                        <div className="space-y-1">
                                                            <h4 className="font-bold text-teal-800">Counselling Request Information:</h4>
                                                            <p><span className="font-semibold">Reason:</span> {request.counselling_reason}</p>
                                                            <p><span className="font-semibold">Title:</span> {request.counselling_title}</p>
                                                            <p><span className="font-semibold">Details:</span> {request.counselling_details}</p>
                                                            <p><span className="font-semibold">Request Date & Time:</span> {formatBangladeshDate(request.request_date)} at {formatBangladeshTime(request.request_date)}</p>
                                                            {request.updated_at && (
                                                                <p><span className="font-semibold">Last Updated:</span> {formatBangladeshDate(request.updated_at)} at {formatBangladeshTime(request.updated_at)}</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </motion.div>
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
</div> */}