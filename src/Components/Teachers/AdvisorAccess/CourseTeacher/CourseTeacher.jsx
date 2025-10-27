import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
import { FiX, FiUser, FiBook, FiSend, FiChevronDown, FiAlertTriangle } from "react-icons/fi";
import { FaSearch, FaTimes, FaTimesCircle } from "react-icons/fa";
import { GiCheckMark } from "react-icons/gi";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { Helmet } from "react-helmet-async";

// Custom SweetAlert2 configuration
const showAlert = {
    loading: () => {
        return Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Processing<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
            html: 'Please wait while we submit your request.',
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
                icon: 'scale-90 md:scale-100',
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
    },
    success: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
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
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
                htmlContainer: 'text-base',
            }
        });
    },
    warning: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: 'warning',
            color: '#78350f',
            iconColor: '#d97706',
            confirmButtonText: 'Got it!',
            width: '32rem',
            padding: '2rem',
            customClass: {
                confirmButton: `
                        bg-gradient-to-r from-amber-500 to-amber-600
                        text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
                        transition-all duration-300 focus:outline-none focus:ring-2
                        focus:ring-red-600 focus:ring-opacity-50
                    `,
                popup: 'rounded-2xl shadow-xl border border-white/30',
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#d97706]',
                htmlContainer: 'text-base',
            },
            backdrop: `
                rgba(251,191,36,0.1)
                center top
                no-repeat
            `,
            buttonsStyling: false
        });
    },
    error: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: 'error',
            color: '#9f1d24',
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
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#dc2626]',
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

// Generate Automatically Semester
const generateSemesters = () => {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();
    const START_YEAR = 2008;
    const seasons = ['Spring', 'Summer', 'Fall'];

    // Determine current season
    let currentSeason;
    if (currentMonth >= 1 && currentMonth <= 4) {
        currentSeason = 'Spring';
    } else if (currentMonth >= 5 && currentMonth <= 8) {
        currentSeason = 'Summer';
    } else {
        currentSeason = 'Fall';
    }

    const semesters = [];

    for (let year = currentYear + 0; year >= START_YEAR; year--) {
        let seasonsForYear = [...seasons].reverse(); // Fall first

        for (let season of seasonsForYear) {
            let isCurrent = year === currentYear && season === currentSeason;

            // Only include up to current year + 1
            if (year > currentYear + 1) continue;

            semesters.push({
                value: `${season} ${year}`,
                label: `${season} ${year}`,
                isCurrent
            });
        }
    }

    return semesters;
};

const CourseTeacher = () => {
    const axiosSecure = useAxiosSecure();
    const [studentId, setStudentId] = useState("");
    const [studentName, setStudentName] = useState("");
    const [studentData, setStudentData] = useState(null);
    const [teachers, setTeachers] = useState([]);
    const [selectedTeacher, setSelectedTeacher] = useState("");
    const [selectedSemester, setSelectedSemester] = useState("");
    const [isTeacherDropdownOpen, setIsTeacherDropdownOpen] = useState(false);
    const [isSemesterDropdownOpen, setIsSemesterDropdownOpen] = useState(false);
    const [students, setStudents] = useState([]);
    const [filteredStudents, setFilteredStudents] = useState([]);
    const [error, setError] = useState(null);
    const [isStudentIdFocused, setIsStudentIdFocused] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [searchingStudent, setSearchingStudent] = useState(false);
    const [isSemesterManuallySelected, setIsSemesterManuallySelected] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    const semesters = generateSemesters();

    // Fetch all teachers
    const fetchTeachers = async () => {
        try {
            const response = await axiosSecure.get("/teachers");
            setTeachers(response.data);
        } catch (err) {
            console.error("Error fetching teachers:", err);
            setError("Failed to load teacher data");
            showAlert.error("Error", "Failed to load teacher data");
        }
    };

    // Fetch all students
    const fetchStudents = async () => {
        try {
            const response = await axiosSecure.get("/users");
            const studentUsers = response.data.filter(user => user.role === "student");
            setStudents(studentUsers);
            setFilteredStudents(studentUsers);
        } catch (err) {
            console.error("Error fetching students:", err);
            setError("Failed to load student data");
            showAlert.error("Error", "Failed to load student data");
        }
    };

    useEffect(() => {
        fetchTeachers();
        fetchStudents();
    }, [axiosSecure]);

    // Filter students when semester changes
    useEffect(() => {
        if (selectedSemester) {
            const filtered = students.filter(student =>
                student.semester === selectedSemester
            );
            setFilteredStudents(filtered);

            // If current studentId doesn't belong to selected semester, clear it
            if (studentId && studentData && studentData.semester !== selectedSemester) {
                setStudentId("");
                setStudentName("");
                setStudentData(null);
            }
        } else {
            setFilteredStudents(students);
        }
    }, [selectedSemester, students]);

    // Handle student ID changes
    useEffect(() => {
        if (studentId && filteredStudents.length > 0) {
            setSearchingStudent(true);
            const foundStudent = filteredStudents.find(student =>
                student.role === "student" &&
                student.user_id === studentId
            );

            const timer = setTimeout(() => {
                if (foundStudent) {
                    // Handle null/undefined names properly
                    const firstName = foundStudent.first_name || '';
                    const lastName = foundStudent.last_name || '';
                    const fullName = [firstName, lastName].filter(name => name && name.trim()).join(' ').trim();

                    setStudentName(fullName || "Not found");
                    setStudentData(foundStudent);
                    if (foundStudent.semester && !selectedSemester && !isSemesterManuallySelected) {
                        setSelectedSemester(foundStudent.semester);
                    }
                } else {
                    // setStudentName("Student not found or doesn't belong to selected semester");
                    setStudentName("Not found");
                    setStudentData(null);
                    // Clear semester only if it was auto-filled (not manually selected)
                    if (selectedSemester && !isSemesterManuallySelected) {
                        setSelectedSemester("");
                    }
                }
                setSearchingStudent(false);
            }, 500);

            return () => clearTimeout(timer);
        } else {
            setStudentName("");
            setStudentData(null);
            setSearchingStudent(false);
            // Clear semester only if it was auto-filled (not manually selected)
            if (selectedSemester && !isSemesterManuallySelected) {
                setSelectedSemester("");
            }
        }
    }, [studentId, filteredStudents, selectedSemester, isSemesterManuallySelected]);

    const handleSemesterSelect = (semesterValue) => {
        setSelectedSemester(semesterValue);
        setIsSemesterDropdownOpen(false);
        setIsSemesterManuallySelected(true);
    };

    const hasInput = studentId || selectedTeacher || submitting;

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Additional validation to check if student belongs to selected semester
        if (selectedSemester && studentData && studentData.semester !== selectedSemester) {
            showAlert.warning("Validation Error", "The selected student doesn't belong to the selected semester");
            return;
        }

        if (!studentId || !selectedTeacher || !selectedSemester) {
            showAlert.warning("Incomplete Form", "Please fill all required fields");
            // window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
            return;
        }

        try {
            setSubmitting(true);
            showAlert.loading();

            const selectedTeacherData = teachers.find(t => t.user_id === selectedTeacher);

            const requestData = {
                student_user_id: studentData?.user_id,
                student_name: studentName,
                student_email: studentData?.email,
                semester: selectedSemester,
                teacher_user_id: selectedTeacher,
                teacher_name: `${selectedTeacherData.first_name} ${selectedTeacherData.last_name}`,
                teacher_email: selectedTeacherData.email,
                assigned_by: "admin",
                assigned_by_name: "Admin",
                assigned_date: new Date().toISOString()
            };

            await axiosSecure.post("/assign-teacher", requestData);
            showAlert.success("Success!", "Teacher assigned successfully!");

            // Reset form
            setStudentId("");
            setSelectedTeacher("");
            setSelectedSemester("");
            setIsStudentIdFocused(false);
            setIsTeacherDropdownOpen(false);
            setIsSemesterDropdownOpen(false);
            setIsSemesterManuallySelected(false);

            // window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
        } catch (err) {
            console.error("Error send the request:", err);
            showAlert.error("Error", "Failed to send the request to the teacher. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancel = () => {
        setStudentId("");
        setSelectedTeacher("");
        setSelectedSemester("");
        setIsStudentIdFocused(false);
        setIsTeacherDropdownOpen(false);
        setIsSemesterDropdownOpen(false);
        setIsSemesterManuallySelected(false);
        setError(null);

        toast.success("Requests Course Teacher Canceled", {
            icon: <FaTimesCircle className="text-red-600 text-lg" />
        });
    };

    return (
        <div className='grid grid-cols-1 lg:grid-cols-4 gap-5'>
            <Helmet>
                <title>Requests From Course Teacher | Advisor Access | Smart Mentoring System</title>
            </Helmet>

            <div className="container mx-auto">
                {/* Error */}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-red-50/80 backdrop-blur-sm border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-r-lg shadow-sm"
                        role="alert"
                    >
                        <div className="flex items-center">
                            <FiX className="h-5 w-5 mr-2" />
                            <p className="font-medium">{error}</p>
                        </div>
                    </motion.div>
                )}

                {/* Form */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30"
                >
                    {/* Form Title */}
                    <h3 className="text-lg md:text-xl font-bold text-teal-900 mb-5 flex items-center">
                        <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
                            <FiBook className="text-teal-600" />
                        </span>
                        Requests From Course Teacher
                    </h3>

                    <div className="grid grid-cols-1 gap-6 mb-8">
                        {/* Student ID */}
                        <div>
                            <label className="block font-medium mb-2">
                                Student ID <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                </div>
                                <input
                                    type="text"
                                    value={studentId}
                                    onChange={(e) => setStudentId(e.target.value)}
                                    onFocus={() => setIsStudentIdFocused(true)}
                                    onBlur={() => setIsStudentIdFocused(false)}
                                    className="block w-full pl-[60px] pr-3 py-3 rounded-lg text-sm md:text-base placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                    placeholder={!isStudentIdFocused && studentId === "" ? "Enter Student ID" : ""}
                                />
                            </div>
                            {searchingStudent ? (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    transition={{ duration: 0.3 }}
                                    className="mt-4 bg-teal-50 p-4 rounded-lg border border-teal-100 shadow-md italic"
                                >
                                    <div className="flex justify-center items-center text-teal-700">
                                        <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        <span>Searching for student...</span>
                                    </div>
                                </motion.div>
                            ) : studentId && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    transition={{ duration: 0.3 }}
                                    className={`mt-4 p-4 rounded-lg border customized-shadow ${studentData ? 'bg-teal-50 border-teal-200' : 'bg-red-50 border-red-200 italic'
                                        }`}
                                >
                                    {studentData ? (
                                        // Student found - show student information
                                        <>
                                            <div className="mb-3 pb-2 border-b border-teal-500 italic">
                                                <h4 className="font-bold text-teal-800 flex justify-center items-center">
                                                    <FiUser className="text-2xl text-teal-600 mr-2 bg-teal-100/90 p-1 rounded-md backdrop-blur-sm" />
                                                    Student Information
                                                </h4>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm font-medium italic break-all">
                                                <div>
                                                    <p className="pb-0.5 text-xs">Name</p>
                                                    <p className="text-teal-800 font-semibold">{studentName}</p>
                                                </div>
                                                <div>
                                                    <p className="pb-0.5 text-xs">Current Semester</p>
                                                    <p className={`font-semibold ${studentData?.semester ? "text-teal-800" : "text-red-600"}`}>
                                                        {studentData?.semester || "Not found"}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="pb-0.5 text-xs">Email</p>
                                                    <p className={`font-semibold ${studentData?.email ? "text-teal-800" : "text-red-600"}`}>
                                                        {studentData?.email || "Not found"}
                                                    </p>
                                                </div>
                                                <div className="md:col-span-3">
                                                    <p className="pb-0.5 text-xs">Department</p>
                                                    <p className={`font-semibold whitespace-normal truncate ${studentData?.department ? "text-teal-800" : "text-red-600"}`}>
                                                        {studentData?.department || "Not found"}
                                                    </p>
                                                </div>
                                            </div>
                                            {/* Show warning if critical data is missing */}
                                            {(!studentData?.email || !studentData?.semester) && (
                                                <div className="md:col-span-3 mt-4 p-2 bg-amber-50 border border-amber-200 rounded-lg italic">
                                                    <div className="flex items-center text-amber-700">
                                                        <FiAlertTriangle className="h-4 w-4 mr-2 flex-shrink-0" />
                                                        <p className="text-sm">
                                                            {!studentData?.email || !studentData?.semester
                                                                ? "Student information are missing. Please contact the administration."
                                                                : "Student information is incomplete."}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        // Student not found - show error message
                                        <>
                                            <div className="mb-2">
                                                <h4 className="font-semibold text-red-700 flex justify-center items-center">
                                                    <FiAlertTriangle className="text-lg mr-2" />
                                                    Student Not Found
                                                </h4>
                                            </div>
                                            <div className="text-center">
                                                <p className="text-sm text-red-600 mt-1">
                                                    No student found with this ID. Please check the Student ID and try again or please contact the administration.
                                                </p>
                                            </div>
                                        </>
                                    )}
                                </motion.div>
                            )}
                        </div>

                        {/* Semester Selection */}
                        {/* <div>
                            <label className="block font-medium mb-2 ml-1">
                                Semester <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setIsSemesterDropdownOpen(!isSemesterDropdownOpen)}
                                    className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                >
                                    <div className="flex items-center">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FiCalendar className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                        </div>
                                        <span className={`truncate capitalize pl-12 text-sm md:text-base ${selectedSemester ? "" : "text-gray-700"} `}>
                                            {selectedSemester || "Select Semester"}
                                        </span>
                                    </div>
                                    <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${isSemesterDropdownOpen ? 'transform rotate-180' : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {isSemesterDropdownOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, x: 10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 10 }}
                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                            className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-48 overflow-auto">
                                            {semesters.length > 0 ? (
                                                semesters.map((semester) => (
                                                    <div
                                                        key={semester.value}
                                                        onClick={() => handleSemesterSelect(semester.value)}
                                                        className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${selectedSemester === semester.value ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-800 font-semibold' : ''}`}
                                                    >
                                                        <div className="flex justify-between items-center">
                                                            <span>
                                                                {semester.label}
                                                            </span>
                                                            {selectedSemester === semester.value && (
                                                                <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                    <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="px-4 py-2 text-gray-500">No semesters available</div>
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div> */}

                        {/* Select Teacher */}
                        <div>
                            <label className="block font-medium mb-2 ml-1">
                                Select Teacher <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setIsTeacherDropdownOpen(!isTeacherDropdownOpen)}
                                    className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                >
                                    <div className="flex items-center">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                        </div>
                                        <span className={`truncate capitalize pl-12 ${selectedTeacher ? "text-sm md:text-base lg:text-[14px]" : "text-gray-700"} `}>
                                            {selectedTeacher ? (
                                                <>
                                                    <span className="hidden sm:inline">
                                                        {teachers.find(t => t.user_id === selectedTeacher)?.first_name}{' '}
                                                    </span>
                                                    <span className="md:hidden">{teachers.find(t => t.user_id === selectedTeacher)?.first_name}{' '}</span> {teachers.find(t => t.user_id === selectedTeacher)?.last_name}
                                                    {/* <span className="sm:hidden"> ({selectedTeacher.slice(0, 3)}...)</span> */}
                                                    <span className="hidden sm:inline"> ({selectedTeacher})</span>
                                                </>
                                            ) : "Select Teacher"}
                                        </span>
                                    </div>
                                    <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${isTeacherDropdownOpen ? 'transform rotate-180' : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {isTeacherDropdownOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, x: 10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 10 }}
                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                            className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-60 overflow-auto">
                                            {teachers.length > 0 ? (
                                                teachers.map((teacher) => (
                                                    <div
                                                        key={teacher.user_id}
                                                        onClick={() => {
                                                            setSelectedTeacher(teacher.user_id);
                                                            setIsTeacherDropdownOpen(false);
                                                        }}
                                                        className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${selectedTeacher === teacher.user_id ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-900 font-semibold' : ''}`}
                                                    >
                                                        <div className="flex justify-between items-center">
                                                            <div>
                                                                <div className="flex items-center">
                                                                    <span className="text-sm font-medium">
                                                                        {teacher.first_name} {teacher.last_name} ({teacher.user_id})
                                                                    </span>
                                                                </div>
                                                                <div className="text-sm text-gray-500 truncate">{teacher.email}</div>
                                                            </div>
                                                            {selectedTeacher === teacher.user_id && (
                                                                <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                    <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="px-4 py-2 text-gray-500">No teachers available</div>
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>
                    </div>

                    {/* Form Buttons */}
                    <div className="flex justify-between gap-3 mt-6">
                        {hasInput &&
                            <motion.button
                                type="button"
                                onClick={handleCancel}
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center"
                            >
                                Cancel
                            </motion.button>
                        }

                        <motion.button
                            onClick={handleSubmit}
                            whileTap={{ scale: 0.98 }}
                            className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                            disabled={
                                !studentId ||
                                !selectedTeacher ||
                                submitting ||
                                (studentId && !studentData)
                            }
                        >
                            {submitting ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <FiSend className="mr-2" />
                                    Assign Teacher
                                </>
                            )}
                        </motion.button>
                    </div>
                </motion.div>
            </div>

            {/* Table Section */}
            <div className="lg:col-span-3 bg-white rounded-xl shadow-lg border border-gray-200 p-4 self-start static top-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                    <div className="flex items-center gap-3">
                        <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                        <h3 className="text-lg md:text-xl text-teal-800 font-bold">
                            Next Meetings List
                        </h3>
                    </div>

                    {/* Search Box */}
                    <div className="w-full md:w-5/12 lg:w-3/12">
                        <div className="relative w-full">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FaSearch className="text-gray-500" />
                            </div>
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search by ID or meetings Title"
                                className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                            />
                            {searchTerm && (
                                <motion.button
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    onClick={() => setSearchTerm("")}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                >
                                    <FaTimes className="text-gray-400 hover:text-gray-600" />
                                </motion.button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col items-center justify-center text-center px-6 py-10">
                    <h2 className="text-2xl font-semibold">The table on this page is under maintenance</h2>
                    <p className="mt-2">
                        We’re currently working to improve this table. Please check back later.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default CourseTeacher;