import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { FiX, FiUser, FiBook, FiSend, FiChevronDown, FiAlertTriangle, FiFileText, FiMessageSquare } from "react-icons/fi";
import { FaSearch, FaTimes, FaTimesCircle } from "react-icons/fa";
import { GiCheckMark } from "react-icons/gi";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { Helmet } from "react-helmet-async";
import { format } from "date-fns";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import useCourseTeachers from "../../../Hooks/useCourseTeachers";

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
    const queryClient = useQueryClient();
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
    const [searchTerm, setSearchTerm] = useState("");
    const [teacherCourses, setTeacherCourses] = useState([]);
    const [expandedRow, setExpandedRow] = useState(null);

    // React Query for fetching requests
    const { data: requestsData = [], isLoading: requestsLoading, error: requestsError, refetch } = useQuery({
        queryKey: ['courseTeacherRequests', user?.email],
        queryFn: async () => {
            if (!user?.email) return [];
            const response = await axiosSecure.get(`/requests-from-course-teacher/${user.email}`);
            return response.data;
        },
        enabled: !!user?.email,
    });

    // React Query Mutation for creating new request
    const createRequestMutation = useMutation({
        mutationFn: async (requestData) => {
            const response = await axiosSecure.post("/requests-from-course-teacher", requestData);
            return response.data;
        },
        onSuccess: () => {
            // Invalidate and refetch requests data
            queryClient.invalidateQueries(['courseTeacherRequests', user?.email]);
            showAlert.success("Success!", "Request sent to course teacher successfully!");

            // Reset form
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

    // React Query Mutation for updating request status on expand
    const expandRequestMutation = useMutation({
        mutationFn: async (requestData) => {
            const response = await axiosSecure.patch(`/requests-from-course-teacher/${requestData.requestId}/expand`, {
                status: requestData.status
            });
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['courseTeacherRequests', user?.email]);
        },
        onError: (error) => {
            console.error("Error updating request on expand:", error);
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

    const getSortedTeachers = () => {
        if (!selectedTeacher) return courseTeachers;
        const selectedTeacherData = courseTeachers.find(t => t.user_id === selectedTeacher);
        const otherTeachers = courseTeachers.filter(t => t.user_id !== selectedTeacher);
        return selectedTeacherData ? [selectedTeacherData, ...otherTeachers] : courseTeachers;
    };

    const getSortedCourses = () => {
        if (!selectedCourse) return teacherCourses;
        const selectedCourseData = teacherCourses.find(c => c.cId === selectedCourse);
        const otherCourses = teacherCourses.filter(c => c.cId !== selectedCourse);
        return selectedCourseData ? [selectedCourseData, ...otherCourses] : teacherCourses;
    };

    // Filter requests based on search term
    const filteredRequests = requestsData.filter(request =>
        request.student_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.request_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.teacher_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.course_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.request_reason?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Get status badge color
    const getStatusBadge = (status) => {
        const statusConfig = {
            pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Pending' },
            accepted: { color: 'bg-green-100 text-green-800 border-green-200', label: 'Accepted & Responded' },
            rejected: { color: 'bg-red-100 text-red-800 border-red-200', label: 'Rejected' },
            completed: { color: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Completed' }
        };

        const config = statusConfig[status] || statusConfig.pending;
        return (
            <span className={`px-2 py-1 rounded-full text-xs font-medium border ${config.color}`}>
                {config.label}
            </span>
        );
    };

    const toggleRowExpansion = (id) => {
        if (expandedRow !== id) {
            const requestToExpand = requestsData.find(request => request.id === id);

            if (requestToExpand) {
                // Only update status if current status is 'accepted' and not already 'completed'
                if (requestToExpand.status === 'accepted' && requestToExpand.status !== 'completed') {
                    expandRequestMutation.mutate({
                        requestId: id,
                        status: 'completed'
                    });
                }
                // For rejected status, send status as 'rejected' to indicate we only want to update received_date
                else if (requestToExpand.status === 'rejected' && !requestToExpand.received_date) {
                    expandRequestMutation.mutate({
                        requestId: id,
                        status: 'rejected'
                    });
                }
            }
        }
        setExpandedRow(expandedRow === id ? null : id);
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

            // If current studentId doesn't belong to selected semester, clear it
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

                    // Get course teachers for this student
                    const teachersForStudent = getCourseTeachersByStudentId(studentId);
                    setCourseTeachers(teachersForStudent);

                    // Auto-select if only one teacher exists
                    if (teachersForStudent.length === 1) {
                        setSelectedTeacher(teachersForStudent[0].user_id);
                        const courses = getCoursesByTeacherAndStudent(teachersForStudent[0].user_id, studentId);
                        setTeacherCourses(courses);
                        // Auto-select if only one course exists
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
            setCourseTeachers([]);
            setSelectedTeacher("");
            setSelectedCourse("");
            setTeacherCourses([]);
            setRequestReason("");
            setRequestTitle("");
            setRequestDetails("");
            setSearchingStudent(false);
            // Clear semester only if it was auto-filled (not manually selected)
            if (selectedSemester && !isSemesterManuallySelected) {
                setSelectedSemester("");
            }
        }
    }, [studentId, filteredStudents, selectedSemester, isSemesterManuallySelected]);

    // Handle teacher selection
    useEffect(() => {
        if (selectedTeacher && studentId) {
            const courses = getCoursesByTeacherAndStudent(selectedTeacher, studentId);
            setTeacherCourses(courses);
            // Auto-select if only one course exists
            if (courses.length === 1) {
                setSelectedCourse(courses[0].cId);
            } else {
                setSelectedCourse("");
            }
            // Clear request fields when teacher changes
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

    const handleTeacherSelect = (teacherId) => {
        setSelectedTeacher(teacherId);
        setIsTeacherDropdownOpen(false);
    };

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

        // Additional validation to check if student belongs to selected semester
        if (selectedSemester && studentData && studentData.semester !== selectedSemester) {
            showAlert.warning("Validation Error", "The selected student doesn't belong to the selected semester");
            return;
        }

        if (!studentId || !selectedTeacher || !selectedSemester || !requestReason || !requestTitle || !requestDetails) {
            showAlert.warning("Incomplete Form", "Please fill all required fields");
            return;
        }

        // Additional validation for course selection if teacher has multiple courses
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
                submitted_by_user_id: user?.user_id,
                submitted_by_name: `${user?.first_name} ${user?.last_name}`,
                submitted_by_email: user?.email,
                submitted_by_designation: user?.designation,
                submitted_by_department: user?.department,
                status: "pending"
            };

            // Use mutation to submit request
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
            icon: <FaTimesCircle className="text-red-600 text-lg" />
        });
    };

    return (
        <div className="pt-16 pb-8 min-h-screen">
            <Helmet>
                <title>Course Teacher Request to Mentor | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Course Teacher Request
            </h2>

            <div className="px-3 lg:px-4">
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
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

                <div className='grid grid-cols-1 lg:grid-cols-4 gap-5'>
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
                                Requests To Mentor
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

                                                    {/* Course Teachers Information */}
                                                    {courseTeachers.length > 0 && (
                                                        <div className="mt-4 p-3 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg">
                                                            <div className="flex items-center gap-1.5 mb-1">
                                                                <FiBook className="h-3.5 w-3.5" />
                                                                <span className="text-[0.9rem] font-semibold">Found {courseTeachers.length} course teacher(s)</span>
                                                            </div>
                                                            <p className="text-sm">
                                                                {courseTeachers.length === 1
                                                                    ? "This student has one course teacher."
                                                                    : "This student has multiple course teachers. Please select one."
                                                                }
                                                            </p>
                                                        </div>
                                                    )}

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

                                {/* Course Teacher Selection */}
                                {studentData && courseTeachers.length === 0 && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        transition={{ duration: 0.3 }}
                                        className="p-4 bg-amber-50 border border-amber-200 rounded-lg"
                                    >
                                        <div className="flex flex-col items-center text-amber-700 text-center font-medium">
                                            <div className="flex items-center gap-2">
                                                <FiAlertTriangle className="h-4 w-4 flex-shrink-0" />
                                                <p>No Course Teachers Found</p>
                                            </div>
                                            <div>
                                                <p className="text-sm mt-1">
                                                    This student is not enrolled in any courses for the current semester or no course teachers are assigned.
                                                </p>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                {/* Course Teacher Selection */}
                                {courseTeachers.length > 0 && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        <label className="block font-medium mb-2 ml-1">
                                            Select Course Teacher <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() => setIsTeacherDropdownOpen(!isTeacherDropdownOpen)}
                                                className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                            >
                                                <div className="flex items-center flex-1 min-w-0">
                                                    <div className="absolute top-2 left-3">
                                                        <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                                    </div>

                                                    <span
                                                        className={`truncate pl-12 capitalize text-sm md:text-base ${selectedTeacher ? "" : "text-gray-700"}`}
                                                    >
                                                        {selectedTeacher ? (
                                                            <>
                                                                <span className="hidden sm:inline">
                                                                    {courseTeachers.find(t => t.user_id === selectedTeacher)?.first_name}{" "}
                                                                </span>
                                                                <span className="md:hidden">
                                                                    {courseTeachers.find(t => t.user_id === selectedTeacher)?.first_name}{" "}
                                                                </span>
                                                                {courseTeachers.find(t => t.user_id === selectedTeacher)?.last_name}
                                                                <span className="hidden sm:inline"> ({selectedTeacher})</span>
                                                            </>
                                                        ) : (
                                                            "Select Course Teacher"
                                                        )}
                                                    </span>
                                                </div>

                                                <FiChevronDown
                                                    className={`h-6 w-6 flex-shrink-0 transition-transform text-gray-600 ${isTeacherDropdownOpen ? "rotate-180" : ""
                                                        }`}
                                                />
                                            </button>

                                            <AnimatePresence>
                                                {isTeacherDropdownOpen && (
                                                    <motion.div
                                                        initial={{ opacity: 0, x: 10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        exit={{ opacity: 0, x: 10 }}
                                                        transition={{ duration: 0.2, ease: "easeOut" }}
                                                        className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-60 overflow-auto">
                                                        {getSortedTeachers().map((teacher) => (
                                                            <div
                                                                key={teacher.user_id}
                                                                onClick={() => handleTeacherSelect(teacher.user_id)}
                                                                className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${selectedTeacher === teacher.user_id ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-900 font-semibold' : ''}`}
                                                            >
                                                                <div className="flex justify-between items-center">
                                                                    <div className="flex-1 min-w-0">
                                                                        <div className="flex items-center">
                                                                            <span className="text-[0.9rem] font-semibold truncate">
                                                                                {teacher.first_name} {teacher.last_name} ({teacher.user_id})
                                                                            </span>
                                                                        </div>
                                                                        <div className="text-sm truncate">{teacher.email}</div>
                                                                        {teacher.courses && teacher.courses.length > 0 && (
                                                                            <div className="text-sm">
                                                                                Courses: <span className="font-medium">{teacher.courses.map(c => c.courseCode).join(', ')}</span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                    {selectedTeacher === teacher.user_id && (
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

                                {/* Course Selection */}
                                {selectedTeacher && teacherCourses.length === 0 && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        transition={{ duration: 0.3 }}
                                        className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg"
                                    >
                                        <div className="flex items-center text-amber-700">
                                            <FiAlertTriangle className="h-5 w-5 mr-3 flex-shrink-0" />
                                            <div>
                                                <p className="font-medium">No Courses Available</p>
                                                <p className="text-sm mt-1">
                                                    The selected teacher doesn't have any courses assigned for this student in the current semester.
                                                </p>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                {/* Course Selection */}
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
                                                            initial={{ opacity: 0, x: 10 }}
                                                            animate={{ opacity: 1, x: 0 }}
                                                            exit={{ opacity: 0, x: 10 }}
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
                                                                            <div className="text-sm font-medium">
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
                                                This teacher teaches multiple courses for this student. Please select the specific course.
                                            </p>
                                        )}
                                    </motion.div>
                                )}

                                {/* Request Reason Field */}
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
                                                        initial={{ opacity: 0, x: 10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        exit={{ opacity: 0, x: 10 }}
                                                        transition={{ duration: 0.2, ease: "easeOut" }}
                                                        className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-60 overflow-auto">
                                                        {getSortedReasons().map((reason) => (
                                                            <div
                                                                key={reason}
                                                                onClick={() => handleReasonSelect(reason)}
                                                                className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${requestReason === reason ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-900 font-semibold' : ''}`}
                                                            >
                                                                <div className="flex justify-between items-center">
                                                                    <span className="text-[0.9rem] font-medium">{reason}</span>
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

                                {/* Request Title Field */}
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
                                                        initial={{ opacity: 0, x: 10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        exit={{ opacity: 0, x: 10 }}
                                                        transition={{ duration: 0.2, ease: "easeOut" }}
                                                        className="absolute z-10 bottom-full mb-1 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-60 overflow-auto">
                                                        {getSortedTitles().map((title) => (
                                                            <div
                                                                key={title}
                                                                onClick={() => handleTitleSelect(title)}
                                                                className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${requestTitle === title ? 'bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-900 font-semibold' : ''}`}
                                                            >
                                                                <div className="flex justify-between items-center">
                                                                    <span className="text-[0.9rem] font-medium">{title}</span>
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

                                {/* Request Details Field */}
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
                    </div>

                    {/* Table Section */}
                    <div className="lg:col-span-3 bg-white rounded-xl shadow-lg border border-gray-200 p-4 self-start sticky top-20">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                            <div className="flex items-center gap-3">
                                <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
                                <h3 className="text-lg md:text-xl text-teal-800 font-bold">
                                    Course Teacher Requests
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
                                        placeholder="Search by ID or request title"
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

                        {requestsLoading ? (
                            <div className="flex justify-center items-center py-40">
                                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                            </div>
                        ) : requestsError ? (
                            <div className="text-center py-10 text-red-600">
                                <p>Error loading requests: {requestsError.message}</p>
                            </div>
                        ) : filteredRequests.length === 0 ? (
                            <div className="text-center py-5">
                                <svg className="mx-auto h-12 w-12 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                </svg>
                                <h4 className="mt-2 text-lg font-medium">
                                    {searchTerm
                                        ? "No requests match your search"
                                        : "No requests submitted yet"}
                                </h4>
                                <p className="mt-1">
                                    {searchTerm
                                        ? "Try adjusting your search"
                                        : "Submit a new request to get started"}
                                </p>
                                {searchTerm && (
                                    <button
                                        onClick={() => setSearchTerm("")}
                                        className="mt-4 px-4 py-2 bg-teal-800 text-white rounded-lg hover:bg-teal-700"
                                    >
                                        Clear Search
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <div className="max-h-[500px] overflow-y-auto">
                                    <table className="min-w-full text-sm border border-gray-200">
                                        <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
                                            <tr>
                                                <th className="px-6 py-3">SL</th>
                                                <th className="px-6 py-3">Student ID</th>
                                                <th className="px-6 py-3">Teacher</th>
                                                <th className="px-6 py-3">Course</th>
                                                <th className="px-6 py-3">Request Title</th>
                                                <th className="px-6 py-3">Status</th>
                                                <th className="px-6 py-3">Date</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                            {filteredRequests.map((request, index) => (
                                                <React.Fragment key={request.id}>
                                                    <tr
                                                        className={`cursor-pointer transition-colors duration-200 ${expandedRow === request.id
                                                            ? 'bg-teal-50'
                                                            : 'bg-white hover:bg-teal-50'
                                                            } ${(request.status === 'accepted' || (request.status === 'rejected' && request.received_date === null)) && expandedRow !== request.id ? 'border-l-4 border-red-600' : ''}`}
                                                        onClick={() => toggleRowExpansion(request.id)}
                                                    >
                                                        <td
                                                            className={`px-6 py-3 whitespace-nowrap ${expandedRow === request.id
                                                                ? 'border-l-4 border-teal-700'
                                                                : (request.status === 'accepted' || (request.status === 'rejected' && request.received_date === null))
                                                                    ? 'border-l-4 border-red-600'
                                                                    : ''
                                                                }`}
                                                        >
                                                            {index + 1}
                                                        </td>
                                                        <td className="px-6 py-3 text-teal-800 font-semibold whitespace-nowrap">{request.student_id}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap">
                                                            <span className="w-40 line-clamp-1">{request.teacher_name}</span>
                                                        </td>
                                                        <td className="px-6 py-3 whitespace-nowrap">
                                                            <span className="w-40 line-clamp-1">{request.course_code}</span>
                                                        </td>
                                                        <td className="px-6 py-3">
                                                            <span className="w-40 line-clamp-1">{request.request_title}</span>
                                                        </td>
                                                        <td className="px-6 py-3 whitespace-nowrap">
                                                            {getStatusBadge(request.status)}
                                                        </td>
                                                        <td className="px-6 py-3 whitespace-nowrap">
                                                            {format(new Date(request.created_at), 'MMMM d, yyyy')}
                                                        </td>
                                                    </tr>

                                                    {expandedRow === request.id && (
                                                        <tr className="bg-teal-50">
                                                            {/* Content for large screens */}
                                                            <td colSpan="7" className="px-3 py-3 border hidden md:table-cell">
                                                                <motion.div
                                                                    initial={{ opacity: 0, height: 0 }}
                                                                    animate={{ opacity: 1, height: 'auto' }}
                                                                    exit={{ opacity: 0, height: 0 }}
                                                                    transition={{ duration: 0.2 }}
                                                                    className="overflow-hidden"
                                                                >
                                                                    <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                                                            <div className="space-y-1.5">
                                                                                <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
                                                                                <p><span className="font-semibold">ID:</span> {request.student_id}</p>
                                                                                <p><span className="font-semibold">Name:</span> {request.student_name}</p>
                                                                                <p><span className="font-semibold">Email:</span> {request.student_email}</p>
                                                                                <p><span className="font-semibold">Semester:</span> {request.semester}</p>
                                                                                <p><span className="font-semibold">Department:</span> {request.student_department}</p>
                                                                            </div>
                                                                            <div className="space-y-1.5">
                                                                                <h4 className="font-bold text-teal-800 mb-1">Teacher Details:</h4>
                                                                                <p><span className="font-semibold">ID:</span> {request.teacher_id}</p>
                                                                                <p><span className="font-semibold">Name:</span> {request.teacher_name}</p>
                                                                                <p><span className="font-semibold">Email:</span> {request.teacher_email}</p>
                                                                                <p><span className="font-semibold">Course:</span> {request.course_code} - {request.course_title}</p>
                                                                            </div>
                                                                            <div className="space-y-1.5">
                                                                                <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
                                                                                <p><span className="font-semibold">Request Title:</span> {request.request_title}</p>
                                                                                <p><span className="font-semibold">Request Reason:</span> {request.request_reason}</p>
                                                                                <p><span className="font-semibold">Status:</span> {getStatusBadge(request.status)}</p>
                                                                                <p><span className="font-semibold">Submitted Date:</span> {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}</p>
                                                                                {request.received_date && (
                                                                                    <p><span className="font-semibold">Received Date:</span> {format(new Date(request.received_date), 'MMMM d, yyyy, h:mm a')}</p>
                                                                                )}
                                                                                <p><span className="font-semibold">Submitted By:</span> {request.submitted_by_name} ({request.submitted_by_designation})</p>
                                                                                <p className="mt-2"><span className="font-semibold">Request Details:</span></p>
                                                                                <p className="bg-teal-100 shadow p-2 rounded">{request.request_details}</p>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </motion.div>
                                                            </td>

                                                            {/* Content for small screens */}
                                                            <td colSpan="7" className="px-3 py-3 border table-cell sm:hidden">
                                                                <motion.div
                                                                    initial={{ opacity: 0, height: 0 }}
                                                                    animate={{ opacity: 1, height: 'auto' }}
                                                                    exit={{ opacity: 0, height: 0 }}
                                                                    transition={{ duration: 0.2 }}
                                                                    className="overflow-hidden"
                                                                >
                                                                    <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                        <div className="grid grid-cols-1 gap-4">
                                                                            <div className="space-y-1.5">
                                                                                <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
                                                                                <p><span className="font-semibold">ID:</span> {request.student_id}</p>
                                                                                <p><span className="font-semibold">Name:</span> {request.student_name}</p>
                                                                                <p><span className="font-semibold">Email:</span> {request.student_email}</p>
                                                                                <p><span className="font-semibold">Semester:</span> {request.semester}</p>
                                                                            </div>
                                                                            <div className="space-y-1.5">
                                                                                <h4 className="font-bold text-teal-800 mb-1">Teacher Details:</h4>
                                                                                <p><span className="font-semibold">Name:</span> {request.teacher_name}</p>
                                                                                <p><span className="font-semibold">Email:</span> {request.teacher_email}</p>
                                                                                <p><span className="font-semibold">Course:</span> {request.course_code}</p>
                                                                            </div>
                                                                            <div className="space-y-1.5">
                                                                                <h4 className="font-bold text-teal-800 mb-1">Request Details:</h4>
                                                                                <p><span className="font-semibold">Request Title:</span> {request.request_title}</p>
                                                                                <p><span className="font-semibold">Request Reason:</span> {request.request_reason}</p>
                                                                                <p><span className="font-semibold">Status:</span> {getStatusBadge(request.status)}</p>
                                                                                <p><span className="font-semibold">Submitted Date:</span> {format(new Date(request.created_at), 'MMMM d, yyyy, h:mm a')}</p>
                                                                                {request.received_date && (
                                                                                    <p><span className="font-semibold">Received Date:</span> {format(new Date(request.received_date), 'MMMM d, yyyy, h:mm a')}</p>
                                                                                )}
                                                                                <p className="mt-2"><span className="font-semibold">Details:</span></p>
                                                                                <p className="bg-teal-100 shadow p-2 rounded">{request.request_details}</p>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </motion.div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RTCourseTeacher;
