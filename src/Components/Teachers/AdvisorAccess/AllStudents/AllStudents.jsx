import { Helmet } from "react-helmet-async";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FaSearch, FaUserGraduate, FaUsers, FaFilter, FaUniversity, FaChevronDown } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import useAuth from "../../../../Hooks/useAuth";
import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
import { CircleCheck, X } from "lucide-react";
import { GiCheckMark } from "react-icons/gi";

const AllStudents = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedSemester, setSelectedSemester] = useState("All Semesters");
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    // Click outside listener
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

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

    // Get all unique semesters from department students
    const allSemesters = useMemo(() => {
        const semesters = new Set(
            departmentStudents
                .filter(student => student.semester)
                .map(student => student.semester)
        );
        return ["All Semesters", ...Array.from(semesters).sort()];
    }, [departmentStudents]);

    // Filter and process students data
    const filteredStudents = useMemo(() => {
        let filtered = departmentStudents;

        // Filter by semester
        if (selectedSemester !== "All Semesters") {
            filtered = filtered.filter(student => student.semester === selectedSemester);
        }

        // Filter by search term
        if (searchTerm) {
            const search = searchTerm.toLowerCase();
            filtered = filtered.filter(student =>
                student.user_id?.toLowerCase().includes(search) ||
                `${student.first_name} ${student.last_name}`.toLowerCase().includes(search) ||
                student.email?.toLowerCase().includes(search) ||
                student.semester?.toLowerCase().includes(search) ||
                student.mentor_name?.toLowerCase().includes(search)
            );
        }

        return filtered.sort((a, b) => a.user_id.localeCompare(b.user_id));
    }, [departmentStudents, selectedSemester, searchTerm]);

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

    // Semester-wise statistics
    const semesterStats = useMemo(() => {
        const stats = {};
        departmentStudents.forEach(student => {
            const semester = student.semester || "Not Assigned";
            if (!stats[semester]) {
                stats[semester] = {
                    total: 0,
                    withMentors: 0,
                    withoutMentors: 0
                };
            }
            stats[semester].total++;
            if (student.mentor_id && student.mentor_id !== "") {
                stats[semester].withMentors++;
            } else {
                stats[semester].withoutMentors++;
            }
        });
        return stats;
    }, [departmentStudents]);

    // Handle semester selection
    const handleSemesterSelect = (semester) => {
        setSelectedSemester(semester);
        setIsDropdownOpen(false);
    };

    // Clear semester filter
    const clearSemesterFilter = () => {
        setSelectedSemester("All Semesters");
    };

    // Handle student row click to navigate to StudentMonitoring
    const handleStudentRowClick = (studentId) => {
        navigate(`/allStudents/student-monitoring/${studentId}`);
    };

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
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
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
                <title>Department Students | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-lg md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Manage and monitor all students within your department
            </h2>

            <div className="px-3 lg:px-4">
                {/* Statistics Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-2xl shadow-lg p-5 border-l-4 border-blue-500 shadow-hover transition-all duration-300"
                    >
                        <div className="flex items-center justify-between drop-shadow">
                            <div>
                                <p className="text-sm font-medium">Total Students</p>
                                <p className="text-3xl font-bold">{stats.totalStudents}</p>
                                <p className="text-xs mt-1">In department</p>
                            </div>
                            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                <FaUsers className="text-xl text-blue-600" />
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="bg-white rounded-2xl shadow-lg p-5 border-l-4 border-green-500 shadow-hover transition-all duration-300"
                    >
                        <div className="flex items-center justify-between drop-shadow">
                            <div>
                                <p className="text-sm font-medium">With Mentors</p>
                                <p className="text-3xl font-bold">{stats.studentsWithMentors}</p>
                                <p className="text-xs mt-1">{stats.mentorshipRate}% Mentorship Rate</p>
                            </div>
                            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                                <FaUserGraduate className="text-xl text-green-600" />
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="bg-white rounded-2xl shadow-lg p-5 border-l-4 border-amber-500 shadow-hover transition-all duration-300"
                    >
                        <div className="flex items-center justify-between drop-shadow">
                            <div>
                                <p className="text-sm font-medium">Without Mentors</p>
                                <p className="text-3xl font-bold">{stats.studentsWithoutMentors}</p>
                                <p className="text-xs mt-1">Need assignment</p>
                            </div>
                            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center">
                                <FaUserGraduate className="text-xl text-amber-600" />
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="bg-white rounded-2xl shadow-lg p-5 border-l-4 border-purple-500 shadow-hover transition-all duration-300"
                    >
                        <div className="flex items-center justify-between drop-shadow">
                            <div>
                                <p className="text-sm font-medium">Graduated</p>
                                <p className="text-3xl font-bold">{stats.graduatedStudents}</p>
                                <p className="text-xs mt-1">Alumni</p>
                            </div>
                            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                                <FaUserGraduate className="text-xl text-purple-600" />
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* Filters and Search */}
                <div className="bg-white rounded-2xl customized-shadow p-5 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Custom Semester Dropdown */}
                        <div className="relative" ref={dropdownRef}>
                            <label className="block text-sm font-semibold mb-2">
                                <FaFilter className="inline mr-2 text-teal-700" />
                                Filter by Semester
                            </label>
                            <button
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                className="w-full p-3 border border-gray-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-left flex items-center justify-between bg-white hover:bg-gray-50"
                            >
                                <span className="truncate">{selectedSemester}</span>
                                <FaChevronDown
                                    className={`text-gray-600 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''
                                        }`}
                                />
                            </button>

                            {/* Custom Dropdown */}
                            <AnimatePresence>
                                {isDropdownOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                        transition={{ type: "spring", damping: 20, stiffness: 300 }}
                                        className="absolute z-50 w-full mt-2 bg-white border border-teal-200 rounded-xl customized-shadow max-h-60 overflow-y-auto"
                                        // Prevent closing when clicking inside dropdown
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="">
                                            {allSemesters.map((semester, index) => (
                                                <motion.div
                                                    key={semester}
                                                    onClick={() => handleSemesterSelect(semester)}
                                                    className={`px-3 py-3 cursor-pointer transition-all duration-200 flex items-center ${selectedSemester === semester
                                                        ? "bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-800 font-semibold"
                                                        : "hover:bg-teal-50/80 hover:font-medium text-gray-800"
                                                        }`}
                                                    // whileHover={{ scale: 1.02 }}
                                                    // whileTap={{ scale: 0.98 }}
                                                    // initial={{ opacity: 0, x: -10 }}
                                                    // animate={{ opacity: 1, x: 0 }}
                                                    // transition={{ delay: index * 0.05 }}
                                                >
                                                    <span className="flex-grow">{semester}</span>
                                                    {selectedSemester === semester && (
                                                        <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                            <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                        </span>
                                                    )}
                                                </motion.div>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Search Input */}
                        <div className="md:col-span-2">
                            <label className="block text-sm font-semibold mb-2">
                                <FaSearch className="inline mr-2 text-teal-700" />
                                Search Students
                            </label>
                            <div className="relative">
                                <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500" />
                                <input
                                    type="text"
                                    placeholder="Search by ID, name, email, semester, or mentor name..."
                                    className="w-full pl-12 pr-4 py-3 border border-gray-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent placeholder:text-gray-500"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Active Filters */}
                    <div className="flex flex-wrap gap-2 mt-4">
                        {selectedSemester !== "All Semesters" && (
                            <motion.span
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="inline-flex items-center px-4 py-2 rounded-full text-sm text-white font-semibold bg-gradient-to-bl from-teal-700 to-teal-900 shadow-md"
                            >
                                Semester: {selectedSemester}
                                <button
                                    onClick={clearSemesterFilter}
                                    className="ml-2 font-bold hover:scale-110 transition-transform duration-200"
                                    title="Clear semester filter"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </motion.span>
                        )}
                        {searchTerm && (
                            <motion.span
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold bg-gradient-to-bl from-blue-200 to-blue-300 shadow-md"
                            >
                                Search: {searchTerm}
                                <button
                                    onClick={() => setSearchTerm("")}
                                    className="ml-2 text-red-600 font-bold hover:scale-110 transition-transform duration-200"
                                    title="Clear search"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </motion.span>
                        )}
                    </div>
                </div>

                {/* Students Table */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3">
                    <h3 className="text-lg font-semibold mb-2 sm:mb-0">
                        Students List
                    </h3>
                    <div className="flex items-center space-x-2 text-sm">
                        <FaFilter />
                        <span>Showing <strong>{filteredStudents.length}</strong> of <strong>{departmentStudents.length}</strong> students</span>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                    <div className="overflow-x-auto max-h-[510px] overflow-y-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gradient-to-b from-teal-900 to-gray-950 sticky top-0 z-10">
                                <tr className="text-left text-sm text-white font-semibold uppercase tracking-wider">
                                    <th className="px-6 py-4">SL</th>
                                    <th className="px-6 py-4">Student ID</th>
                                    <th className="px-6 py-4">Name</th>
                                    <th className="px-6 py-4">Email</th>
                                    <th className="px-6 py-4">Contact</th>
                                    <th className="px-6 py-4">Semester</th>
                                    <th className="px-6 py-4">Mentor</th>
                                    <th className="px-6 py-4">Status</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredStudents.length > 0 ? (
                                    filteredStudents.map((student, index) => (
                                        <motion.tr
                                            key={student.id}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ delay: index * 0.05 }}
                                            className="text-sm hover:bg-teal-50/50 transition-colors duration-200 cursor-pointer"
                                            onClick={() => handleStudentRowClick(student.user_id || student.id)}
                                        >
                                            <td className="px-6 py-4 whitespace-nowrap">{index + 1}</td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="font-bold text-teal-700 font-mono">
                                                    {student.user_id || "N/A"}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {student.first_name} {student.last_name}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {student.email || "N/A"}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {student.phone_number || "N/A"}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                                                    {student.semester || "N/A"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {student.mentor_name ? (
                                                    <div className="flex items-center gap-2">
                                                        <div className="flex items-center justify-center rounded-full bg-green-200">
                                                            <CircleCheck className="w-4 h-4 text-green-600" />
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
                                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                                                        Not Assigned
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${student.student_level === "Graduate"
                                                    ? "bg-purple-100 text-purple-800"
                                                    : student.mentor_id
                                                        ? "bg-green-100 text-green-800"
                                                        : "bg-amber-100 text-amber-800"
                                                    }`}>
                                                    {student.student_level === "Graduate"
                                                        ? "Graduated"
                                                        : student.mentor_id
                                                            ? "Active with Mentor"
                                                            : "Needs Mentor"
                                                    }
                                                </span>
                                            </td>
                                        </motion.tr>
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
                                                        : "Try adjusting your filters or search criteria."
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
            </div>
        </div>
    );
};

export default AllStudents;

