import { useContext } from "react";
import { AuthContext } from "../../Providers/AuthProviders";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";

const CounsellingReports = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();

    const { data: histories = [], isLoading, isError } = useQuery({
        queryKey: ['counselingHistory', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/student-counseling-history/${user.email}`);
            return res.data;
        },
        enabled: !!user?.email
    });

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
        </div>
    );
}

export default CounsellingReports;