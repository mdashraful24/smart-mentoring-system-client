import { useContext, useState } from "react";
import { AuthContext } from "../../Providers/AuthProviders";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

const CounsellingReports = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const [selectedFeedback, setSelectedFeedback] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const { data: histories = [], isLoading, isError } = useQuery({
        queryKey: ['counselingHistory', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/student-counseling-history/${user.email}`);
            return res.data;
        },
        enabled: !!user?.email
    });
    const handleFeedback = (feedback) => {
        setSelectedFeedback(feedback);
        setIsModalOpen(true);
    };
    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedFeedback(null);
    }


    // Loading spinner
    if (!user || isLoading) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                <p className="mt-3 text-gray-600">Loading profile...</p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p className="text-red-500">Failed to load counseling history. Please try again later.</p>
            </div>
        );
    }

    return (
        <div className="pt-16 pb-8 min-h-screen">
            <Helmet>
                <title>Counseling Report | Smart Mentoring System</title>
            </Helmet>

            {/* Title */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-10 text-center bg-teal-50 p-3 shadow-md">
                Counseling History
            </h2>

            {/* Table */}
            <div className="w-full mx-auto overflow-x-auto px-5">
                <table className="w-full text-sm text-left text-gray-700 border border-gray-200">
                    <thead className="bg-teal-600 text-white">
                        <tr>
                            <th className="px-4 py-3 border">Student Id</th>
                            <th className="px-4 py-3 border">Student Name</th>
                            <th className="px-4 py-3 border">Email</th>
                            <th className="px-4 py-3 border">Phone</th>
                            <th className="px-4 py-3 border">Department</th>
                            <th className="px-4 py-3 border">Semester</th>
                            <th className="px-4 py-3 border">Reason</th>
                            <th className="px-4 py-3 border">Title</th>
                            <th className="px-4 py-3 border">Details</th>
                            <th className="px-4 py-3 border">Date</th>
                            <th className="px-4 py-3 border">Time</th>
                            <th className="px-4 py-3 border">Feedback</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            <tr>
                                <td colSpan="13" className="text-center py-8">
                                    <div className="flex justify-center items-center">
                                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
                                        <span className="ml-3 text-gray-600">Loading...</span>
                                    </div>
                                </td>
                            </tr>
                        ) : histories.length > 0 ? (
                            histories.map((history) => (
                                <tr key={history.id} className="bg-white hover:bg-teal-50 hover:font-semibold">
                                    <td className="px-4 py-3 border">{history.student_user_id}</td>
                                    <td className="px-4 py-3 border">{history.student_name}</td>
                                    <td className="px-4 py-3 border">{history.student_email}</td>
                                    <td className="px-4 py-3 border">{history.student_phone}</td>
                                    <td className="px-4 py-3 border">{history.student_department}</td>
                                    <td className="px-4 py-3 border">{history.semester}</td>
                                    <td className="px-4 py-3 border">{history.reason}</td>
                                    <td className="px-4 py-3 border">{history.counselling_title}</td>
                                    <td className="px-4 py-3 border">{history.counselling_details}</td>
                                    <td className="px-4 py-3 border">
                                        {new Date(history.request_date).toLocaleDateString()}
                                    </td>
                                    <td className="px-4 py-3 border">
                                        {new Date(history.request_date).toLocaleTimeString()}
                                    </td>
                                    <td className="px-4 py-3 border"> <button onClick={() => handleFeedback(history.feedback)}>Click Here</button></td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="13" className="text-center py-8 text-gray-500">
                                    No counseling history found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            {/* Feedback Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 max-w-md w-full">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-semibold text-teal-800">Counseling Feedback</h3>
                            <button
                                onClick={closeModal}
                                className="text-gray-500 hover:text-gray-700"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="mb-4">
                            {selectedFeedback ? (
                                <p className="text-gray-700 mb-4">{selectedFeedback}</p>
                            ) : (
                                <p className="text-gray-500 mb-4">No feedback provided for this session.</p>
                            )}
                            <div className="mt-4">
                                <label htmlFor="feedbackInput" className="block text-sm font-medium text-gray-700 mb-1">
                                    Add Your Feedback
                                </label>
                                <textarea
                                    id="feedbackInput"
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500"
                                    placeholder="Enter your feedback here..."
                                ></textarea>
                            </div>
                        </div>
                        <div className="flex justify-end space-x-2">
                            <button
                                onClick={closeModal}
                                className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400 transition"
                            >
                                Cancel
                            </button>
                            <button
                                className="px-4 py-2 bg-teal-600 text-white rounded hover:bg-teal-700 transition"
                            >
                                Submit Feedback
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default CounsellingReports;