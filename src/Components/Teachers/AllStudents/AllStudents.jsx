import { Helmet } from "react-helmet-async";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FaSearch, FaUserGraduate, FaUsers, FaUniversity, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { CircleCheckBig, X } from "lucide-react";
import SearchBar from "../../../Shared/SearchBar/SearchBar";

const AllStudents = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [studentsPerPage] = useState(10);

    // Get the logged-in user's department
    const userDepartment = user?.department || null;

    // Fetch all users data
    const { data: users = [], isLoading, isError } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axiosSecure.get("/users");
            return res.data;
        }
    });

    // Filter students by user's department
    const departmentStudents = useMemo(() => {
        return users.filter(user =>
            user.role === "student" &&
            user.department === userDepartment
        );
    }, [users, userDepartment]);

    // Filter and process students data
    const filteredStudents = useMemo(() => {
        let filtered = departmentStudents;

        // Filter by search term
        if (searchTerm) {
            const search = searchTerm.toLowerCase();
            filtered = filtered.filter(student =>
                student.user_id?.toLowerCase().includes(search) ||
                `${student.first_name} ${student.last_name}`.toLowerCase().includes(search) ||
                student.email?.toLowerCase().includes(search) ||
                student.mentor_id?.toString().includes(search)
            );
        }

        return filtered.sort((a, b) => a.user_id.localeCompare(b.user_id));
    }, [departmentStudents, searchTerm]);

    // Pagination logic
    const indexOfLastStudent = currentPage * studentsPerPage;
    const indexOfFirstStudent = indexOfLastStudent - studentsPerPage;
    const currentStudents = filteredStudents.slice(indexOfFirstStudent, indexOfLastStudent);
    const totalPages = Math.ceil(filteredStudents.length / studentsPerPage);

    // Generate page numbers for pagination
    const getPageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;

        if (totalPages <= maxVisiblePages) {
            // Show all pages if total pages is less than max visible
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            // Show pages with ellipsis
            if (currentPage <= 3) {
                // Near the start
                for (let i = 1; i <= 3; i++) {
                    pages.push(i);
                }
                pages.push('...');
                pages.push(totalPages);
            } else if (currentPage >= totalPages - 2) {
                // Near the end
                pages.push(1);
                pages.push('...');
                for (let i = totalPages - 2; i <= totalPages; i++) {
                    pages.push(i);
                }
            } else {
                // In the middle
                pages.push(1);
                pages.push('...');
                for (let i = currentPage - 1; i <= currentPage + 1; i++) {
                    pages.push(i);
                }
                pages.push('...');
                pages.push(totalPages);
            }
        }

        return pages;
    };

    // Handle page change
    const handlePageChange = (pageNumber) => {
        if (pageNumber !== '...' && pageNumber >= 1 && pageNumber <= totalPages) {
            setCurrentPage(pageNumber);
        }
    };

    // Calculate statistics for the department
    const stats = useMemo(() => {
        const totalStudents = departmentStudents.length;
        const studentsWithMentors = departmentStudents.filter(student =>
            student.mentor_id && student.mentor_id !== ""
        ).length;
        const graduatedStudents = departmentStudents.filter(student =>
            student.student_level === "Graduate"
        ).length;

        return {
            totalStudents,
            studentsWithMentors,
            graduatedStudents,
            studentsWithoutMentors: totalStudents - studentsWithMentors,
            mentorshipRate: totalStudents > 0 ? ((studentsWithMentors / totalStudents) * 100).toFixed(1) : 0
        };
    }, [departmentStudents]);

    // Handle student row click to navigate to StudentMonitoring
    const handleStudentRowClick = (studentId) => {
        navigate(`/allStudents/student-monitoring/${studentId}`);
    };

    // Reset to first page when search term changes
    useState(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    if (!userDepartment) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-teal-50 p-4 md:p-6 flex items-center justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-lg text-center max-w-md border border-blue-100">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FaUniversity className="text-2xl text-red-600" />
                    </div>
                    <h2 className="text-xl font-bold text-red-600 mb-3">Department Not Assigned</h2>
                    <p className="text-gray-600 mb-4">
                        Your account is not associated with any department. Please update your profile or contact administration.
                    </p>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="min-h-screen p-4 md:p-6 flex items-center justify-center">
                <div className="flex flex-col justify-center items-center py-32">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                </div>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-teal-50 p-4 md:p-6 flex items-center justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-lg text-center max-w-md border border-red-100">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FaUsers className="text-2xl text-red-600" />
                    </div>
                    <h2 className="text-xl font-bold text-red-600 mb-2">Error Loading Data</h2>
                    <p className="text-gray-600">Failed to fetch student data. Please try again later.</p>
                </div>
            </div>
        );
    }

    return (
        <div className='pt-16 pb-8 min-h-screen'>
            <Helmet>
                <title>Students - {userDepartment} | Academic System</title>
            </Helmet>

            {/* Header */}
            <h2 className="text-xl lg:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Student Management
            </h2>

            <div className="px-3 lg:px-4">
                {/* Statistics Cards */}
                <div className="container mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                    <div className="bg-white rounded-xl shadow-lg px-4 py-2 border-l-4 border-blue-500 transition-all duration-300">
                        <div className="flex items-center justify-between drop-shadow">
                            <div>
                                <p className="text-sm font-medium">Total Students</p>
                                <p className="text-xl font-bold">{stats.totalStudents}</p>
                            </div>
                            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                <FaUsers className="text-xl text-blue-600" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl shadow-lg px-4 py-2 border-l-4 border-green-500 transition-all duration-300">
                        <div className="flex items-center justify-between drop-shadow">
                            <div>
                                <p className="text-sm font-medium">With Mentors <span>(<strong className="text-red-600">{stats.mentorshipRate}%</strong> Mentorship Rate)</span></p>
                                <p className="text-xl font-bold">{stats.studentsWithMentors}</p>
                            </div>
                            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                                <FaUserGraduate className="text-xl text-green-600" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl shadow-lg px-4 py-2 border-l-4 border-amber-500 transition-all duration-300">
                        <div className="flex items-center justify-between drop-shadow">
                            <div>
                                <p className="text-sm font-medium">Without Mentors</p>
                                <p className="text-xl font-bold">{stats.studentsWithoutMentors}</p>
                            </div>
                            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center">
                                <FaUserGraduate className="text-xl text-amber-600" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl shadow-lg px-4 py-2 border-l-4 border-purple-500 transition-all duration-300">
                        <div className="flex items-center justify-between drop-shadow">
                            <div>
                                <p className="text-sm font-medium">Graduated</p>
                                <p className="text-xl font-bold">{stats.graduatedStudents || "N/A"}</p>
                            </div>
                            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                                <FaUserGraduate className="text-xl text-purple-600" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Search & Filters */}
                <div className="block md:hidden max-w-3xl mx-auto bg-white rounded-xl customized-shadow p-3">
                    <div className="grid grid-cols-1 gap-4">
                        {/* Search Bar */}
                        <div>
                            <div className="relative">
                                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" />
                                <input
                                    type="text"
                                    placeholder="Search by id, name, email, or mentor..."
                                    className="w-full pl-10 pr-4 py-2.5 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent placeholder:text-gray-500"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Active Filters */}
                    <div className="flex flex-wrap gap-2">
                        {searchTerm && (
                            <span className="mt-4 inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold bg-gradient-to-bl from-blue-200 to-blue-300 shadow-md">
                                Search: {searchTerm}
                                <button
                                    onClick={() => setSearchTerm("")}
                                    className="ml-2 text-red-600 font-bold hover:scale-110 transition-transform duration-200"
                                    title="Clear search"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </span>
                        )}
                    </div>
                </div>

                <div className="bg-white p-3 space-y-3 rounded-xl customized-shadow mt-6 md:mt-0">
                    {/* Students Table */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                        <h3 className="text-lg font-semibold">
                            Students List
                        </h3>
                        {/* Search Bar */}
                        <div className="hidden md:block">
                            <SearchBar
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search by id, name, email, or mentor"
                                width="w-full md:w-64"
                                focusWidth="w-full md:w-[21rem]"
                            />
                        </div>

                        {/* <div className="hidden md:block relative max-w-sm w-full">
                            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" />
                            <input
                                type="text"
                                placeholder="Search by id, name, email, or mentor..."
                                className="w-full pl-10 pr-4 py-2 border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent placeholder:text-gray-500"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div> */}
                    </div>

                    <div className="overflow-hidden">
                        <div className="overflow-x-auto overflow-y-auto">
                            <table className="min-w-full divide-y divide-gray-200 whitespace-nowrap border">
                                <thead className="bg-gradient-to-b from-teal-900 to-gray-950 sticky top-0 z-10">
                                    <tr className="text-left text-sm text-white font-semibold uppercase tracking-wider">
                                        <th className="px-6 py-3">SL</th>
                                        <th className="px-6 py-3">Student ID</th>
                                        <th className="px-6 py-3">Name</th>
                                        <th className="px-6 py-3">Email</th>
                                        <th className="px-6 py-3">Contact</th>
                                        <th className="px-6 py-3">Semester</th>
                                        <th className="px-6 py-3">Mentor</th>
                                        <th className="px-6 py-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {currentStudents.length > 0 ? (
                                        currentStudents.map((student, index) => (
                                            <tr
                                                key={student.id}
                                                className="text-sm hover:bg-teal-50/50 transition-colors duration-200 cursor-pointer"
                                                onClick={() => handleStudentRowClick(student.user_id || student.id)}
                                            >
                                                <td className="px-6 py-3">{indexOfFirstStudent + index + 1}</td>
                                                <td className="px-6 py-3">
                                                    <div className="font-bold text-teal-700 font-mono">
                                                        {student.user_id || "N/A"}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-3">
                                                    {student.first_name} {student.last_name}
                                                </td>
                                                <td className="px-6 py-3">
                                                    {student.email || "N/A"}
                                                </td>
                                                <td className="px-6 py-3">
                                                    {student.phone_number || "N/A"}
                                                </td>
                                                <td className="px-6 py-3">
                                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-400">
                                                        {student.semester || "N/A"}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-3">
                                                    {student.mentor_name ? (
                                                        <div className="flex items-center gap-2">
                                                            <div className="flex items-center justify-center rounded-full">
                                                                <CircleCheckBig className="w-5 h-5 text-green-600" />
                                                            </div>
                                                            <div className="flex flex-col leading-tight">
                                                                <span className="font-semibold">
                                                                    {student.mentor_name}
                                                                </span>
                                                                <span className="text-xs">
                                                                    ID: {student.mentor_id}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-400">
                                                            Not Assigned
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-3">
                                                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${student.student_level === "Graduate"
                                                        ? "bg-purple-100 text-purple-800 border border-purple-400"
                                                        : student.mentor_id
                                                            ? "bg-green-100 text-green-800 border border-green-400"
                                                            : "bg-amber-100 text-amber-800 border border-amber-400"
                                                        }`}>
                                                        {student.student_level === "Graduate"
                                                            ? "Graduated"
                                                            : student.mentor_id
                                                                ? "Active with Mentor"
                                                                : "Needs Mentor"
                                                        }
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="8" className="px-6 py-12 text-center">
                                                <div className="flex flex-col items-center justify-center">
                                                    <FaUserGraduate className="text-5xl mb-4" />
                                                    <p className="text-lg font-semibold mb-2">No students found</p>
                                                    <p className="text-sm max-w-md">
                                                        {departmentStudents.length === 0
                                                            ? `No students found in ${userDepartment} department.`
                                                            : "Try adjusting your search criteria."
                                                        }
                                                    </p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Pagination */}
                    {filteredStudents.length > studentsPerPage && (
                        <div className="flex flex-col sm:flex-row items-center justify-between pt-1">
                            <div className="text-sm mb-3 md:mb-0">
                                Showing <strong>{indexOfFirstStudent + 1}</strong> to <strong>{Math.min(indexOfLastStudent, filteredStudents.length)}</strong> of <strong>{filteredStudents.length}</strong> entries
                            </div>

                            <div className="flex items-center space-x-1">
                                {/* Previous Button */}
                                <button
                                    onClick={() => handlePageChange(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    className={`flex items-center px-1.5 py-[0.58rem] md:p-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${currentPage === 1
                                        ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                        : "bg-teal-100 text-teal-800 border border-teal-200"
                                        }`}
                                >
                                    <FaChevronLeft className="mr-1" />
                                    <span className="hidden md:block">Previous</span>
                                </button>

                                {/* Page Numbers */}
                                {getPageNumbers().map((page, index) => (
                                    <button
                                        key={index}
                                        onClick={() => handlePageChange(page)}
                                        className={`min-w-[2rem] p-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${page === currentPage
                                            ? "bg-gradient-to-b from-teal-900 to-gray-950 text-white"
                                            : page === '...'
                                                ? "bg-white cursor-default"
                                                : "bg-white text-gray-600 hover:bg-teal-50 hover:text-teal-700 border border-gray-300"
                                            }`}
                                        disabled={page === '...'}
                                    >
                                        {page}
                                    </button>
                                ))}

                                {/* Next Button */}
                                <button
                                    onClick={() => handlePageChange(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    className={`flex items-center px-1.5 py-[0.58rem] md:p-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${currentPage === totalPages
                                        ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                        : "bg-teal-100 text-teal-800 border border-teal-200"
                                        }`}
                                >
                                    <span className="hidden md:block">Next</span>
                                    <FaChevronRight className="ml-1" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AllStudents;
