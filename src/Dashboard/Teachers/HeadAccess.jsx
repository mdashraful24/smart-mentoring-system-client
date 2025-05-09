import { Helmet } from "react-helmet-async";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FaSearch, FaChalkboardTeacher, FaUserGraduate, FaUsers, FaUserCheck, FaTimes } from "react-icons/fa";
import { MdDateRange } from "react-icons/md";
import { GiGraduateCap } from "react-icons/gi";
import { IoArrowRedoCircle } from "react-icons/io5";
import { motion, AnimatePresence } from "framer-motion";

const HeadAccess = () => {
    const axiosSecure = useAxiosSecure();
    const [teacherSearch, setTeacherSearch] = useState("");
    const [studentSearch, setStudentSearch] = useState("");
    const [selectedTeachers, setSelectedTeachers] = useState([]);
    const [selectedStudents, setSelectedStudents] = useState([]);
    const [selectedSemester, setSelectedSemester] = useState("All Semesters");
    const [showSemesterModal, setShowSemesterModal] = useState(false);

    // Fetch all users data
    const { data: users = [], isLoading, isError } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axiosSecure.get("/users");
            return res.data;
        }
    });

    // Process teachers data
    const sortedTeachers = useMemo(() => {
        return users
            .filter(user => user.role === "teacher")
            .sort((a, b) => a.user_id.localeCompare(b.user_id));
    }, [users]);

    // Process students data
    const sortedStudents = useMemo(() => {
        return users
            .filter(user => user.role === "student")
            .sort((a, b) => a.user_id.localeCompare(b.user_id));
    }, [users]);

    // Get available semesters
    const availableSemesters = useMemo(() => {
        const semesters = new Set(sortedStudents.map(s => s.semester).filter(Boolean));
        return ["All Semesters", ...Array.from(semesters).sort()];
    }, [sortedStudents]);

    // Filter teachers
    const filteredTeachers = useMemo(() => {
        const search = teacherSearch.toLowerCase();
        return sortedTeachers.filter(teacher =>
            teacher.user_id?.toLowerCase().includes(search) ||
            `${teacher.first_name} ${teacher.last_name}`.toLowerCase().includes(search)
        );
    }, [sortedTeachers, teacherSearch]);

    // Filter students
    const filteredStudents = useMemo(() => {
        const search = studentSearch.toLowerCase();
        let result = sortedStudents.filter(student =>
            student.user_id?.toLowerCase().includes(search) ||
            `${student.first_name} ${student.last_name}`.toLowerCase().includes(search) ||
            student.semester?.toLowerCase().includes(search)
        );

        if (selectedSemester !== "All Semesters") {
            result = result.filter(s => s.semester === selectedSemester);
        }

        return result;
    }, [sortedStudents, studentSearch, selectedSemester]);

    // Selection handlers
    const toggleSelection = (type, id, e) => {
        if (e.target.tagName !== 'INPUT') {
            const [selected, setSelected] = type === 'teacher'
                ? [selectedTeachers, setSelectedTeachers]
                : [selectedStudents, setSelectedStudents];

            setSelected(selected.includes(id)
                ? selected.filter(i => i !== id)
                : [...selected, id]
            );
        }
    };

    const toggleAll = (type) => {
        const [items, selected, setSelected] = type === 'teacher'
            ? [filteredTeachers, selectedTeachers, setSelectedTeachers]
            : [filteredStudents, selectedStudents, setSelectedStudents];

        setSelected(selected.length === items.length
            ? []
            : items.map(i => i.id)
        );
    };

    // Stats calculation
    const statsStudents = selectedSemester === "All Semesters"
        ? sortedStudents
        : sortedStudents.filter(s => s.semester === selectedSemester);

    const stats = {
        assigned: statsStudents.length,
        mentoring: statsStudents.filter(s => s.mentor_name).length,
        completed: statsStudents.filter(s => s.student_level === "Graduate").length
    };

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

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-3 shadow-md">
                Head Access Dashboard
            </h2>

            {isLoading ? (
                <div className="flex flex-col justify-center items-center min-h-screen">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                    <p className="mt-3">Loading...</p>
                </div>
            ) : (
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Teachers Table */}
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
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-teal-600 text-white">
                                    <tr>
                                        <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                            <input
                                                type="checkbox"
                                                checked={filteredTeachers.length > 0 && selectedTeachers.length === filteredTeachers.length}
                                                onChange={() => toggleAll('teacher')}
                                                className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                                            />
                                        </th>
                                        <th className="px-2 py-3 text-left text-xs font-medium uppercase tracking-wider">SL</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Teacher ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Name</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Role</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {filteredTeachers.length > 0 ? (
                                        filteredTeachers.map((teacher, index) => (
                                            <tr
                                                key={teacher.id}
                                                className={`hover:bg-teal-50 cursor-pointer ${selectedTeachers.includes(teacher.id) ? 'bg-teal-50' : ''}`}
                                                onClick={(e) => toggleSelection('teacher', teacher.id, e)}
                                            >
                                                <td className="px-3 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedTeachers.includes(teacher.id)}
                                                        onChange={() => toggleSelection('teacher', teacher.id, { target: {} })}
                                                        className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                                                    />
                                                </td>
                                                <td className="px-2 py-3 whitespace-nowrap text-sm">{index + 1}</td>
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
                                            <td colSpan="5" className="px-6 py-4 text-center text-sm">
                                                No teachers found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Students Table */}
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
                                <p className="font-bold text-blue-900">{stats.assigned}</p>
                            </div>
                            <div className="flex items-center gap-2 bg-green-50 p-2 rounded-lg border border-green-100">
                                <div className="flex items-center gap-1.5">
                                    <FaUserCheck className="text-green-600" />
                                    <h4 className="font-medium text-green-800">Total Mentoring:</h4>
                                </div>
                                <p className="font-bold text-green-900">{stats.mentoring}</p>
                            </div>
                            <div className="flex items-center gap-2 bg-purple-50 p-2 rounded-lg border border-purple-100">
                                <div className="flex items-center gap-1.5">
                                    <GiGraduateCap className="text-purple-600" />
                                    <h4 className="font-medium text-purple-800">Completed:</h4>
                                </div>
                                <p className="font-bold text-purple-900">{stats.completed}</p>
                            </div>
                        </div>

                        <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-3">
                            <div className="flex items-center gap-2">
                                <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                                    <FaChalkboardTeacher /> Mentoring Student List
                                </h3>
                            </div>
                            <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
                                {/* Semester Selector Button */}
                                <button
                                    onClick={() => setShowSemesterModal(true)}
                                    className="w-full md:w-48 p-2 border border-gray-400 rounded-md flex items-center justify-between bg-white hover:bg-gray-50 transition-colors"
                                >
                                    <span className="truncate font-medium">{selectedSemester}</span>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {/* Search Input */}
                                <div className="relative w-full md:w-80">
                                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Search by ID, name or semester..."
                                        className="pl-10 pr-4 py-2 border border-gray-400 rounded-md w-full focus:outline-none focus:ring-2 focus:ring-teal-500"
                                        value={studentSearch}
                                        onChange={(e) => setStudentSearch(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Semester Selection Modal */}
                        <AnimatePresence>
                            {showSemesterModal && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
                                    onClick={() => setShowSemesterModal(false)}
                                >
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        transition={{ type: "spring", damping: 20, stiffness: 300 }}
                                        className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[80vh] flex flex-col"
                                        onClick={e => e.stopPropagation()}
                                    >
                                        <div className="flex justify-between items-center border-b p-4">
                                            <h3 className="text-lg font-semibold">Select Semester</h3>
                                            <button
                                                onClick={() => setShowSemesterModal(false)}
                                                className="text-gray-500 hover:text-gray-700"
                                            >
                                                <FaTimes />
                                            </button>
                                        </div>
                                        <div className="overflow-y-auto flex-1">
                                            <ul className="divide-y divide-gray-200">
                                                {availableSemesters.map((semester) => (
                                                    <li key={semester}>
                                                        <button
                                                            onClick={() => {
                                                                setSelectedSemester(semester);
                                                                setShowSemesterModal(false);
                                                            }}
                                                            className={`w-full text-left px-4 py-3 hover:bg-teal-50 hover:font-medium transition-colors ${selectedSemester === semester ? 'bg-teal-100 text-teal-800 font-medium' : ''}`}
                                                        >
                                                            {semester}
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                        {/* Added footer with item count */}
                                        <div className="sticky bottom-0 bg-gradient-to-t from-white to-white/80 p-2 border-t text-center rounded-b-lg">
                                            <p className="text-xs text-gray-500">{availableSemesters.length} options available</p>
                                        </div>
                                    </motion.div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Students Table */}
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-teal-600 text-white">
                                    <tr>
                                        <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                            <input
                                                type="checkbox"
                                                checked={filteredStudents.length > 0 && selectedStudents.length === filteredStudents.length}
                                                onChange={() => toggleAll('student')}
                                                className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                                            />
                                        </th>
                                        <th className="px-2 py-3 text-left text-xs font-medium uppercase tracking-wider">SL</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Student ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Name</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Semester</th>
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
                                            <tr
                                                key={student.id}
                                                className={`hover:bg-teal-50 cursor-pointer ${selectedStudents.includes(student.id) ? 'bg-teal-50' : ''}`}
                                                onClick={(e) => toggleSelection('student', student.id, e)}
                                            >
                                                <td className="px-3 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedStudents.includes(student.id)}
                                                        onChange={() => toggleSelection('student', student.id, { target: {} })}
                                                        className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                                                    />
                                                </td>
                                                <td className="px-2 py-3 whitespace-nowrap text-sm">{index + 1}</td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm font-medium text-teal-700">{student.user_id}</td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">
                                                    {student.first_name} {student.last_name}
                                                </td>
                                                <td className="px-6 py-3 whitespace-nowrap text-sm">
                                                    {student.semester || "N/A"}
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
                                            <td colSpan="7" className="px-6 py-4 text-center text-sm">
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