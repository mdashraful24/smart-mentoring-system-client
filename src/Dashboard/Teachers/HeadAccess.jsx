import { Helmet } from "react-helmet-async";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FaSearch, FaChalkboardTeacher, FaUserGraduate, FaUsers, FaUserCheck } from "react-icons/fa";
import { MdDateRange } from "react-icons/md";
import { GiGraduateCap } from "react-icons/gi";
import { IoArrowRedoCircle } from "react-icons/io5";

const HeadAccess = () => {
    const axiosSecure = useAxiosSecure();
    const [teacherSearch, setTeacherSearch] = useState("");
    const [studentSearch, setStudentSearch] = useState("");

    // Fetch all users data with useQuery
    const { data: users = [], isLoading, isError } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axiosSecure.get("/users");
            return res.data;
        }
    });

    // Sort and filter teachers from users data
    const sortedTeachers = useMemo(() => {
        const teacherList = users.filter(user => user.role === "teacher");
        return teacherList.sort((a, b) => a.user_id.localeCompare(b.user_id));
    }, [users]);

    // Sort and filter students from users data
    const sortedStudents = useMemo(() => {
        const studentList = users.filter(user => user.role === "student");
        return studentList.sort((a, b) => a.user_id.localeCompare(b.user_id));
    }, [users]);

    // Filter teachers based on search
    const filteredTeachers = sortedTeachers.filter(teacher =>
        teacher.user_id?.toLowerCase().includes(teacherSearch.toLowerCase()) ||
        `${teacher.first_name} ${teacher.last_name}`.toLowerCase().includes(teacherSearch.toLowerCase())
    );

    // Filter students based on search
    const filteredStudents = sortedStudents.filter(student =>
        student.user_id?.toLowerCase().includes(studentSearch.toLowerCase()) ||
        `${student.first_name} ${student.last_name}`.toLowerCase().includes(studentSearch.toLowerCase()) ||
        student.semester?.toLowerCase().includes(studentSearch.toLowerCase())
    );

    // Stats calculation
    const totalAssigned = sortedStudents.length;
    const totalMentoring = sortedStudents.filter(s => s.mentor_name).length;
    const totalCompleted = sortedStudents.filter(s => s.student_level === "Graduate").length;

    if (isError) {
        return (
            <div className="min-h-screen bg-gray-50 p-4 md:p-6 flex items-center justify-center">
                <div className="bg-white p-6 rounded-lg shadow-md text-center">
                    <h2 className="text-xl font-semibold text-red-600 mb-2">Error Loading Data</h2>
                    <p className="text-gray-600">Failed to fetch user data. Please try again later.</p>
                </div>
            </div>
        );
    }

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Head Access | Smart Mentoring System</title>
            </Helmet>

            {/* Title */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-3 shadow-md">
                {/* <FaChalkboardTeacher className="inline mr-2" /> */}
                Head Access Dashboard
            </h2>

            {isLoading ? (
                <div className="flex flex-col justify-center items-center min-h-screen">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                    <p className="mt-3">Loading...</p>
                </div>
            ) : (
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Teachers Section */}
                    <div className="flex-1 bg-white p-4 rounded-lg shadow-sm">
                        <div className="flex justify-center items-center gap-2 mb-4">
                            <button className="btn btn-md bg-teal-800 text-white hover:bg-teal-700 flex items-center transition-colors">
                                Head Target and KPI <IoArrowRedoCircle className="text-xl" />
                            </button>
                        </div>

                        <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-3">
                                <div className="flex items-center gap-2 font-bold">
                                <h3 className="text-lg flex items-center gap-2">
                                    <FaChalkboardTeacher /> Teacher List
                                </h3>
                            </div>
                            <div className="relative w-full md:w-auto">
                                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search by ID or name..."
                                    className="pl-10 pr-4 py-2 border border-gray-400 rounded-md w-full md:w-64 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    value={teacherSearch}
                                    onChange={(e) => setTeacherSearch(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="table table-zebra min-w-full divide-y divide-gray-200">
                                <thead className="bg-teal-600 text-white">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">SL</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Teacher ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Name</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Role</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {filteredTeachers.length > 0 ? (
                                        filteredTeachers.map((teacher, index) => (
                                            <tr key={teacher.id} className="hover:bg-teal-50">
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">{index + 1}</td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm font-medium text-teal-700">{teacher.user_id}</td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">
                                                    {teacher.first_name} {teacher.last_name}
                                                </td>
                                                <td className="px-6 py-3 whitespace-nowrap">
                                                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800 capitalize">
                                                        {teacher.role}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4" className="px-6 py-4 text-center text-sm">
                                                No teachers found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Students Section */}
                    <div className="flex-1 bg-white p-4 rounded-lg shadow-sm">
                            <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                            <FaUserGraduate /> Student List for Teacher
                        </h3>

                        {/* Stats Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-7">
                            <div className="flex items-center gap-2 bg-blue-50 p-2 rounded-lg border border-blue-100">
                                <div className="flex items-center gap-1.5">
                                    <FaUsers className="text-blue-600" />
                                    <h4 className="font-medium text-blue-800">Total Assigned:</h4>
                                </div>
                                <p className="font-bold text-blue-900">{totalAssigned}</p>
                            </div>
                            <div className="flex items-center gap-2 bg-green-50 p-2 rounded-lg border border-green-100">
                                <div className="flex items-center gap-1.5">
                                    <FaUserCheck className="text-green-600" />
                                    <h4 className="font-medium text-green-800">Total Mentoring:</h4>
                                </div>
                                <p className="font-bold text-green-900">{totalMentoring}</p>
                            </div>
                            <div className="flex items-center gap-2 bg-purple-50 p-2 rounded-lg border border-purple-100">
                                <div className="flex items-center gap-1.5">
                                    <GiGraduateCap className="text-purple-600" />
                                    <h4 className="font-medium text-purple-800">Completed:</h4>
                                </div>
                                <p className="font-bold text-purple-900">{totalCompleted}</p>
                            </div>
                        </div>

                        <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-3">
                            <div className="flex items-center gap-2">
                                    <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                                    <FaChalkboardTeacher /> Mentoring Student List
                                </h3>
                            </div>
                            <div className="relative w-full md:w-auto">
                                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search by ID, name or semester..."
                                    className="pl-10 pr-4 py-2 border border-gray-400 rounded-md w-full md:w-80 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    value={studentSearch}
                                    onChange={(e) => setStudentSearch(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="table table-zebra min-w-full divide-y divide-gray-200">
                                <thead className="bg-teal-600 text-white">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">SL</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Student ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Name</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">CGPA</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <MdDateRange /> Last Meeting
                                            </div>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {filteredStudents.length > 0 ? (
                                        filteredStudents.map((student, index) => (
                                            <tr key={student.id} className="hover:bg-teal-50">
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">{index + 1}</td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm font-medium text-teal-700">{student.user_id}</td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">
                                                    {student.first_name} {student.last_name}
                                                </td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">
                                                    {student.cgpa || "N/A"}
                                                </td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">
                                                    {student.last_meeting_date || "Not recorded"}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="5" className="px-6 py-4 text-center text-sm">
                                                No students found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HeadAccess;
