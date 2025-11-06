import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { FiX, FiUser, FiBook, FiSend, FiChevronDown, FiAlertTriangle, FiFileText, FiMessageSquare, FiList, FiClock } from "react-icons/fi";
import { GiCheckMark } from "react-icons/gi";
import toast from "react-hot-toast";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import useCourseTeachers from "../../../Hooks/useCourseTeachers";
import { showAlert } from "../../../Utilities/alertConfig";
import useDataFetch from "../../../Hooks/useDataFetch";

// Request Reasons Options
const requestReasons = [
    "Academic Guidance",
    "Course Related Issue",
    "Grade Discussion",
    "Assignment Help",
    "Project Guidance",
    "Attendance Issue",
    "Course Material",
    "Other Academic Matter"
];

// Request Titles Options
const requestTitles = [
    "Need Academic Advice",
    "Course Content Clarification",
    "Grade Review Request",
    "Assignment Extension",
    "Project Consultation",
    "Attendance Concern",
    "Study Material Request",
    "General Academic Query"
];

const RTCourseTeacher = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const { totalAcceptedCourseTeacherRequestsCount, totalRejectedCourseTeacherRequestsCount } = useDataFetch();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const { getCourseTeachersByStudentId, getCoursesByTeacherAndStudent } = useCourseTeachers();

    const [studentId, setStudentId] = useState("");
    const [studentName, setStudentName] = useState("");
    const [studentData, setStudentData] = useState(null);
    const [courseTeachers, setCourseTeachers] = useState([]);
    const [selectedTeacher, setSelectedTeacher] = useState("");
    const [selectedCourse, setSelectedCourse] = useState("");
    const [selectedSemester, setSelectedSemester] = useState("");
    const [requestReason, setRequestReason] = useState("");
    const [requestTitle, setRequestTitle] = useState("");
    const [requestDetails, setRequestDetails] = useState("");
    const [isTeacherDropdownOpen, setIsTeacherDropdownOpen] = useState(false);
    const [isCourseDropdownOpen, setIsCourseDropdownOpen] = useState(false);
    const [isSemesterDropdownOpen, setIsSemesterDropdownOpen] = useState(false);
    const [isReasonDropdownOpen, setIsReasonDropdownOpen] = useState(false);
    const [isTitleDropdownOpen, setIsTitleDropdownOpen] = useState(false);
    const [students, setStudents] = useState([]);
    const [filteredStudents, setFilteredStudents] = useState([]);
    const [error, setError] = useState(null);
    const [isStudentIdFocused, setIsStudentIdFocused] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [searchingStudent, setSearchingStudent] = useState(false);
    const [isSemesterManuallySelected, setIsSemesterManuallySelected] = useState(false);
    const [teacherCourses, setTeacherCourses] = useState([]);

    // React Query for fetching requests (for stats only)
    const { data: requestsData = [], isLoading: requestsLoading } = useQuery({
        queryKey: ['courseTeacherRequests', user?.user_id],
        queryFn: async () => {
            if (!user?.user_id) return [];
            const response = await axiosSecure.get(`/requests-from-course-teacher/course-teacher/${user.user_id}`);
            return response.data;
        },
        enabled: !!user?.user_id,
    });

    // React Query Mutation for creating new request
    const createRequestMutation = useMutation({
        mutationFn: async (requestData) => {
            const response = await axiosSecure.post("/requests-from-course-teacher", requestData);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['courseTeacherRequests', user?.email]);
            showAlert.success("Success!", "Request sent to course teacher successfully!");
            resetForm();
        },
        onError: (error) => {
            console.error("Error sending request:", error);
            showAlert.error("Error", "Failed to send the request to the teacher. Please try again.");
        },
        onSettled: () => {
            setSubmitting(false);
        }
    });

    // Reset form function
    const resetForm = () => {
        setStudentId("");
        setSelectedTeacher("");
        setSelectedCourse("");
        setSelectedSemester("");
        setRequestReason("");
        setRequestTitle("");
        setRequestDetails("");
        setIsStudentIdFocused(false);
        setIsTeacherDropdownOpen(false);
        setIsCourseDropdownOpen(false);
        setIsSemesterDropdownOpen(false);
        setIsReasonDropdownOpen(false);
        setIsTitleDropdownOpen(false);
        setIsSemesterManuallySelected(false);
        setCourseTeachers([]);
        setTeacherCourses([]);
    };

    // Get sorted dropdown options with selected item first
    const getSortedReasons = () => {
        if (!requestReason) return requestReasons;
        return [
            requestReason,
            ...requestReasons.filter(reason => reason !== requestReason)
        ];
    };

    const getSortedTitles = () => {
        if (!requestTitle) return requestTitles;
        return [
            requestTitle,
            ...requestTitles.filter(title => title !== requestTitle)
        ];
    };

    const getSortedCourses = () => {
        if (!selectedCourse) return teacherCourses;
        const selectedCourseData = teacherCourses.find(c => c.cId === selectedCourse);
        const otherCourses = teacherCourses.filter(c => c.cId !== selectedCourse);
        return selectedCourseData ? [selectedCourseData, ...otherCourses] : teacherCourses;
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
        fetchStudents();
    }, [axiosSecure]);

    // Filter students when semester changes
    useEffect(() => {
        if (selectedSemester) {
            const filtered = students.filter(student =>
                student.semester === selectedSemester
            );
            setFilteredStudents(filtered);

            if (studentId && studentData && studentData.semester !== selectedSemester) {
                setStudentId("");
                setStudentName("");
                setStudentData(null);
                setCourseTeachers([]);
                setSelectedTeacher("");
                setSelectedCourse("");
                setTeacherCourses([]);
                setRequestReason("");
                setRequestTitle("");
                setRequestDetails("");
            }
        } else {
            setFilteredStudents(students);
        }
    }, [selectedSemester, students]);

    // Handle student ID changes - Only show teachers that match logged-in user
    useEffect(() => {
        if (studentId && filteredStudents.length > 0) {
            setSearchingStudent(true);
            const foundStudent = filteredStudents.find(student =>
                student.role === "student" &&
                student.user_id === studentId
            );

            const timer = setTimeout(() => {
                if (foundStudent) {
                    const firstName = foundStudent.first_name || '';
                    const lastName = foundStudent.last_name || '';
                    const fullName = [firstName, lastName].filter(name => name && name.trim()).join(' ').trim();

                    setStudentName(fullName || "Not found");
                    setStudentData(foundStudent);

                    const teachersForStudent = getCourseTeachersByStudentId(studentId);
                    const loggedInUserId = user?.user_id;
                    const filteredTeachers = teachersForStudent.filter(teacher =>
                        teacher.user_id === loggedInUserId
                    );

                    setCourseTeachers(filteredTeachers);

                    if (filteredTeachers.length === 1) {
                        setSelectedTeacher(filteredTeachers[0].user_id);
                        const courses = getCoursesByTeacherAndStudent(filteredTeachers[0].user_id, studentId);
                        setTeacherCourses(courses);
                        if (courses.length === 1) {
                            setSelectedCourse(courses[0].cId);
                        }
                    } else {
                        setSelectedTeacher("");
                        setSelectedCourse("");
                        setTeacherCourses([]);
                    }

                    if (foundStudent.semester && !selectedSemester && !isSemesterManuallySelected) {
                        setSelectedSemester(foundStudent.semester);
                    }
                } else {
                    setStudentName("Not found");
                    setStudentData(null);
                    setCourseTeachers([]);
                    setSelectedTeacher("");
                    setSelectedCourse("");
                    setTeacherCourses([]);
                    setRequestReason("");
                    setRequestTitle("");
                    setRequestDetails("");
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
            setCourseTeachers([]);
            setSelectedTeacher("");
            setSelectedCourse("");
            setTeacherCourses([]);
            setRequestReason("");
            setRequestTitle("");
            setRequestDetails("");
            setSearchingStudent(false);
            if (selectedSemester && !isSemesterManuallySelected) {
                setSelectedSemester("");
            }
        }
    }, [studentId, filteredStudents, selectedSemester, isSemesterManuallySelected, user?.user_id]);

    // Handle teacher selection
    useEffect(() => {
        if (selectedTeacher && studentId) {
            const courses = getCoursesByTeacherAndStudent(selectedTeacher, studentId);
            setTeacherCourses(courses);
            if (courses.length === 1) {
                setSelectedCourse(courses[0].cId);
            } else {
                setSelectedCourse("");
            }
            setRequestReason("");
            setRequestTitle("");
            setRequestDetails("");
        } else {
            setTeacherCourses([]);
            setSelectedCourse("");
            setRequestReason("");
            setRequestTitle("");
            setRequestDetails("");
        }
    }, [selectedTeacher, studentId]);

    // Clear request fields when course changes
    useEffect(() => {
        if (selectedCourse) {
            setRequestReason("");
            setRequestTitle("");
            setRequestDetails("");
        }
    }, [selectedCourse]);

    const handleCourseSelect = (courseId) => {
        setSelectedCourse(courseId);
        setIsCourseDropdownOpen(false);
    };

    const handleReasonSelect = (reason) => {
        setRequestReason(reason);
        setIsReasonDropdownOpen(false);
    };

    const handleTitleSelect = (title) => {
        setRequestTitle(title);
        setIsTitleDropdownOpen(false);
    };

    const hasInput = studentId || selectedTeacher || requestReason || requestTitle || requestDetails || submitting;

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (selectedSemester && studentData && studentData.semester !== selectedSemester) {
            showAlert.warning("Validation Error", "The selected student doesn't belong to the selected semester");
            return;
        }

        if (!studentId || !selectedTeacher || !selectedSemester || !requestReason || !requestTitle || !requestDetails) {
            showAlert.warning("Incomplete Form", "Please fill all required fields");
            return;
        }

        if (teacherCourses.length > 1 && !selectedCourse) {
            showAlert.warning("Course Selection Required", "Please select a specific course for this teacher");
            return;
        }

        try {
            setSubmitting(true);
            showAlert.loading();

            const selectedTeacherData = courseTeachers.find(t => t.user_id === selectedTeacher);
            const selectedCourseData = teacherCourses.find(c => c.cId === selectedCourse);

            const requestData = {
                student_id: studentData?.user_id,
                student_name: studentName,
                student_email: studentData?.email,
                semester: selectedSemester,
                teacher_id: selectedTeacher,
                teacher_name: `${selectedTeacherData.first_name} ${selectedTeacherData.last_name}`,
                teacher_email: selectedTeacherData.email,
                course_code: selectedCourseData?.courseCode || teacherCourses[0]?.courseCode,
                course_title: selectedCourseData?.courseTitle || teacherCourses[0]?.courseTitle,
                request_reason: requestReason,
                request_title: requestTitle,
                request_details: requestDetails,
                submitted_by_user_id: studentData?.mentor_id,
                submitted_by_name: studentData?.mentor_name,
                submitted_by_email: studentData?.mentor_email,
                submitted_by_designation: studentData?.mentor_designation,
                submitted_by_department: studentData?.mentor_department,
                status: "pending"
            };

            createRequestMutation.mutate(requestData);

        } catch (err) {
            console.error("Error send the request:", err);
            showAlert.error("Error", "Failed to send the request to the teacher. Please try again.");
            setSubmitting(false);
        }
    };

    const handleCancel = () => {
        resetForm();
        setError(null);
        toast.success("Requests Course Teacher Canceled", {
            icon: <FiX className="text-red-600 text-lg" />
        });
    };

    const handleViewAllRequests = () => {
        navigate("/course-teacher/request-to-mentor/all-requests-list");
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="pt-16 pb-8 min-h-screen">
            <Helmet>
                <title>Course Teacher Request to Mentor | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Course Teacher Request to Mentor
            </h2>

            <div className="px-3 lg:px-4">
                {/* Stats Cards */}
                <div className="container mx-auto grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
                    <div className="bg-gradient-to-b from-teal-900 to-gray-950 text-white rounded-lg drop-shadow p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-semibold">Total Requests</p>
                                <p className="text-2xl font-bold">{requestsData.length}</p>
                            </div>
                            <div className="bg-teal-100 p-3 rounded-full">
                                <FiBook className="h-6 w-6 text-teal-600" />
                            </div>
                        </div>
                    </div>
                    <div className="bg-gradient-to-b from-yellow-900 to-gray-950 text-white rounded-lg drop-shadow p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-semibold">Pending</p>
                                <p className="text-2xl font-bold">
                                    {requestsData.filter(req => req.status === 'pending').length}
                                </p>
                            </div>
                            <div className="bg-yellow-100 p-3 rounded-full">
                                <FiAlertTriangle className="h-6 w-6 text-yellow-600" />
                            </div>
                        </div>
                    </div>
                    <div className="bg-gradient-to-b from-green-900 to-gray-950 text-white rounded-lg drop-shadow p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-semibold">Accepted</p>
                                <p className="text-2xl font-bold">
                                    {requestsData.filter(req => req.status === 'accepted').length}
                                </p>
                            </div>
                            <div className="bg-green-100 p-3 rounded-full">
                                <FiUser className="h-6 w-6 text-green-600" />
                            </div>
                        </div>
                    </div>
                    <div className="bg-gradient-to-b from-red-900 to-gray-950 text-white rounded-lg drop-shadow p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-semibold">Rejected</p>
                                <p className="text-2xl font-bold">
                                    {requestsData.filter(req => req.status === 'rejected').length}
                                </p>
                            </div>
                            <div className="bg-red-100 p-3 rounded-full">
                                <FiMessageSquare className="h-6 w-6 text-red-600" />
                            </div>
                        </div>
                    </div>
                    <div className="bg-gradient-to-b from-indigo-900 to-gray-950 text-white rounded-lg drop-shadow p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-semibold">Completed</p>
                                <p className="text-2xl font-bold">
                                    {requestsData.filter(req => req.status === 'completed').length}
                                </p>
                            </div>
                            <div className="bg-blue-100 p-3 rounded-full">
                                <FiMessageSquare className="h-6 w-6 text-blue-600" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className='grid grid-cols-1 lg:grid-cols-1 gap-5'>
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
                            className="bg-white/90 backdrop-blur-sm p-4 md:p-6 rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30"
                        >
                            {/* Form Title */}
                            <h3 className="text-lg md:text-xl font-bold text-teal-900 mb-5 flex items-center">
                                <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
                                    <FiBook className="text-teal-600" />
                                </span>
                                Request to Mentor Form
                            </h3>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-10 mb-8">
                                {/* Student ID */}
                                <div className="lg:col-span-1">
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
                                            className="mt-4 md:mt-8 bg-teal-50 p-4 rounded-lg border border-teal-100 shadow-md italic"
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
                                            className={`mt-4 md:mt-8 p-4 rounded-lg border customized-shadow ${studentData ? 'bg-teal-50 border-teal-200' : 'bg-red-50 border-red-200 italic'
                                                }`}
                                        >
                                            {studentData ? (
                                                <>
                                                    <div className="mb-3 pb-2 border-b border-teal-500 italic">
                                                        <h4 className="font-bold text-teal-800 flex justify-center items-center">
                                                            <FiUser className="text-2xl text-teal-600 mr-2 bg-teal-100/90 p-1 rounded-md backdrop-blur-sm" />
                                                            Student Information
                                                        </h4>
                                                    </div>
                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm md:text-base font-medium italic">
                                                        <div>
                                                            <p>Name</p>
                                                            <p className="text-teal-800 font-semibold">{studentName}</p>
                                                        </div>
                                                        <div>
                                                            <p>Current Semester</p>
                                                            <p className={`font-semibold ${studentData?.semester ? "text-teal-800" : "text-red-600"}`}>
                                                                {studentData?.semester || "Not found"}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <p>Email</p>
                                                            <p className={`font-semibold ${studentData?.email ? "text-teal-800" : "text-red-600"}`}>
                                                                {studentData?.email || "Not found"}
                                                            </p>
                                                        </div>

                                                        <div className="md:col-span-3">
                                                            <p className="">Course Teacher</p>
                                                            <div className="text-orange-600">
                                                                <span className="font-semibold">
                                                                    {user?.first_name} {user?.last_name} ({user?.user_id})
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="md:col-span-3">
                                                            <p>Department</p>
                                                            <p className={`font-semibold whitespace-normal truncate ${studentData?.department ? "text-teal-800" : "text-red-600"}`}>
                                                                {studentData?.department || "Not found"}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    {courseTeachers.length > 0 && (
                                                        <div className="mt-4 p-3 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg">
                                                            <div className="flex items-center gap-1.5 mb-1">
                                                                <FiBook className="h-3.5 w-3.5" />
                                                                <span className="text-[0.9rem] font-semibold">Found {courseTeachers.length} course(s) taught by you</span>
                                                            </div>
                                                            <p className="text-sm">
                                                                {courseTeachers.length === 1
                                                                    ? "This student is enrolled in one of your courses."
                                                                    : "This student is enrolled in multiple courses taught by you."
                                                                }
                                                            </p>
                                                        </div>
                                                    )}

                                                    {courseTeachers.length === 0 && studentData && (
                                                        <div className="mt-4 p-3 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg">
                                                            <div className="flex items-center gap-1.5">
                                                                <FiAlertTriangle className="h-4 w-4 flex-shrink-0" />
                                                                <span className="text-[0.9rem] font-semibold">No Courses Found</span>
                                                            </div>
                                                            <p className="text-sm mt-1">
                                                                This student is not enrolled in any courses taught by you for the current semester.
                                                            </p>
                                                        </div>
                                                    )}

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

                                <div className="lg:col-span-2 space-y-5">
                                    {selectedTeacher && teacherCourses.length > 0 && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: "auto" }}
                                            transition={{ duration: 0.3 }}
                                        >
                                            <label className="block font-medium mb-2 ml-1">
                                                Select Course {teacherCourses.length > 1 && <span className="text-red-500">*</span>}
                                            </label>
                                            <div className="relative">
                                                <button
                                                    type="button"
                                                    onClick={() => setIsCourseDropdownOpen(!isCourseDropdownOpen)}
                                                    className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                                >
                                                    <div className="flex items-center flex-1 min-w-0">
                                                        <div className="absolute top-2 left-3">
                                                            <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                                        </div>
                                                        <span className={`truncate pl-12 capitalize text-sm md:text-base ${selectedCourse ? "" : "text-gray-700"}`}>
                                                            {selectedCourse
                                                                ? `${teacherCourses.find(c => c.cId === selectedCourse)?.courseCode} - ${teacherCourses.find(c => c.cId === selectedCourse)?.courseTitle}`
                                                                : teacherCourses.length === 1
                                                                    ? "Only one course available"
                                                                    : "Select Course"}
                                                        </span>
                                                    </div>
                                                    {teacherCourses.length > 1 && (
                                                        <FiChevronDown
                                                            className={`h-6 w-6 flex-shrink-0 transition-transform text-gray-600 ${isCourseDropdownOpen ? "rotate-180" : ""}`}
                                                        />
                                                    )}
                                                </button>

                                                {teacherCourses.length > 1 && (
                                                    <AnimatePresence>
                                                        {isCourseDropdownOpen && (
                                                            <motion.div
                                                                initial={{ opacity: 0, y: 10 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: 10 }}
                                                                transition={{ duration: 0.2, ease: "easeOut" }}
                                                                className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-60 overflow-auto">
                                                                {getSortedCourses().map((course) => (
                                                                    <div
                                                                        key={course.cId}
                                                                        onClick={() => handleCourseSelect(course.cId)}
                                                                        className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${selectedCourse === course.cId ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-900 font-semibold' : ''}`}
                                                                    >
                                                                        <div className="flex justify-between items-center">
                                                                            <div className="flex-1 min-w-0">
                                                                                <div className="text-sm md:text-base font-medium">
                                                                                    {course.courseCode} - {course.courseTitle}
                                                                                </div>
                                                                            </div>
                                                                            {selectedCourse === course.cId && (
                                                                                <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] ml-2 flex-shrink-0">
                                                                                    <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                )}
                                            </div>
                                            {teacherCourses.length > 1 && (
                                                <p className="text-xs text-indigo-600 font-medium mt-2 ml-1">
                                                    You teach multiple courses for this student. Please select the specific course.
                                                </p>
                                            )}
                                        </motion.div>
                                    )}

                                    {selectedCourse && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: "auto" }}
                                            transition={{ duration: 0.3 }}
                                        >
                                            <label className="block font-medium mb-2 ml-1">
                                                Request Reason <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <button
                                                    type="button"
                                                    onClick={() => setIsReasonDropdownOpen(!isReasonDropdownOpen)}
                                                    className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                                >
                                                    <div className="flex items-center flex-1 min-w-0">
                                                        <div className="absolute top-2 left-3">
                                                            <FiFileText className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                                        </div>
                                                        <span
                                                            className={`truncate pl-12 capitalize text-sm md:text-base ${requestReason ? "" : "text-gray-700"
                                                                }`}
                                                        >
                                                            {requestReason || "Select Request Reason"}
                                                        </span>
                                                    </div>

                                                    <FiChevronDown
                                                        className={`h-6 w-6 flex-shrink-0 transition-transform text-gray-600 ${isReasonDropdownOpen ? "rotate-180" : ""
                                                            }`}
                                                    />
                                                </button>

                                                <AnimatePresence>
                                                    {isReasonDropdownOpen && (
                                                        <motion.div
                                                            initial={{ opacity: 0, y: 10 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: 10 }}
                                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                                            className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-60 overflow-auto">
                                                            {getSortedReasons().map((reason) => (
                                                                <div
                                                                    key={reason}
                                                                    onClick={() => handleReasonSelect(reason)}
                                                                    className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${requestReason === reason ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-900 font-semibold' : ''}`}
                                                                >
                                                                    <div className="flex justify-between items-center">
                                                                        <span className="text-sm md:text-base font-medium">{reason}</span>
                                                                        {requestReason === reason && (
                                                                            <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] ml-2 flex-shrink-0">
                                                                                <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        </motion.div>
                                    )}

                                    {requestReason && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: "auto" }}
                                            transition={{ duration: 0.3 }}
                                        >
                                            <label className="block font-medium mb-2 ml-1">
                                                Request Title <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <button
                                                    type="button"
                                                    onClick={() => setIsTitleDropdownOpen(!isTitleDropdownOpen)}
                                                    className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                                >
                                                    <div className="flex items-center flex-1 min-w-0">
                                                        <div className="absolute top-2 left-3">
                                                            <FiFileText className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                                        </div>
                                                        <span
                                                            className={`truncate pl-12 capitalize text-sm md:text-base ${requestTitle ? "" : "text-gray-700"
                                                                }`}
                                                        >
                                                            {requestTitle || "Select Request Title"}
                                                        </span>
                                                    </div>

                                                    <FiChevronDown
                                                        className={`h-6 w-6 flex-shrink-0 transition-transform text-gray-600 ${isTitleDropdownOpen ? "rotate-180" : ""
                                                            }`}
                                                    />
                                                </button>

                                                <AnimatePresence>
                                                    {isTitleDropdownOpen && (
                                                        <motion.div
                                                            initial={{ opacity: 0, y: 10 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: 10 }}
                                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                                            className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-60 overflow-auto">
                                                            {getSortedTitles().map((title) => (
                                                                <div
                                                                    key={title}
                                                                    onClick={() => handleTitleSelect(title)}
                                                                    className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${requestTitle === title ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-900 font-semibold' : ''}`}
                                                                >
                                                                    <div className="flex justify-between items-center">
                                                                        <span className="text-sm md:text-base font-medium">{title}</span>
                                                                        {requestTitle === title && (
                                                                            <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] ml-2 flex-shrink-0">
                                                                                <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        </motion.div>
                                    )}

                                    {requestTitle && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: "auto" }}
                                            transition={{ duration: 0.3 }}
                                        >
                                            <label className="block font-medium mb-2 ml-1">
                                                Request Details <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <div className="absolute top-2 left-3">
                                                    <FiFileText className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                                </div>
                                                <textarea
                                                    value={requestDetails}
                                                    onChange={(e) => setRequestDetails(e.target.value)}
                                                    rows="5"
                                                    className="block w-full pl-[3.75rem] pr-3 py-3 rounded-lg text-sm md:text-base placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] resize-none"
                                                    placeholder="Enter detailed description of your request..."
                                                />
                                            </div>
                                            <p className="text-xs mt-2 ml-1">
                                                Please provide specific details about your request to help the teacher understand your needs.
                                            </p>
                                        </motion.div>
                                    )}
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
                                        !requestReason ||
                                        !requestTitle ||
                                        !requestDetails ||
                                        submitting ||
                                        (studentId && !studentData) ||
                                        (teacherCourses.length > 1 && !selectedCourse)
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

                        {/* View All Requests Button */}
                        <div className="flex justify-end mt-10">
                            <motion.button
                                onClick={handleViewAllRequests}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                className="relative px-4 py-2 bg-white text-teal-700 hover:bg-gradient-to-b from-teal-700 to-teal-950 hover:text-white font-medium rounded-lg shadow-lg flex items-center border border-teal-500"
                            >
                                <FiClock className="mr-2" />
                                View All Requests
                                {(totalAcceptedCourseTeacherRequestsCount || 0) + (totalRejectedCourseTeacherRequestsCount || 0) > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5">
                                        <div className="w-4 h-4 bg-gradient-to-r from-red-500 to-red-600 rounded-full shadow-lg"></div>
                                        <div className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-gradient-to-r from-red-400 to-red-500 rounded-full opacity-75 animate-ping"></div>
                                    </span>
                                )}
                            </motion.button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RTCourseTeacher;
