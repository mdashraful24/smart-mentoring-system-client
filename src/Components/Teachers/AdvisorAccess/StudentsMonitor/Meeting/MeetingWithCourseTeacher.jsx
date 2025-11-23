import { Helmet } from "react-helmet-async";
import { useParams } from "react-router-dom";
import { FiUser, FiBook, FiSend, FiChevronDown, FiFile, FiX } from "react-icons/fi";
import { FaSearch, FaTimes, FaPaperclip, FaEye, FaDownload } from "react-icons/fa";
import React, { useState, useRef, useEffect } from "react";
import { GiCheckMark } from "react-icons/gi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import useCourseTeachers from "../../../../../Hooks/useCourseTeachers";
import useAuth from "../../../../../Hooks/useAuth";
import { ArrowUpDown, ChevronLeft, ChevronRight, ChevronsUpDown, MoreHorizontal, X } from "lucide-react";

const MeetingWithCourseTeacher = () => {
    const { studentId } = useParams();
    const { user } = useAuth();
    const { getCourseTeachersByStudentId, getCoursesByTeacherAndStudent } = useCourseTeachers();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewFile, setPreviewFile] = useState(null);
    const fileInputRef = useRef(null);

    // Row expansion states
    const [expandedRow, setExpandedRow] = useState(null);
    const [isSmallScreen, setIsSmallScreen] = useState(false);
    const [isMediumScreen, setIsMediumScreen] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedMeeting, setSelectedMeeting] = useState(null);
    const tableContainerRef = useRef(null);
    const rowRefs = useRef({});

    const [selectedTeacher, setSelectedTeacher] = useState(null);
    const [selectedCourse, setSelectedCourse] = useState("");
    const [teacherCourses, setTeacherCourses] = useState([]);

    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(12);
    const [showDropdown, setShowDropdown] = useState(false);
    const dropdownRef = useRef(null);

    // Status filter state
    const [statusFilter, setStatusFilter] = useState('all');

    // Pagination configuration
    const dropdownOptions = [
        { value: 10, label: '10 rows', shortLabel: '10' },
        { value: 20, label: '20 rows', shortLabel: '20' },
        { value: 30, label: '30 rows', shortLabel: '30' },
        { value: 50, label: '50 rows', shortLabel: '50' }
    ];

    // Check screen size on mount and resize
    useEffect(() => {
        const checkScreenSize = () => {
            const width = window.innerWidth;
            setIsSmallScreen(width < 768);
            setIsMediumScreen(width >= 768 && width < 1024);
        };

        checkScreenSize();
        window.addEventListener('resize', checkScreenSize);

        return () => window.removeEventListener('resize', checkScreenSize);
    }, []);

    // Disable background scroll when any modal is open
    useEffect(() => {
        const isModalOpen = detailModalOpen || previewFile;

        if (isModalOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [detailModalOpen, previewFile]);

    // Scroll to expanded row within table container
    useEffect(() => {
        if (expandedRow && rowRefs.current[expandedRow] && tableContainerRef.current) {
            const rowElement = rowRefs.current[expandedRow];
            const container = tableContainerRef.current;

            setTimeout(() => {
                const rowTop = rowElement.offsetTop;
                const rowHeight = rowElement.offsetHeight;
                const containerHeight = container.clientHeight;

                // Calculate the position to ensure the entire expanded row is visible
                const targetScroll = rowTop - 20; // Small offset from top

                // Check if we need to scroll further to show the expanded content
                const expandedContentHeight = 300; // Approximate height of expanded content
                const totalRowHeight = rowHeight + expandedContentHeight;

                // If the expanded content would extend beyond the container, adjust scroll position
                if (rowTop + totalRowHeight > container.scrollTop + containerHeight) {
                    // Scroll so that the bottom of expanded content is visible
                    const adjustedScroll = rowTop + totalRowHeight - containerHeight + 20;
                    container.scrollTo({
                        top: adjustedScroll,
                        behavior: 'smooth'
                    });
                } else {
                    // Use normal scroll position
                    container.scrollTo({
                        top: targetScroll,
                        behavior: 'smooth'
                    });
                }
            }, 150); // Increased timeout to ensure DOM is updated
        }
    }, [expandedRow]);

    // React Hook Form initialization
    const {
        register,
        handleSubmit,
        setValue,
        watch,
        reset,
        formState: { errors },
    } = useForm({
        defaultValues: {
            reason: '',
            remarks: '',
            title: ''
        }
    });

    const [dropdownOpen, setDropdownOpen] = useState({
        reason: false,
        teacher: false,
        course: false
    });

    const dropdownRefs = {
        reason: useRef(null),
        teacher: useRef(null),
        course: useRef(null)
    };

    // Helper function to format names safely
    const formatName = (person) => {
        if (!person) return "Not found";

        const firstName = person.first_name || '';
        const lastName = person.last_name || '';

        // Filter out empty strings and join with space
        return [firstName, lastName]
            .filter(name => name && name.trim())
            .join(' ')
            .trim() || "Not found";
    };

    // Handle click outside dropdown
    useEffect(() => {
        const handleClickOutside = (event) => {
            Object.keys(dropdownRefs).forEach(key => {
                if (dropdownRefs[key].current && !dropdownRefs[key].current.contains(event.target)) {
                    setDropdownOpen(prev => ({ ...prev, [key]: false }));
                }
            });

            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Fetch student data using studentId from params
    const { data: studentData, isLoading: studentLoading } = useQuery({
        queryKey: ['studentData', studentId],
        queryFn: async () => {
            const response = await axiosSecure.get(`/users/by-user-id/${studentId}`);
            return response.data;
        },
        enabled: !!studentId
    });

    // Get course teachers for the student using the custom hook
    const courseTeachers = studentId ? getCourseTeachersByStudentId(studentId) : [];

    const reasonOptions = [
        "Course Consultation",
        "Academic Advice",
        "Research Collaboration",
        "Grade Discussion",
        "Course Material",
        "Other Academic Matter"
    ];

    // Handle teacher selection
    const handleTeacherSelect = (teacher) => {
        setSelectedTeacher(teacher);
        setDropdownOpen(prev => ({ ...prev, teacher: false }));

        // Get courses for the selected teacher and student
        if (studentId) {
            const courses = getCoursesByTeacherAndStudent(teacher.user_id, studentId);
            setTeacherCourses(courses);
            // Auto-select if only one course exists
            if (courses.length === 1) {
                setSelectedCourse(courses[0].cId);
            } else {
                setSelectedCourse("");
            }
        }
    };

    // Handle course selection
    const handleCourseSelect = (courseId) => {
        setSelectedCourse(courseId);
        setDropdownOpen(prev => ({ ...prev, course: false }));
    };

    // Handle file download
    const handleDownloadFile = async (meetingId, fileName) => {
        try {
            const response = await axiosSecure.get(
                `/course-teacher-meetings/${meetingId}/file`,
                {
                    responseType: 'blob'
                }
            );

            const blob = new Blob([response.data], {
                type: response.headers['content-type']
            });

            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName || 'meeting_attachment';
            document.body.appendChild(a);
            a.click();

            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Error downloading file:', error);
            Swal.fire({
                title: 'Download Failed!',
                text: 'Could not download the file. Please try again later.',
                icon: 'error',
                iconColor: '#d33',
                confirmButtonColor: '#d33',
                confirmButtonText: 'OK',
                backdrop: `
                        url("/images/confetti-teal.svg")
                        rgba(248,113,113,0.1)
                        no-repeat
                        center top
                    `,
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                                bg-red-600 text-white font-medium py-2 px-4 rounded-md
                                shadow-md hover:shadow-lg transition-all duration-300
                            `,
                }
            });
        }
    };

    // Fetch meetings data for the specific student
    const { data: meetings = [], isLoading: meetingsLoading, isError } = useQuery({
        queryKey: ['courseTeacherMeetings', studentId],
        queryFn: async () => {
            const response = await axiosSecure.get(`/course-teacher-meetings/student/${studentId}`);
            return response.data;
        },
        enabled: !!studentId,
        refetchOnWindowFocus: false,
    });

    // Filter meetings based on search term and status filter
    const filteredMeetings = meetings.filter(meeting => {
        const matchesSearch = searchTerm === "" ||
            meeting.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.teacher_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.course_code?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || meeting.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    // Calculate pagination values
    const totalItems = filteredMeetings.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentMeetings = filteredMeetings.slice(indexOfFirstItem, indexOfLastItem);

    // Handle page change
    const handlePageChange = (pageNumber) => {
        if (pageNumber < 1 || pageNumber > totalPages || pageNumber === '...') return;
        setCurrentPage(pageNumber);
    };

    // Handle items per page change
    const handleItemsPerPageChange = (value) => {
        setItemsPerPage(value);
        setCurrentPage(1);
        setShowDropdown(false);
    };

    // Generate page numbers for pagination
    const getPageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            if (currentPage <= 3) {
                for (let i = 1; i <= 4; i++) {
                    pages.push(i);
                }
                pages.push('...');
                pages.push(totalPages);
            } else if (currentPage >= totalPages - 2) {
                pages.push(1);
                pages.push('...');
                for (let i = totalPages - 3; i <= totalPages; i++) {
                    pages.push(i);
                }
            } else {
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

    // Reset to first page when search term or status filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    // Handle status filter click
    const handleStatusFilterClick = () => {
        const statusOrder = ['all', 'pending', 'accepted'];
        const currentIndex = statusOrder.indexOf(statusFilter);
        const nextIndex = (currentIndex + 1) % statusOrder.length;
        setStatusFilter(statusOrder[nextIndex]);
    };

    // Handle dropdown selection
    const handleSelect = (field, value) => {
        setValue(field, value, { shouldValidate: true });
        setDropdownOpen(prev => ({ ...prev, [field]: false }));
    };

    // Toggle dropdown
    const toggleDropdown = (field) => {
        setDropdownOpen(prev => ({
            ...prev,
            [field]: !prev[field]
        }));
    };

    // Handle file selection
    const handleFileChange = (event) => {
        const file = event.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                Swal.fire({
                    title: 'File too large',
                    text: "Please select a file smaller than 5MB",
                    icon: 'warning',
                    iconColor: '#d97706',
                    confirmButtonText: 'OK',
                    backdrop: `
                            url("/images/confetti-teal.svg")
                            rgba(251,191,36,0.1)
                            no-repeat
                            center top
                        `,
                    customClass: {
                        popup: 'rounded-xl shadow-xl border border-white/30',
                        icon: 'scale-90 md:scale-100',
                        title: 'text-xl md:text-2xl font-bold text-amber-600',
                        htmlContainer: 'text-base',
                        confirmButton: `
                                    bg-amber-600 text-white font-medium py-2 px-4 rounded-md
                                    shadow-md hover:shadow-lg transition-all duration-300
                                `,
                    }
                });
                return;
            }
            setSelectedFile(file);
        }
    };

    // Remove selected file
    const removeFile = () => {
        setSelectedFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // Format file size
    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        const size = (bytes / Math.pow(k, i)).toFixed(1);
        return `${size} ${sizes[i]}`;
    };

    // Handle form cancel
    const handleFormCancel = () => {
        reset();
        setSelectedFile(null);
        setSelectedTeacher(null);
        setSelectedCourse("");
        setTeacherCourses([]);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // Form submission handler
    const onSubmit = async (data) => {
        if (!selectedTeacher) {
            Swal.fire({
                title: 'Teacher Required!',
                text: "Please select a teacher to schedule the meeting.",
                icon: 'warning',
                iconColor: '#d97706',
                confirmButtonText: 'OK',
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    title: 'text-xl md:text-2xl font-bold text-amber-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                            bg-amber-600 text-white font-medium py-2 px-4 rounded-md
                            shadow-md hover:shadow-lg transition-all duration-300
                        `,
                }
            });
            return;
        }

        // Additional validation for course selection if teacher has multiple courses
        if (teacherCourses.length > 1 && !selectedCourse) {
            Swal.fire({
                title: 'Course Selection Required!',
                text: "Please select a specific course for this teacher.",
                icon: 'warning',
                iconColor: '#d97706',
                confirmButtonText: 'OK',
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    title: 'text-xl md:text-2xl font-bold text-amber-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                            bg-amber-600 text-white font-medium py-2 px-4 rounded-md
                            shadow-md hover:shadow-lg transition-all duration-300
                        `,
                }
            });
            return;
        }

        if (!studentData) {
            Swal.fire({
                title: 'Student Data Missing!',
                text: "Student information not found. Please try again.",
                icon: 'error',
                iconColor: '#d33',
                confirmButtonText: 'OK',
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                            bg-red-600 text-white font-medium py-2 px-4 rounded-md
                            shadow-md hover:shadow-lg transition-all duration-300
                        `,
                }
            });
            return;
        }

        if (!user) {
            Swal.fire({
                title: 'User Not Logged In!',
                text: "Please log in to schedule a meeting.",
                icon: 'error',
                iconColor: '#d33',
                confirmButtonText: 'OK',
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                            bg-red-600 text-white font-medium py-2 px-4 rounded-md
                            shadow-md hover:shadow-lg transition-all duration-300
                        `,
                }
            });
            return;
        }

        setIsSubmitting(true);

        Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Scheduling<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
            html: 'Please wait while we schedule the meeting...',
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

        try {
            const formData = new FormData();
            formData.append('title', data.title);
            formData.append('reason', data.reason);
            formData.append('remarks', data.remarks);
            formData.append('teacherId', selectedTeacher.user_id);
            formData.append('teacherEmail', selectedTeacher.email);
            formData.append('teacherName', formatName(selectedTeacher));
            formData.append('teacherDesignation', selectedTeacher.designation || 'Teacher');
            formData.append('teacherDepartment', selectedTeacher.department || '');

            // Add course information if available
            const selectedCourseData = teacherCourses.find(c => c.cId === selectedCourse);
            if (selectedCourseData) {
                formData.append('courseCode', selectedCourseData.courseCode);
                formData.append('courseTitle', selectedCourseData.courseTitle);
            }

            // Add student information from studentData
            formData.append('studentId', studentId);
            formData.append('studentName', formatName(studentData));
            formData.append('studentEmail', studentData?.email || '');
            formData.append('studentPhone', studentData?.phone_number || '');
            formData.append('studentDepartment', studentData?.department || '');
            formData.append('studentSemester', studentData?.semester || '');

            // Add mentor information from useAuth (logged-in user)
            formData.append('mentor_id', user.user_id);
            formData.append('mentor_name', formatName(user));
            formData.append('mentor_email', user.email);
            formData.append('mentor_phone', user.phone_number || '');
            formData.append('mentor_designation', user.designation || 'Mentor');
            formData.append('mentor_department', user.department || '');

            if (selectedFile) {
                formData.append('file', selectedFile);
            }

            const response = await axiosSecure.post('/course-teacher-meetings', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            Swal.fire({
                title: "Success!",
                text: "Meeting scheduled successfully!",
                icon: "success",
                iconColor: '#0d9488',
                showConfirmButton: false,
                timer: 1500,
                backdrop: `
                        url("/images/confetti-teal.svg")
                        rgba(16,185,129,0.1)
                        no-repeat
                        center top
                    `,
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-teal-600',
                    htmlContainer: 'text-base',
                }
            });

            queryClient.invalidateQueries(['courseTeacherMeetings', studentId]);
            handleFormCancel();
        } catch (error) {
            console.error("Error scheduling meeting:", error);
            Swal.fire({
                title: 'Error!',
                text: error.response?.data?.error || "Failed to schedule meeting",
                icon: 'error',
                iconColor: '#d33',
                confirmButtonColor: '#d33',
                confirmButtonText: 'OK',
                backdrop: `
                        url("/images/confetti-teal.svg")
                        rgba(248,113,113,0.1)
                        no-repeat
                        center top
                    `,
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-600',
                    htmlContainer: 'text-base',
                    confirmButton: `
                                bg-red-600 text-white font-medium py-2 px-4 rounded-md
                                shadow-md hover:shadow-lg transition-all duration-300
                            `,
                }
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Watch form values for dropdown display
    const formValues = watch();

    // Row expansion function
    const toggleRowExpansion = (meeting, e) => {
        if (e.target.closest('.no-expand')) {
            return;
        }

        // On small and medium screens, open modal instead of expanding row
        if (isSmallScreen || isMediumScreen) {
            setSelectedMeeting(meeting);
            setDetailModalOpen(true);
            return;
        }

        // On larger screens, use the normal expand behavior
        const newExpandedRow = expandedRow === meeting.id ? null : meeting.id;
        setExpandedRow(newExpandedRow);
    };

    // Get sorted teachers with selected first
    const getSortedTeachers = () => {
        if (!selectedTeacher) return courseTeachers;
        const selectedTeacherData = courseTeachers.find(t => t.user_id === selectedTeacher.user_id);
        const otherTeachers = courseTeachers.filter(t => t.user_id !== selectedTeacher.user_id);
        return selectedTeacherData ? [selectedTeacherData, ...otherTeachers] : courseTeachers;
    };

    // Get sorted courses with selected first
    const getSortedCourses = () => {
        if (!selectedCourse) return teacherCourses;
        const selectedCourseData = teacherCourses.find(c => c.cId === selectedCourse);
        const otherCourses = teacherCourses.filter(c => c.cId !== selectedCourse);
        return selectedCourseData ? [selectedCourseData, ...otherCourses] : teacherCourses;
    };

    // Get sorted reasons with selected first
    const getSortedReasons = () => {
        const currentReason = formValues.reason;
        if (!currentReason) return reasonOptions;
        const selectedReason = reasonOptions.find(r => r === currentReason);
        const otherReasons = reasonOptions.filter(r => r !== currentReason);
        return selectedReason ? [selectedReason, ...otherReasons] : reasonOptions;
    };

    // Get status badge
    const getStatusBadge = (status) => {
        const statusConfig = {
            pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-400', label: 'Pending' },
            accepted: { color: 'bg-green-100 text-green-800 border-green-400', label: 'Accepted' },
            rejected: { color: 'bg-red-100 text-red-800 border-red-400', label: 'Rejected' },
            completed: { color: 'bg-blue-100 text-blue-800 border-blue-400', label: 'Completed' }
        };

        const config = statusConfig[status] || statusConfig.pending;
        return (
            <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${config.color}`}>
                {config.label}
            </span>
        );
    };

    // Function to determine dropdown position class
    const getDropdownPositionClass = () => {
        return "mb-1 bottom-full";
    };

    // Get status filter indicator text
    const getStatusFilterText = () => {
        switch (statusFilter) {
            case 'all':
                return 'Filters';
            case 'pending':
                return 'Pending';
            case 'accepted':
                return 'Read';
            default:
                return 'All';
        }
    };

    return (
        <div className='pt-16 pb-8 min-h-screen'>
            <Helmet>
                <title>Meeting With Course Teacher | Student Monitoring | Advisor Access | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Meeting With Course Teacher
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 px-3">
                {/* Form Section */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30"
                >
                    {/* Form Title */}
                    <h3 className="text-lg md:text-xl font-bold text-teal-800 mb-5 flex items-center">
                        <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
                            <FiBook className="text-teal-600" />
                        </span>
                        Schedule Meeting with Teacher
                    </h3>

                    {/* Student Info */}
                    {studentLoading ? (
                        <div className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5">
                            <div className="flex justify-center items-center py-4">
                                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-teal-700"></div>
                                <span className="ml-2 text-teal-700">Loading student data...</span>
                            </div>
                        </div>
                    ) : studentData ? (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            transition={{ duration: 0.3 }}
                            className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5 italic break-all"
                        >
                            <div className="mb-3 pb-2 border-b border-teal-500">
                                <h4 className="font-semibold text-teal-800 flex items-center">
                                    <FiUser className="text-2xl text-teal-600 mr-2 bg-teal-100/90 p-1 rounded-md backdrop-blur-sm" />
                                    Student Information
                                </h4>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm font-medium italic break-all">
                                <div>
                                    <p className="text-xs pb-0.5">Name</p>
                                    <p className="text-teal-800 font-semibold">{formatName(studentData)}</p>
                                </div>
                                <div>
                                    <p className="text-xs pb-0.5">ID</p>
                                    <p className={`font-semibold ${studentData?.user_id ? "text-teal-800" : "text-red-600"}`}>
                                        {studentData?.user_id || "Not found"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs pb-0.5">Current Semester</p>
                                    <p className={`font-semibold ${studentData?.semester ? "text-teal-800" : "text-red-600"}`}>
                                        {studentData?.semester || "Not found"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs pb-0.5">Email</p>
                                    <p className={`font-semibold ${studentData?.email ? "text-teal-800" : "text-red-600"}`}>
                                        {studentData?.email || "Not found"}
                                    </p>
                                </div>
                                <div className="md:col-span-2">
                                    <p className="text-xs pb-0.5">Department</p>
                                    <p className={`font-semibold ${studentData?.department ? "text-teal-800" : "text-red-600"}`}>
                                        {studentData?.department || "Not found"}
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            transition={{ duration: 0.3 }}
                            className="mt-4 bg-red-50 p-4 rounded-xl border border-red-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5"
                        >
                            <div className="text-center text-red-600">
                                <FiUser className="mx-auto h-8 w-8 mb-2" />
                                <p className="font-semibold">Student not found</p>
                                <p className="text-sm">Student ID: {studentId}</p>
                            </div>
                        </motion.div>
                    )}

                    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-5">
                        {/* Teacher Selection */}
                        <div>
                            <label className="block font-medium mb-2">
                                Select Teacher <span className="text-red-500">*</span>
                            </label>
                            <div className="relative" ref={dropdownRefs.teacher}>
                                <button
                                    type="button"
                                    onClick={() => toggleDropdown('teacher')}
                                    className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                    disabled={!studentData || courseTeachers.length === 0}
                                >
                                    <div className="flex items-center flex-1 min-w-0">
                                        <div className="absolute left-0 pl-3 flex items-center pointer-events-none">
                                            <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                        </div>
                                        <span className="truncate capitalize pl-12">
                                            {selectedTeacher ?
                                                formatName(selectedTeacher) :
                                                courseTeachers.length === 0 ?
                                                    <span className="text-gray-600">No course teachers available</span> :
                                                    <span className="text-gray-600">Select Teacher</span>
                                            }
                                        </span>
                                    </div>
                                    <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.teacher ? 'transform rotate-180' : ''} ${courseTeachers.length === 0 ? 'opacity-50' : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {dropdownOpen.teacher && courseTeachers.length > 0 && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                            className={`absolute z-20 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${getDropdownPositionClass()}`}
                                        >
                                            {getSortedTeachers().map((teacher) => (
                                                <div
                                                    key={teacher.user_id}
                                                    onClick={() => handleTeacherSelect(teacher)}
                                                    className={`px-4 py-3 hover:bg-teal-50 cursor-pointer border-b border-gray-100 last:border-b-0 ${selectedTeacher?.user_id === teacher.user_id ? 'bg-teal-50 font-medium' : ''
                                                        }`}
                                                >
                                                    <div className="flex justify-between items-center">
                                                        <div className="flex-1 text-sm">
                                                            <div className="font-medium">
                                                                {formatName(teacher)} ({teacher.user_id})
                                                            </div>
                                                            <div>
                                                                <p className="truncate">{teacher.email}</p>
                                                                {teacher.courses && teacher.courses.length > 0 && (
                                                                    <div className="flex gap-1 flex-wrap">
                                                                        <p className="text-sm text-blue-700 font-semibold">Courses:</p>
                                                                        {teacher.courses.slice(0, 2).map((course, index) => (
                                                                            <p key={index}>
                                                                                {course.courseCode}
                                                                                {index < teacher.courses.slice(0, 2).length - 1 && ','}
                                                                            </p>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                        {selectedTeacher?.user_id === teacher.user_id && (
                                                            <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] ml-2">
                                                                <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {courseTeachers.length === 0 && studentData && (
                                    <p className="text-sm text-red-600 mt-2">
                                        No course teachers found for this student. The student may not be enrolled in any courses.
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Course Selection */}
                        {selectedTeacher && teacherCourses.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                transition={{ duration: 0.3 }}
                            >
                                <label className="block font-medium mb-2">
                                    Select Course {teacherCourses.length > 1 && <span className="text-red-500">*</span>}
                                </label>
                                <div className="relative" ref={dropdownRefs.course}>
                                    <button
                                        type="button"
                                        onClick={() => toggleDropdown('course')}
                                        className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                    >
                                        <div className="flex items-center flex-1 min-w-0">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                            </div>
                                            <span className="truncate capitalize pl-12">
                                                {selectedCourse
                                                    ? `${teacherCourses.find(c => c.cId === selectedCourse)?.courseCode} - ${teacherCourses.find(c => c.cId === selectedCourse)?.courseTitle}`
                                                    : teacherCourses.length === 1
                                                        ? "Only one course available"
                                                        : "Select Course"
                                                }
                                            </span>
                                        </div>
                                        {teacherCourses.length > 1 && (
                                            <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.course ? 'transform rotate-180' : ''}`} />
                                        )}
                                    </button>

                                    {teacherCourses.length > 1 && (
                                        <AnimatePresence>
                                            {dropdownOpen.course && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -10 }}
                                                    transition={{ duration: 0.2, ease: "easeOut" }}
                                                    className={`absolute z-20 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${getDropdownPositionClass()}`}
                                                >
                                                    {getSortedCourses().map((course) => (
                                                        <div
                                                            key={course.cId}
                                                            onClick={() => handleCourseSelect(course.cId)}
                                                            className={`px-4 py-3 hover:bg-teal-50 cursor-pointer border-b border-gray-100 last:border-b-0 ${selectedCourse === course.cId ? 'bg-teal-50 font-medium' : ''
                                                                }`}
                                                        >
                                                            <div className="flex justify-between items-center">
                                                                <div className="flex-1">
                                                                    <span>{course.courseCode} - {course.courseTitle}</span>
                                                                </div>
                                                                {selectedCourse === course.cId && (
                                                                    <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] ml-2">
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
                                    <p className="text-xs mt-3">
                                        This teacher teaches multiple courses for this student. Please select the specific course.
                                    </p>
                                )}
                            </motion.div>
                        )}

                        {/* Title Field */}
                        <div>
                            <label className="block font-medium mb-2">
                                Meeting Title <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    {...register("title", { required: true })}
                                    className="block w-full pl-3 pr-3 py-3 rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                    placeholder="Enter meeting title"
                                    required
                                    disabled={!studentData}
                                />
                            </div>
                        </div>

                        {/* Reason Selection */}
                        <div>
                            <label className="block font-medium mb-2">
                                Reason for Meeting <span className="text-red-500">*</span>
                            </label>
                            <div className="relative" ref={dropdownRefs.reason}>
                                <button
                                    type="button"
                                    onClick={() => toggleDropdown('reason')}
                                    className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
                                    disabled={!studentData}
                                >
                                    <div className="flex items-center">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                        </div>
                                        <span className="truncate capitalize pl-12">
                                            {formValues.reason || <span className="text-gray-600">Select Reason</span>}
                                        </span>
                                    </div>
                                    <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.reason ? 'transform rotate-180' : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {dropdownOpen.reason && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                            className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${getDropdownPositionClass()}`}
                                        >
                                            {getSortedReasons().map((option) => (
                                                <div
                                                    key={option}
                                                    onClick={() => handleSelect('reason', option)}
                                                    className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${formValues.reason === option ? 'bg-teal-50 font-medium' : ''}`}
                                                >
                                                    <div className="flex justify-between items-center">
                                                        <span>{option}</span>
                                                        {formValues.reason === option && (
                                                            <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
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
                        </div>

                        {/* Remarks Field */}
                        <div>
                            <label className="block font-medium mb-2">
                                Remarks/Comments <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                {...register("remarks", { required: true })}
                                rows={6}
                                className="block w-full px-3 py-3 rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                placeholder="Enter remarks or comments"
                                required
                                disabled={!studentData}
                            />
                        </div>

                        {/* File Upload Field */}
                        <div>
                            <label className="block font-medium mb-2">
                                Attach File (Optional)
                            </label>
                            <div className="relative">
                                <label className={`flex flex-row justify-start w-full p-2 border-2 border-dashed border-gray-500 rounded-lg cursor-pointer hover:border-teal-500 transition-colors duration-300 ${!studentData ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                    <div className="flex items-center justify-start gap-3">
                                        <FiFile className="h-6 w-6 text-teal-700 mb-2" />
                                        <div className="text-xs font-medium italic space-y-1">
                                            <p>
                                                {selectedFile ? (
                                                    <span className="text-teal-800">{selectedFile.name}</span>
                                                ) : (
                                                    <span>Click to upload file</span>
                                                )}
                                            </p>
                                            <p>
                                                {selectedFile ? (
                                                    formatFileSize(selectedFile.size)
                                                ) : (
                                                    <span>PDF, DOC, DOCX, JPG, PNG (max 5MB)</span>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileChange}
                                        className="hidden"
                                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                        disabled={!studentData}
                                    />
                                </label>
                                {selectedFile && (
                                    <div className="flex justify-between items-center mt-2 space-x-2 text-sm">
                                        <button
                                            type="button"
                                            onClick={removeFile}
                                            className="flex items-center text-red-600 hover:text-red-700"
                                        >
                                            <FaTimes className="mr-1" /> Remove
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPreviewFile(selectedFile)}
                                            className="flex items-center text-teal-700 hover:text-teal-800"
                                        >
                                            <FaEye className="mr-1" /> Preview
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Form Buttons */}
                        <div className="flex justify-between gap-3 mt-3">
                            <motion.button
                                type="button"
                                onClick={handleFormCancel}
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-2 bg-gray-200 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center"
                                disabled={!studentData}
                            >
                                Cancel
                            </motion.button>

                            <motion.button
                                type="submit"
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                                disabled={!studentData || !selectedTeacher || !formValues.title || !formValues.reason || !formValues.remarks || isSubmitting || (teacherCourses.length > 1 && !selectedCourse) || !user}
                            >
                                {isSubmitting ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Scheduling...
                                    </>
                                ) : (
                                    <>
                                        <FiSend className="mr-2" />
                                        Schedule Meeting
                                    </>
                                )}
                            </motion.button>
                        </div>
                    </form>
                </motion.div>

                {/* Table Section */}
                <div className="lg:col-span-3 bg-white rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30 p-4 self-start sticky top-20">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-800 rounded-full"></div>
                            <h3 className="text-xl font-bold text-teal-800">
                                Meeting List with Course Teacher
                            </h3>
                            {statusFilter !== 'all' && (
                                <span className="px-3 py-1 bg-teal-100 text-teal-800 rounded-full text-sm font-medium border border-teal-300">
                                    {getStatusFilterText()}
                                </span>
                            )}
                        </div>

                        {/* Search Box */}
                        <div className="w-full md:max-w-sm">
                            <div className="relative w-full">
                                <div className="absolute left-3 top-3 flex items-center cursor-pointer">
                                    <FaSearch className="text-gray-600" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search by teacher, course, or reason..."
                                    className="w-full pl-10 pr-3 py-2 border border-gray-500 rounded-lg bg-gray-50 placeholder:text-black focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    {meetingsLoading ? (
                        <div className="flex justify-center items-center py-40">
                            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-teal-700"></div>
                        </div>
                    ) : isError ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium">Failed to load meetings</h4>
                            <p className="mt-1">Please try again later</p>
                        </div>
                    ) : filteredMeetings.length === 0 ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-teal-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium">
                                {searchTerm || statusFilter !== 'all'
                                    ? "No meetings match your criteria"
                                    : "No meetings scheduled"}
                            </h4>
                            <p className="mt-1">
                                {searchTerm || statusFilter !== 'all'
                                    ? "Try adjusting your search or filter"
                                    : "Schedule a new meeting to get started"}
                            </p>
                            {(searchTerm || statusFilter !== 'all') && (
                                <button
                                    onClick={() => {
                                        setSearchTerm("");
                                        setStatusFilter('all');
                                    }}
                                    className="mt-4 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br focus:ring-1 focus:outline-none focus:ring-teal-300 dark:focus:ring-teal-800 rounded-lg text-sm font-semibold px-4 py-2 text-center"
                                >
                                    Clear All
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-y-auto">
                            <div
                                className="max-h-[65vh] overflow-y-auto"
                                ref={tableContainerRef}
                            >
                                <table className="min-w-full text-sm border border-gray-200">
                                    <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase whitespace-nowrap tracking-wider sticky -top-[1px] z-10">
                                        <tr>
                                            <th className="px-6 py-3">SL</th>
                                            <th className="px-6 py-3">Course Teacher</th>
                                            <th className="px-6 py-3">Course Code</th>
                                            <th className="px-6 py-3">Course Title</th>
                                            <th className="px-6 py-3">Reason</th>
                                            <th
                                                className={`px-6 py-3 text-center cursor-pointer group transition-all duration-300 hover:bg-teal-900 relative ${statusFilter === 'pending'
                                                    ? 'text-yellow-300'
                                                    : statusFilter === 'accepted'
                                                        ? 'text-green-300'
                                                        : ''
                                                    }`}
                                                onClick={handleStatusFilterClick}
                                                title={`${getStatusFilterText()}`}
                                            >
                                                <div className="flex items-center justify-center gap-2">
                                                    <span className="transition-colors duration-300">
                                                        Status
                                                    </span>
                                                    <ArrowUpDown size={16} />
                                                </div>

                                                {/* Custom border indicator */}
                                                {statusFilter !== 'all' && (
                                                    <div className={`absolute bottom-0 left-0 right-0 h-1 ${statusFilter === 'pending' ? 'bg-yellow-400' : 'bg-green-400'
                                                        }`}>
                                                    </div>
                                                )}
                                            </th>
                                            <th className="px-6 py-3 text-center">Attachment</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {currentMeetings.map((meeting, index) => (
                                            <React.Fragment key={meeting.id}>
                                                <tr
                                                    ref={el => rowRefs.current[meeting.id] = el}
                                                    className={`cursor-pointer transition-colors duration-200 whitespace-nowrap ${expandedRow === meeting.id
                                                        ? 'bg-teal-50'
                                                        : 'bg-white hover:bg-teal-50'
                                                        }`}
                                                    onClick={(e) => toggleRowExpansion(meeting, e)}
                                                >
                                                    <td className={`px-6 py-3 ${expandedRow === meeting.id ? 'border-l-4 border-teal-800' : ''
                                                        }`}>{indexOfFirstItem + index + 1}</td>
                                                    <td className="px-6 py-3">{meeting.teacher_name}</td>
                                                    <td className="px-6 py-3">
                                                        {meeting.course_code ? `${meeting.course_code}` : 'N/A'}
                                                    </td>
                                                    <td className="px-6 py-3">{meeting.course_title}</td>
                                                    <td className="px-6 py-3">{meeting.reason}</td>
                                                    <td className="px-6 py-3 text-center">
                                                        {getStatusBadge(meeting.status)}
                                                    </td>
                                                    <td className="px-6 py-3 flex justify-center">
                                                        {meeting.file_name ? (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDownloadFile(meeting.id, meeting.file_name);
                                                                }}
                                                                className="text-teal-800 flex items-center gap-1 no-expand"
                                                            >
                                                                <FaDownload />
                                                                <span className="font-semibold">Download</span>
                                                            </button>
                                                        ) : 'N/A'}
                                                    </td>
                                                </tr>

                                                {/* Row Expansion for Large Screens */}
                                                {!isSmallScreen && !isMediumScreen && expandedRow === meeting.id && (
                                                    <tr className="bg-teal-50">
                                                        <td colSpan="7" className="px-3 py-3 border">
                                                            <motion.div
                                                                initial={{ opacity: 0, height: 0 }}
                                                                animate={{ opacity: 1, height: 'auto' }}
                                                                exit={{ opacity: 0, height: 0 }}
                                                                transition={{ duration: 0.2 }}
                                                                className="overflow-hidden"
                                                            >
                                                                <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                    <div className="flex justify-between items-center pb-2">
                                                                        <h3 className="text-[1.05rem] font-bold text-teal-800">Meeting Details</h3>
                                                                        <button
                                                                            onClick={() => setExpandedRow(null)}
                                                                            className="flex items-center gap-1 p-1.5 md:px-3 md:py-2 text-sm bg-gradient-to-br from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-all duration-200 shadow-md hover:shadow-lg no-expand"
                                                                        >
                                                                            <X size={16} />
                                                                        </button>
                                                                    </div>

                                                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
                                                                            <p><span className="font-semibold">ID:</span> {meeting.student_id || 'N/A'}</p>
                                                                            <p><span className="font-semibold">Name:</span> {meeting.student_name || 'N/A'}</p>
                                                                            <p><span className="font-semibold">Email:</span> {meeting.student_email}</p>
                                                                            <p><span className="font-semibold">Semester:</span> {meeting.student_semester}</p>
                                                                            <p><span className="font-semibold">Department:</span> {meeting.student_department}</p>
                                                                        </div>
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Teacher Details:</h4>
                                                                            <p><span className="font-semibold">ID:</span> {meeting.teacher_id}</p>
                                                                            <p><span className="font-semibold">Name:</span> {meeting.teacher_name || 'N/A'}</p>
                                                                            <p><span className="font-semibold">Email:</span> {meeting.teacher_email}</p>
                                                                            <p><span className="font-semibold">Designation:</span> {meeting.teacher_designation || 'N/A'}</p>
                                                                            <p><span className="font-semibold">Department:</span> {meeting.teacher_department || 'N/A'}</p>
                                                                            <p><span className="font-semibold">Course:</span> {meeting.course_code} - {meeting.course_title}</p>
                                                                        </div>
                                                                        <div className="space-y-1.5">
                                                                            <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
                                                                            <p><span className="font-semibold">Title:</span> {meeting.title}</p>
                                                                            <p><span className="font-semibold">Reason:</span> {meeting.reason}</p>
                                                                            {meeting.remarks && (
                                                                                <p><span className="font-semibold">Remarks:</span> {meeting.remarks}</p>
                                                                            )}
                                                                            <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(meeting.status)}</p>
                                                                            {meeting.file_name && (
                                                                                <div className="flex items-center justify-between">
                                                                                    <div>
                                                                                        <span className="font-semibold">Attachment:</span>
                                                                                        <span className="ml-1 text-sm truncate flex-1">{meeting.file_name}</span>
                                                                                        <span className="ml-1 text-xs">({formatFileSize(meeting.file_size)})</span>
                                                                                    </div>
                                                                                    <button
                                                                                        onClick={(e) => {
                                                                                            e.stopPropagation();
                                                                                            handleDownloadFile(meeting.id, meeting.file_name);
                                                                                        }}
                                                                                        className="px-3 py-2 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br rounded-lg text-sm no-expand"
                                                                                    >
                                                                                        <FaDownload />
                                                                                    </button>
                                                                                </div>
                                                                            )}
                                                                            <p><span className="font-semibold">Requested on:</span> {format(new Date(meeting.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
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

                            {/* Pagination - Only show if data is available */}
                            {filteredMeetings.length > 0 && (
                                <div className="flex flex-col md:flex-row justify-between items-center gap-5 md:gap-3 mt-5 px-4 py-3 bg-white rounded-xl border border-gray-300 drop-shadow">
                                    <div className="hidden md:block text-sm bg-white">
                                        Showing <strong>{indexOfFirstItem + 1}-{Math.min(indexOfLastItem, totalItems)}</strong> of{" "}
                                        <strong>{totalItems}</strong>
                                        {(searchTerm || statusFilter !== 'all') && (
                                            <span className="ml-2 text-teal-800 font-medium capitalize">
                                                ({statusFilter !== 'all' ? `${statusFilter} only` : 'filtered'})
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => handlePageChange(currentPage - 1)}
                                            disabled={currentPage === 1}
                                            className={`flex items-center gap-0.5 p-1.5 rounded-lg text-sm transition-all duration-200 ${currentPage === 1
                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                : 'bg-teal-50 text-teal-700 font-semibold border border-teal-500 hover:drop-shadow'
                                                }`}
                                        >
                                            <ChevronLeft className="w-4 h-4 lg:w-5 lg:h-5" />
                                            <span className="hidden lg:block">Previous</span>
                                        </button>

                                        {getPageNumbers().map((pageNumber, index) => (
                                            <button
                                                key={index}
                                                onClick={() => handlePageChange(pageNumber)}
                                                className={`min-w-[30px] px-2 py-1 lg:px-3 lg:py-1.5 rounded-lg text-sm transition-all duration-200 ${pageNumber === currentPage
                                                    ? 'bg-gradient-to-b from-teal-900 to-gray-950 border border-teal-900 text-white font-bold'
                                                    : pageNumber === '...'
                                                        ? 'bg-transparent cursor-default'
                                                        : 'bg-white border border-gray-400 hover:bg-teal-50 hover:border-teal-500 hover:drop-shadow'
                                                    }`}
                                                disabled={pageNumber === '...'}
                                            >
                                                {pageNumber === '...' ? <MoreHorizontal size={16} /> : pageNumber}
                                            </button>
                                        ))}

                                        <button
                                            onClick={() => handlePageChange(currentPage + 1)}
                                            disabled={currentPage === totalPages}
                                            className={`flex items-center gap-0.5 p-1.5 rounded-lg text-sm transition-all duration-200 ${currentPage === totalPages
                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                : 'bg-teal-50 text-teal-700 font-semibold border border-teal-500 hover:drop-shadow'
                                                }`}
                                        >
                                            <span className="hidden lg:block">Next</span>
                                            <ChevronRight className="w-4 h-4 lg:w-5 lg:h-5" />
                                        </button>
                                    </div>

                                    <div className="relative" ref={dropdownRef}>
                                        <button
                                            onClick={() => setShowDropdown(!showDropdown)}
                                            className="flex items-center gap-2 px-2 py-1 lg:py-1.5 bg-white border border-gray-400 rounded-lg text-sm font-semibold hover:bg-teal-50 hover:border-teal-500 transition-all duration-200"
                                        >
                                            <span className="hidden lg:block">{itemsPerPage} rows</span>
                                            <span className="lg:hidden">{itemsPerPage}</span>
                                            <ChevronsUpDown size={16} />
                                        </button>

                                        <AnimatePresence>
                                            {showDropdown && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                                    transition={{ duration: 0.2 }}
                                                    className="absolute bottom-full mb-2 left-0 w-full bg-white border border-teal-300 rounded-lg shadow-lg z-20 overflow-hidden"
                                                >
                                                    {dropdownOptions.map((option) => (
                                                        <button
                                                            key={option.value}
                                                            onClick={() => handleItemsPerPageChange(option.value)}
                                                            className={`w-full px-3 py-2 text-sm text-center hover:bg-teal-50 transition-colors duration-150 ${itemsPerPage === option.value
                                                                ? 'bg-teal-100 text-teal-800 font-semibold'
                                                                : 'font-medium'
                                                                }`}
                                                        >
                                                            <span className="hidden lg:block">{option.label}</span>
                                                            <span className="lg:hidden">{option.shortLabel}</span>
                                                        </button>
                                                    ))}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Detail Modal for Small and Medium Screens */}
            <AnimatePresence>
                {detailModalOpen && selectedMeeting && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
                            onClick={() => setDetailModalOpen(false)}
                        />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            transition={{
                                type: "spring",
                                damping: 25,
                                stiffness: 200,
                                duration: 0.3
                            }}
                            className="fixed inset-0 flex items-center justify-center z-50 p-3"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                                {/* Sticky Header */}
                                <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-md transition-all duration-300">
                                    <div className="flex justify-between items-center px-4 py-2">
                                        <h3 className="text-lg md:text-xl font-bold text-teal-800">Meeting Details</h3>
                                        <button
                                            onClick={() => setDetailModalOpen(false)}
                                            className="flex items-center gap-1 p-1.5 md:px-3 md:py-2 text-sm bg-gradient-to-br from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
                                        >
                                            <FiX size={16} />
                                            <span className="hidden lg:block">Close</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Scrollable Content */}
                                <div className="p-4">
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Student Details</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold mr-1">ID:</span> {selectedMeeting.student_id || 'N/A'}</p>
                                                <p><span className="font-semibold mr-1">Name:</span> {selectedMeeting.student_name || 'N/A'}</p>
                                                <p><span className="font-semibold mr-1">Email:</span> {selectedMeeting.student_email}</p>
                                                <p><span className="font-semibold mr-1">Semester:</span> {selectedMeeting.student_semester}</p>
                                                <p><span className="font-semibold mr-1">Department:</span> {selectedMeeting.student_department}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Teacher Details</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold mr-1">ID:</span> {selectedMeeting.teacher_id}</p>
                                                <p><span className="font-semibold mr-1">Name:</span> {selectedMeeting.teacher_name || 'N/A'}</p>
                                                <p><span className="font-semibold mr-1">Email:</span> {selectedMeeting.teacher_email}</p>
                                                <p><span className="font-semibold mr-1">Designation:</span> {selectedMeeting.teacher_designation || 'N/A'}</p>
                                                <p><span className="font-semibold mr-1">Department:</span> {selectedMeeting.teacher_department || 'N/A'}</p>
                                                <p><span className="font-semibold mr-1">Course:</span> {selectedMeeting.course_code} - {selectedMeeting.course_title}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-teal-800 text-md">Meeting Details</h4>
                                            <div className="space-y-1.5 text-sm bg-gray-50 p-3 rounded-lg">
                                                <p><span className="font-semibold mr-1">Title:</span> {selectedMeeting.title}</p>
                                                <p><span className="font-semibold mr-1">Reason:</span> {selectedMeeting.reason}</p>
                                                {selectedMeeting.remarks && (
                                                    <p><span className="font-semibold mr-1">Remarks:</span> {selectedMeeting.remarks}</p>
                                                )}
                                                <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(selectedMeeting.status)}</p>
                                                {selectedMeeting.file_name && (
                                                    <div className="flex items-center justify-between mt-2">
                                                        <div>
                                                            <span className="font-semibold">Attachment:</span>
                                                            <span className="ml-1 text-sm">{selectedMeeting.file_name}</span>
                                                            <span className="ml-1 text-xs">({formatFileSize(selectedMeeting.file_size)})</span>
                                                        </div>
                                                        <button
                                                            onClick={() => handleDownloadFile(selectedMeeting.id, selectedMeeting.file_name)}
                                                            className="px-3 py-2 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br rounded-lg text-sm"
                                                        >
                                                            <FaDownload />
                                                        </button>
                                                    </div>
                                                )}
                                                <p><span className="font-semibold mr-1">Requested on:</span> {format(new Date(selectedMeeting.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* File Preview Modal */}
            {previewFile && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
                        onClick={() => setPreviewFile(null)}
                    />

                    <div className="fixed inset-0 flex items-center justify-center z-50 px-4">
                        <div
                            className="bg-white p-4 rounded-lg max-w-xl max-h-[90vh] overflow-auto"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex justify-end items-center gap-5 mb-2">
                                <button
                                    onClick={() => setPreviewFile(null)}
                                    className="text-gray-500 hover:text-gray-700"
                                >
                                    <FaTimes className="w-5 h-5" />
                                </button>
                            </div>
                            {previewFile.type.startsWith('image/') ? (
                                <img
                                    src={URL.createObjectURL(previewFile)}
                                    alt="Preview"
                                    className="max-w-full max-h-[70vh]"
                                />
                            ) : (
                                <div className="p-4 text-center">
                                    <FaPaperclip className="mx-auto text-4xl text-gray-400 mb-5" />
                                    <p className="text- font-bold px-3 mt-2">
                                        {previewFile.name} ({formatFileSize(previewFile.size)})
                                    </p>
                                    <button
                                        onClick={() => {
                                            const url = URL.createObjectURL(previewFile);
                                            const a = document.createElement('a');
                                            a.href = url;
                                            a.download = previewFile.name;
                                            document.body.appendChild(a);
                                            a.click();
                                            URL.revokeObjectURL(url);
                                            document.body.removeChild(a);
                                        }}
                                        className="mt-4 inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
                                    >
                                        <FaDownload className="mr-2" />
                                        Download File
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default MeetingWithCourseTeacher;









// // 🔴 Final code (Another design or style)
// import { Helmet } from "react-helmet-async";
// import { useParams } from "react-router-dom";
// import { FiUser, FiBook, FiSend, FiChevronDown, FiFile } from "react-icons/fi";
// import { FaSearch, FaTimes, FaPaperclip, FaEye, FaDownload } from "react-icons/fa";
// import React, { useState, useRef, useEffect } from "react";
// import { GiCheckMark } from "react-icons/gi";
// import { useQuery, useQueryClient } from "@tanstack/react-query";
// import { useForm } from "react-hook-form";
// import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
// import Swal from "sweetalert2";
// import { motion, AnimatePresence } from "framer-motion";
// import { format } from "date-fns";
// import useCourseTeachers from "../../../../../Hooks/useCourseTeachers";
// import useAuth from "../../../../../Hooks/useAuth";

// const MeetingWithCourseTeacher = () => {
//     const { studentId } = useParams();
//     const { user } = useAuth();
//     const { getCourseTeachersByStudentId, getCoursesByTeacherAndStudent } = useCourseTeachers();
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const [isSubmitting, setIsSubmitting] = useState(false);
//     const [searchTerm, setSearchTerm] = useState("");
//     const [selectedFile, setSelectedFile] = useState(null);
//     const [previewFile, setPreviewFile] = useState(null);
//     const fileInputRef = useRef(null);
//     const [expandedRow, setExpandedRow] = useState(null);
//     const [selectedTeacher, setSelectedTeacher] = useState(null);
//     const [selectedCourse, setSelectedCourse] = useState("");
//     const [isSmallScreen, setIsSmallScreen] = useState(false);
//     const [teacherCourses, setTeacherCourses] = useState([]);

//     // Check screen size on mount and resize
//     useEffect(() => {
//         const checkScreenSize = () => {
//             setIsSmallScreen(window.innerWidth < 768);
//         };

//         checkScreenSize();
//         window.addEventListener('resize', checkScreenSize);

//         return () => window.removeEventListener('resize', checkScreenSize);
//     }, []);

//     // React Hook Form initialization
//     const {
//         register,
//         handleSubmit,
//         setValue,
//         watch,
//         reset,
//         formState: { errors },
//     } = useForm({
//         defaultValues: {
//             reason: '',
//             remarks: '',
//             title: ''
//         }
//     });

//     const [dropdownOpen, setDropdownOpen] = useState({
//         reason: false,
//         teacher: false,
//         course: false
//     });

//     const dropdownRefs = {
//         reason: useRef(null),
//         teacher: useRef(null),
//         course: useRef(null)
//     };

//     // Helper function to format names safely
//     const formatName = (person) => {
//         if (!person) return "Not found";

//         const firstName = person.first_name || '';
//         const lastName = person.last_name || '';

//         // Filter out empty strings and join with space
//         return [firstName, lastName]
//             .filter(name => name && name.trim())
//             .join(' ')
//             .trim() || "Not found";
//     };

//     // Handle click outside dropdown
//     useEffect(() => {
//         const handleClickOutside = (event) => {
//             Object.keys(dropdownRefs).forEach(key => {
//                 if (dropdownRefs[key].current && !dropdownRefs[key].current.contains(event.target)) {
//                     setDropdownOpen(prev => ({ ...prev, [key]: false }));
//                 }
//             });
//         };

//         document.addEventListener("mousedown", handleClickOutside);
//         return () => document.removeEventListener("mousedown", handleClickOutside);
//     }, [watch]);

//     // Fetch student data using studentId from params
//     const { data: studentData, isLoading: studentLoading } = useQuery({
//         queryKey: ['studentData', studentId],
//         queryFn: async () => {
//             const response = await axiosSecure.get(`/users/by-user-id/${studentId}`);
//             return response.data;
//         },
//         enabled: !!studentId
//     });

//     // Get course teachers for the student using the custom hook
//     const courseTeachers = studentId ? getCourseTeachersByStudentId(studentId) : [];

//     const reasonOptions = [
//         "Course Consultation",
//         "Academic Advice",
//         "Research Collaboration",
//         "Grade Discussion",
//         "Course Material",
//         "Other Academic Matter"
//     ];

//     // Handle teacher selection
//     const handleTeacherSelect = (teacher) => {
//         setSelectedTeacher(teacher);
//         setDropdownOpen(prev => ({ ...prev, teacher: false }));

//         // Get courses for the selected teacher and student
//         if (studentId) {
//             const courses = getCoursesByTeacherAndStudent(teacher.user_id, studentId);
//             setTeacherCourses(courses);
//             // Auto-select if only one course exists
//             if (courses.length === 1) {
//                 setSelectedCourse(courses[0].cId);
//             } else {
//                 setSelectedCourse("");
//             }
//         }
//     };

//     // Handle course selection
//     const handleCourseSelect = (courseId) => {
//         setSelectedCourse(courseId);
//         setDropdownOpen(prev => ({ ...prev, course: false }));
//     };

//     // Handle file download
//     const handleDownloadFile = async (meetingId, fileName) => {
//         try {
//             const response = await axiosSecure.get(
//                 `/course-teacher-meetings/${meetingId}/file`,
//                 {
//                     responseType: 'blob'
//                 }
//             );

//             const blob = new Blob([response.data], {
//                 type: response.headers['content-type']
//             });

//             const url = window.URL.createObjectURL(blob);
//             const a = document.createElement('a');
//             a.href = url;
//             a.download = fileName || 'meeting_attachment';
//             document.body.appendChild(a);
//             a.click();

//             window.URL.revokeObjectURL(url);
//             document.body.removeChild(a);
//         } catch (error) {
//             console.error('Error downloading file:', error);
//             Swal.fire({
//                 title: 'Download Failed!',
//                 text: 'Could not download the file. Please try again later.',
//                 icon: 'error',
//                 iconColor: '#d33',
//                 confirmButtonColor: '#d33',
//                 confirmButtonText: 'OK',
//                 backdrop: `
//                         url("/images/confetti-teal.svg")
//                         rgba(248,113,113,0.1)
//                         no-repeat
//                         center top
//                     `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                                 bg-red-600 text-white font-medium py-2 px-4 rounded-md
//                                 shadow-md hover:shadow-lg transition-all duration-300
//                             `,
//                 }
//             });
//         }
//     };

//     // Fetch meetings data for the specific student
//     const { data: meetings = [], isLoading: meetingsLoading, isError } = useQuery({
//         queryKey: ['courseTeacherMeetings', studentId],
//         queryFn: async () => {
//             const response = await axiosSecure.get(`/course-teacher-meetings/student/${studentId}`);
//             return response.data;
//         },
//         enabled: !!studentId,
//         refetchOnWindowFocus: false,
//     });

//     // Filter meetings based on search term
//     const filteredMeetings = meetings.filter(meeting => {
//         return searchTerm === "" ||
//             meeting.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.teacher_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
//             meeting.course_code?.toLowerCase().includes(searchTerm.toLowerCase());
//     });

//     // Handle dropdown selection
//     const handleSelect = (field, value) => {
//         setValue(field, value, { shouldValidate: true });
//         setDropdownOpen(prev => ({ ...prev, [field]: false }));
//     };

//     // Toggle dropdown
//     const toggleDropdown = (field) => {
//         setDropdownOpen(prev => ({
//             ...prev,
//             [field]: !prev[field]
//         }));
//     };

//     // Handle file selection
//     const handleFileChange = (event) => {
//         const file = event.target.files[0];
//         if (file) {
//             if (file.size > 5 * 1024 * 1024) {
//                 Swal.fire({
//                     title: 'File too large',
//                     text: "Please select a file smaller than 5MB",
//                     icon: 'warning',
//                     iconColor: '#d97706',
//                     confirmButtonText: 'OK',
//                     backdrop: `
//                             url("/images/confetti-teal.svg")
//                             rgba(251,191,36,0.1)
//                             no-repeat
//                             center top
//                         `,
//                     customClass: {
//                         popup: 'rounded-xl shadow-xl border border-white/30',
//                         icon: 'scale-90 md:scale-100',
//                         title: 'text-xl md:text-2xl font-bold text-amber-600',
//                         htmlContainer: 'text-base',
//                         confirmButton: `
//                                     bg-amber-600 text-white font-medium py-2 px-4 rounded-md
//                                     shadow-md hover:shadow-lg transition-all duration-300
//                                 `,
//                     }
//                 });
//                 return;
//             }
//             setSelectedFile(file);
//         }
//     };

//     // Remove selected file
//     const removeFile = () => {
//         setSelectedFile(null);
//         if (fileInputRef.current) {
//             fileInputRef.current.value = '';
//         }
//     };

//     // Format file size
//     const formatFileSize = (bytes) => {
//         if (bytes === 0) return '0 Bytes';
//         const k = 1024;
//         const sizes = ['Bytes', 'KB', 'MB', 'GB'];
//         const i = Math.floor(Math.log(bytes) / Math.log(k));
//         const size = (bytes / Math.pow(k, i)).toFixed(1);
//         return `${size} ${sizes[i]}`;
//     };

//     // Handle form cancel
//     const handleFormCancel = () => {
//         reset();
//         setSelectedFile(null);
//         setSelectedTeacher(null);
//         setSelectedCourse("");
//         setTeacherCourses([]);
//         if (fileInputRef.current) {
//             fileInputRef.current.value = '';
//         }
//     };

//     // Form submission handler
//     const onSubmit = async (data) => {
//         if (!selectedTeacher) {
//             Swal.fire({
//                 title: 'Teacher Required!',
//                 text: "Please select a teacher to schedule the meeting.",
//                 icon: 'warning',
//                 iconColor: '#d97706',
//                 confirmButtonText: 'OK',
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     title: 'text-xl md:text-2xl font-bold text-amber-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                             bg-amber-600 text-white font-medium py-2 px-4 rounded-md
//                             shadow-md hover:shadow-lg transition-all duration-300
//                         `,
//                 }
//             });
//             return;
//         }

//         // Additional validation for course selection if teacher has multiple courses
//         if (teacherCourses.length > 1 && !selectedCourse) {
//             Swal.fire({
//                 title: 'Course Selection Required!',
//                 text: "Please select a specific course for this teacher.",
//                 icon: 'warning',
//                 iconColor: '#d97706',
//                 confirmButtonText: 'OK',
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     title: 'text-xl md:text-2xl font-bold text-amber-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                             bg-amber-600 text-white font-medium py-2 px-4 rounded-md
//                             shadow-md hover:shadow-lg transition-all duration-300
//                         `,
//                 }
//             });
//             return;
//         }

//         if (!studentData) {
//             Swal.fire({
//                 title: 'Student Data Missing!',
//                 text: "Student information not found. Please try again.",
//                 icon: 'error',
//                 iconColor: '#d33',
//                 confirmButtonText: 'OK',
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                             bg-red-600 text-white font-medium py-2 px-4 rounded-md
//                             shadow-md hover:shadow-lg transition-all duration-300
//                         `,
//                 }
//             });
//             return;
//         }

//         if (!user) {
//             Swal.fire({
//                 title: 'User Not Logged In!',
//                 text: "Please log in to schedule a meeting.",
//                 icon: 'error',
//                 iconColor: '#d33',
//                 confirmButtonText: 'OK',
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                             bg-red-600 text-white font-medium py-2 px-4 rounded-md
//                             shadow-md hover:shadow-lg transition-all duration-300
//                         `,
//                 }
//             });
//             return;
//         }

//         setIsSubmitting(true);

//         Swal.fire({
//             title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Scheduling<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
//             html: 'Please wait while we schedule the meeting...',
//             icon: 'info',
//             iconColor: '#0d9488',
//             allowOutsideClick: false,
//             showConfirmButton: false,
//             backdrop: `
//                     url("/images/confetti-teal.svg")
//                     rgba(16,185,129,0.1)
//                     no-repeat
//                     center top
//                 `,
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 htmlContainer: 'text-base',
//             },
//             didOpen: () => {
//                 const dotSpan = document.querySelector('.dot-animate');
//                 if (!dotSpan) return;
//                 let dots = 1;
//                 setInterval(() => {
//                     dots = (dots % 3) + 1;
//                     dotSpan.textContent = '.'.repeat(dots);
//                 }, 400);
//             }
//         });

//         try {
//             const formData = new FormData();
//             formData.append('title', data.title);
//             formData.append('reason', data.reason);
//             formData.append('remarks', data.remarks);
//             formData.append('teacherId', selectedTeacher.user_id);
//             formData.append('teacherEmail', selectedTeacher.email);
//             formData.append('teacherName', formatName(selectedTeacher));
//             formData.append('teacherDesignation', selectedTeacher.designation || 'Teacher');
//             formData.append('teacherDepartment', selectedTeacher.department || '');

//             // Add course information if available
//             const selectedCourseData = teacherCourses.find(c => c.cId === selectedCourse);
//             if (selectedCourseData) {
//                 formData.append('courseCode', selectedCourseData.courseCode);
//                 formData.append('courseTitle', selectedCourseData.courseTitle);
//             }

//             // Add student information from studentData
//             formData.append('studentId', studentId);
//             formData.append('studentName', formatName(studentData));
//             formData.append('studentEmail', studentData?.email || '');
//             formData.append('studentPhone', studentData?.phone_number || '');
//             formData.append('studentDepartment', studentData?.department || '');
//             formData.append('studentSemester', studentData?.semester || '');

//             // Add mentor information from useAuth (logged-in user)
//             formData.append('mentor_id', user.user_id);
//             formData.append('mentor_name', formatName(user));
//             formData.append('mentor_email', user.email);
//             formData.append('mentor_phone', user.phone_number || '');
//             formData.append('mentor_designation', user.designation || 'Mentor');
//             formData.append('mentor_department', user.department || '');

//             if (selectedFile) {
//                 formData.append('file', selectedFile);
//             }

//             const response = await axiosSecure.post('/course-teacher-meetings', formData, {
//                 headers: {
//                     'Content-Type': 'multipart/form-data'
//                 }
//             });

//             Swal.fire({
//                 title: "Success!",
//                 text: "Meeting scheduled successfully!",
//                 icon: "success",
//                 iconColor: '#0d9488',
//                 showConfirmButton: false,
//                 timer: 1500,
//                 backdrop: `
//                         url("/images/confetti-teal.svg")
//                         rgba(16,185,129,0.1)
//                         no-repeat
//                         center top
//                     `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-teal-600',
//                     htmlContainer: 'text-base',
//                 }
//             });

//             queryClient.invalidateQueries(['courseTeacherMeetings', studentId]);
//             handleFormCancel();
//         } catch (error) {
//             console.error("Error scheduling meeting:", error);
//             Swal.fire({
//                 title: 'Error!',
//                 text: error.response?.data?.error || "Failed to schedule meeting",
//                 icon: 'error',
//                 iconColor: '#d33',
//                 confirmButtonColor: '#d33',
//                 confirmButtonText: 'OK',
//                 backdrop: `
//                         url("/images/confetti-teal.svg")
//                         rgba(248,113,113,0.1)
//                         no-repeat
//                         center top
//                     `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-600',
//                     htmlContainer: 'text-base',
//                     confirmButton: `
//                                 bg-red-600 text-white font-medium py-2 px-4 rounded-md
//                                 shadow-md hover:shadow-lg transition-all duration-300
//                             `,
//                 }
//             });
//         } finally {
//             setIsSubmitting(false);
//         }
//     };

//     // Watch form values for dropdown display
//     const formValues = watch();

//     const toggleRowExpansion = (id, e) => {
//         setExpandedRow(expandedRow === id ? null : id);
//     };

//     // Get sorted teachers with selected first
//     const getSortedTeachers = () => {
//         if (!selectedTeacher) return courseTeachers;
//         const selectedTeacherData = courseTeachers.find(t => t.user_id === selectedTeacher.user_id);
//         const otherTeachers = courseTeachers.filter(t => t.user_id !== selectedTeacher.user_id);
//         return selectedTeacherData ? [selectedTeacherData, ...otherTeachers] : courseTeachers;
//     };

//     // Get sorted courses with selected first
//     const getSortedCourses = () => {
//         if (!selectedCourse) return teacherCourses;
//         const selectedCourseData = teacherCourses.find(c => c.cId === selectedCourse);
//         const otherCourses = teacherCourses.filter(c => c.cId !== selectedCourse);
//         return selectedCourseData ? [selectedCourseData, ...otherCourses] : teacherCourses;
//     };

//     // Get sorted reasons with selected first
//     const getSortedReasons = () => {
//         const currentReason = formValues.reason;
//         if (!currentReason) return reasonOptions;
//         const selectedReason = reasonOptions.find(r => r === currentReason);
//         const otherReasons = reasonOptions.filter(r => r !== currentReason);
//         return selectedReason ? [selectedReason, ...otherReasons] : reasonOptions;
//     };

//     // Get status badge
//     const getStatusBadge = (status) => {
//         const statusConfig = {
//             pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Pending' },
//             accepted: { color: 'bg-green-100 text-green-800 border-green-200', label: 'Accepted' },
//             rejected: { color: 'bg-red-100 text-red-800 border-red-200', label: 'Rejected' },
//             completed: { color: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Completed' }
//         };

//         const config = statusConfig[status] || statusConfig.pending;
//         return (
//             <span className={`px-2 py-1 rounded-full text-xs font-medium border ${config.color}`}>
//                 {config.label}
//             </span>
//         );
//     };

//     // Function to determine dropdown position class - ALWAYS TOP
//     const getDropdownPositionClass = () => {
//         return "mb-1 bottom-full";
//     };

//     return (
//         <div className='pt-16 pb-8 min-h-screen'>
//             <Helmet>
//                 <title>Meeting With Course Teacher | Student Monitoring | Advisor Access | Smart Mentoring System</title>
//             </Helmet>

//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
//                 Meeting With Course Teacher
//             </h2>

//             <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 px-3">
//                 {/* Form Section */}
//                 <motion.div
//                     initial={{ opacity: 0, y: 20 }}
//                     animate={{ opacity: 1, y: 0 }}
//                     transition={{ duration: 0.5 }}
//                     className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30"
//                 >
//                     {/* Form Title */}
//                     <h3 className="text-lg md:text-xl font-bold text-teal-800 mb-5 flex items-center">
//                         <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
//                             <FiBook className="text-teal-600" />
//                         </span>
//                         Schedule Meeting with Teacher
//                     </h3>

//                     {/* Mentor Info */}
//                     {/* {!user ? (
//                         <motion.div
//                             initial={{ opacity: 0, height: 0 }}
//                             animate={{ opacity: 1, height: "auto" }}
//                             transition={{ duration: 0.3 }}
//                             className="mt-4 bg-red-50 p-4 rounded-xl border border-red-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5"
//                         >
//                             <div className="text-center text-red-600">
//                                 <FiUser className="mx-auto h-8 w-8 mb-2" />
//                                 <p className="font-semibold">User not logged in</p>
//                                 <p className="text-sm">Please log in to continue</p>
//                             </div>
//                         </motion.div>
//                     ) : (
//                         <motion.div
//                             initial={{ opacity: 0, height: 0 }}
//                             animate={{ opacity: 1, height: "auto" }}
//                             transition={{ duration: 0.3 }}
//                             className="mt-4 bg-blue-50 p-4 rounded-xl border border-blue-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5 italic break-all"
//                         >
//                             <div className="mb-3 pb-2 border-b border-blue-500">
//                                 <h4 className="font-semibold text-blue-800 flex items-center">
//                                     <FiUser className="text-2xl text-blue-600 mr-2 bg-blue-100/90 p-1 rounded-md backdrop-blur-sm" />
//                                     Mentor Information (You)
//                                 </h4>
//                             </div>
//                             <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm font-medium italic break-all">
//                                 <div>
//                                     <p className="text-xs pb-0.5">Name</p>
//                                     <p className="text-blue-800 font-semibold">{formatName(user)}</p>
//                                 </div>
//                                 <div>
//                                     <p className="text-xs pb-0.5">ID</p>
//                                     <p className="text-blue-800 font-semibold">{user?.user_id}</p>
//                                 </div>
//                                 <div>
//                                     <p className="text-xs pb-0.5">Designation</p>
//                                     <p className="text-blue-800 font-semibold">{user?.designation || "Mentor"}</p>
//                                 </div>
//                                 <div>
//                                     <p className="text-xs pb-0.5">Email</p>
//                                     <p className="text-blue-800 font-semibold">{user?.email}</p>
//                                 </div>
//                                 <div className="md:col-span-2">
//                                     <p className="text-xs pb-0.5">Department</p>
//                                     <p className="text-blue-800 font-semibold">{user?.department || "Not specified"}</p>
//                                 </div>
//                             </div>
//                         </motion.div>
//                     )} */}

//                     {/* Student Info */}
//                     {studentLoading ? (
//                         <div className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5">
//                             <div className="flex justify-center items-center py-4">
//                                 <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-teal-700"></div>
//                                 <span className="ml-2 text-teal-700">Loading student data...</span>
//                             </div>
//                         </div>
//                     ) : studentData ? (
//                         <motion.div
//                             initial={{ opacity: 0, height: 0 }}
//                             animate={{ opacity: 1, height: "auto" }}
//                             transition={{ duration: 0.3 }}
//                             className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5 italic break-all"
//                         >
//                             <div className="mb-3 pb-2 border-b border-teal-500">
//                                 <h4 className="font-semibold text-teal-800 flex items-center">
//                                     <FiUser className="text-2xl text-teal-600 mr-2 bg-teal-100/90 p-1 rounded-md backdrop-blur-sm" />
//                                     Student Information
//                                 </h4>
//                             </div>
//                             <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm font-medium italic break-all">
//                                 <div>
//                                     <p className="text-xs pb-0.5">Name</p>
//                                     <p className="text-teal-800 font-semibold">{formatName(studentData)}</p>
//                                 </div>
//                                 <div>
//                                     <p className="text-xs pb-0.5">ID</p>
//                                     <p className={`font-semibold ${studentData?.user_id ? "text-teal-800" : "text-red-600"}`}>
//                                         {studentData?.user_id || "Not found"}
//                                     </p>
//                                 </div>
//                                 <div>
//                                     <p className="text-xs pb-0.5">Current Semester</p>
//                                     <p className={`font-semibold ${studentData?.semester ? "text-teal-800" : "text-red-600"}`}>
//                                         {studentData?.semester || "Not found"}
//                                     </p>
//                                 </div>
//                                 <div>
//                                     <p className="text-xs pb-0.5">Email</p>
//                                     <p className={`font-semibold ${studentData?.email ? "text-teal-800" : "text-red-600"}`}>
//                                         {studentData?.email || "Not found"}
//                                     </p>
//                                 </div>
//                                 <div className="md:col-span-2">
//                                     <p className="text-xs pb-0.5">Department</p>
//                                     <p className={`font-semibold ${studentData?.department ? "text-teal-800" : "text-red-600"}`}>
//                                         {studentData?.department || "Not found"}
//                                     </p>
//                                 </div>
//                             </div>
//                         </motion.div>
//                     ) : (
//                         <motion.div
//                             initial={{ opacity: 0, height: 0 }}
//                             animate={{ opacity: 1, height: "auto" }}
//                             transition={{ duration: 0.3 }}
//                             className="mt-4 bg-red-50 p-4 rounded-xl border border-red-200 shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] mb-5"
//                         >
//                             <div className="text-center text-red-600">
//                                 <FiUser className="mx-auto h-8 w-8 mb-2" />
//                                 <p className="font-semibold">Student not found</p>
//                                 <p className="text-sm">Student ID: {studentId}</p>
//                             </div>
//                         </motion.div>
//                     )}

//                     <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-5">
//                         {/* Teacher Selection */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Select Teacher <span className="text-red-500">*</span>
//                             </label>
//                             <div className="relative" ref={dropdownRefs.teacher}>
//                                 <button
//                                     type="button"
//                                     onClick={() => toggleDropdown('teacher')}
//                                     className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
//                                     disabled={!studentData || courseTeachers.length === 0}
//                                 >
//                                     <div className="flex items-center flex-1 min-w-0">
//                                         <div className="absolute left-0 pl-3 flex items-center pointer-events-none">
//                                             <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                         </div>
//                                         <span className="truncate capitalize pl-12">
//                                             {selectedTeacher ?
//                                                 formatName(selectedTeacher) :
//                                                 courseTeachers.length === 0 ?
//                                                     <span className="text-gray-600">No course teachers available</span> :
//                                                     <span className="text-gray-600">Select Teacher</span>
//                                             }
//                                         </span>
//                                     </div>
//                                     <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.teacher ? 'transform rotate-180' : ''} ${courseTeachers.length === 0 ? 'opacity-50' : ''}`} />
//                                 </button>

//                                 <AnimatePresence>
//                                     {dropdownOpen.teacher && courseTeachers.length > 0 && (
//                                         <motion.div
//                                             initial={{ opacity: 0, y: -10 }}
//                                             animate={{ opacity: 1, y: 0 }}
//                                             exit={{ opacity: 0, y: -10 }}
//                                             transition={{ duration: 0.2, ease: "easeOut" }}
//                                             className={`absolute z-20 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${getDropdownPositionClass()}`}
//                                         >
//                                             {getSortedTeachers().map((teacher) => (
//                                                 <div
//                                                     key={teacher.user_id}
//                                                     onClick={() => handleTeacherSelect(teacher)}
//                                                     className={`px-4 py-3 hover:bg-teal-50 cursor-pointer border-b border-gray-100 last:border-b-0 ${selectedTeacher?.user_id === teacher.user_id ? 'bg-teal-50 font-medium' : ''
//                                                         }`}
//                                                 >
//                                                     <div className="flex justify-between items-center">
//                                                         <div className="flex-1 text-sm">
//                                                             <div className="font-medium">
//                                                                 {formatName(teacher)} ({teacher.user_id})
//                                                             </div>
//                                                             <div>
//                                                                 <p className="truncate">{teacher.email}</p>
//                                                                 {teacher.courses && teacher.courses.length > 0 && (
//                                                                     <div className="flex gap-1 flex-wrap">
//                                                                         <p className="text-sm text-blue-700 font-semibold">Courses:</p>
//                                                                         {teacher.courses.slice(0, 2).map((course, index) => (
//                                                                             <p key={index}>
//                                                                                 {course.courseCode}
//                                                                                 {index < teacher.courses.slice(0, 2).length - 1 && ','}
//                                                                             </p>
//                                                                         ))}
//                                                                     </div>
//                                                                 )}
//                                                             </div>
//                                                         </div>
//                                                         {selectedTeacher?.user_id === teacher.user_id && (
//                                                             <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] ml-2">
//                                                                 <GiCheckMark className="h-4 w-4 text-teal-600" />
//                                                             </span>
//                                                         )}
//                                                     </div>
//                                                 </div>
//                                             ))}
//                                         </motion.div>
//                                     )}
//                                 </AnimatePresence>

//                                 {courseTeachers.length === 0 && studentData && (
//                                     <p className="text-sm text-red-600 mt-2">
//                                         No course teachers found for this student. The student may not be enrolled in any courses.
//                                     </p>
//                                 )}
//                             </div>
//                         </div>

//                         {/* Course Selection */}
//                         {selectedTeacher && teacherCourses.length > 0 && (
//                             <motion.div
//                                 initial={{ opacity: 0, height: 0 }}
//                                 animate={{ opacity: 1, height: "auto" }}
//                                 transition={{ duration: 0.3 }}
//                             >
//                                 <label className="block font-medium mb-2">
//                                     Select Course {teacherCourses.length > 1 && <span className="text-red-500">*</span>}
//                                 </label>
//                                 <div className="relative" ref={dropdownRefs.course}>
//                                     <button
//                                         type="button"
//                                         onClick={() => toggleDropdown('course')}
//                                         className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
//                                     >
//                                         <div className="flex items-center flex-1 min-w-0">
//                                             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                                 <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                             </div>
//                                             <span className="truncate capitalize pl-12">
//                                                 {selectedCourse
//                                                     ? `${teacherCourses.find(c => c.cId === selectedCourse)?.courseCode} - ${teacherCourses.find(c => c.cId === selectedCourse)?.courseTitle}`
//                                                     : teacherCourses.length === 1
//                                                         ? "Only one course available"
//                                                         : "Select Course"
//                                                 }
//                                             </span>
//                                         </div>
//                                         {teacherCourses.length > 1 && (
//                                             <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.course ? 'transform rotate-180' : ''}`} />
//                                         )}
//                                     </button>

//                                     {teacherCourses.length > 1 && (
//                                         <AnimatePresence>
//                                             {dropdownOpen.course && (
//                                                 <motion.div
//                                                     initial={{ opacity: 0, y: -10 }}
//                                                     animate={{ opacity: 1, y: 0 }}
//                                                     exit={{ opacity: 0, y: -10 }}
//                                                     transition={{ duration: 0.2, ease: "easeOut" }}
//                                                     className={`absolute z-20 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${getDropdownPositionClass()}`}
//                                                 >
//                                                     {getSortedCourses().map((course) => (
//                                                         <div
//                                                             key={course.cId}
//                                                             onClick={() => handleCourseSelect(course.cId)}
//                                                             className={`px-4 py-3 hover:bg-teal-50 cursor-pointer border-b border-gray-100 last:border-b-0 ${selectedCourse === course.cId ? 'bg-teal-50 font-medium' : ''
//                                                                 }`}
//                                                         >
//                                                             <div className="flex justify-between items-center">
//                                                                 <div className="flex-1">
//                                                                     <span>{course.courseCode} - {course.courseTitle}</span>
//                                                                 </div>
//                                                                 {selectedCourse === course.cId && (
//                                                                     <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] ml-2">
//                                                                         <GiCheckMark className="h-4 w-4 text-teal-600" />
//                                                                     </span>
//                                                                 )}
//                                                             </div>
//                                                         </div>
//                                                     ))}
//                                                 </motion.div>
//                                             )}
//                                         </AnimatePresence>
//                                     )}
//                                 </div>
//                                 {teacherCourses.length > 1 && (
//                                     <p className="text-xs mt-3">
//                                         This teacher teaches multiple courses for this student. Please select the specific course.
//                                     </p>
//                                 )}
//                             </motion.div>
//                         )}

//                         {/* Title Field */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Meeting Title <span className="text-red-500">*</span>
//                             </label>
//                             <div className="relative">
//                                 <input
//                                     type="text"
//                                     {...register("title", { required: true })}
//                                     className="block w-full pl-3 pr-3 py-3 rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                     placeholder="Enter meeting title"
//                                     required
//                                     disabled={!studentData}
//                                 />
//                             </div>
//                         </div>

//                         {/* Reason Selection */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Reason for Meeting <span className="text-red-500">*</span>
//                             </label>
//                             <div className="relative" ref={dropdownRefs.reason}>
//                                 <button
//                                     type="button"
//                                     onClick={() => toggleDropdown('reason')}
//                                     className="w-full flex justify-between items-center pl-3 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left"
//                                     disabled={!studentData}
//                                 >
//                                     <div className="flex items-center">
//                                         <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                             <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
//                                         </div>
//                                         <span className="truncate capitalize pl-12">
//                                             {formValues.reason || <span className="text-gray-600">Select Reason</span>}
//                                         </span>
//                                     </div>
//                                     <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${dropdownOpen.reason ? 'transform rotate-180' : ''}`} />
//                                 </button>

//                                 <AnimatePresence>
//                                     {dropdownOpen.reason && (
//                                         <motion.div
//                                             initial={{ opacity: 0, y: -10 }}
//                                             animate={{ opacity: 1, y: 0 }}
//                                             exit={{ opacity: 0, y: -10 }}
//                                             transition={{ duration: 0.2, ease: "easeOut" }}
//                                             className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${getDropdownPositionClass()}`}
//                                         >
//                                             {getSortedReasons().map((option) => (
//                                                 <div
//                                                     key={option}
//                                                     onClick={() => handleSelect('reason', option)}
//                                                     className={`px-4 py-2.5 hover:bg-teal-50 cursor-pointer ${formValues.reason === option ? 'bg-teal-50 font-medium' : ''}`}
//                                                 >
//                                                     <div className="flex justify-between items-center">
//                                                         <span>{option}</span>
//                                                         {formValues.reason === option && (
//                                                             <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                                                                 <GiCheckMark className="h-4 w-4 text-teal-600" />
//                                                             </span>
//                                                         )}
//                                                     </div>
//                                                 </div>
//                                             ))}
//                                         </motion.div>
//                                     )}
//                                 </AnimatePresence>
//                             </div>
//                         </div>

//                         {/* Remarks Field */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Remarks/Comments <span className="text-red-500">*</span>
//                             </label>
//                             <textarea
//                                 {...register("remarks", { required: true })}
//                                 rows={6}
//                                 className="block w-full px-3 py-3 rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                 placeholder="Enter remarks or comments"
//                                 required
//                                 disabled={!studentData}
//                             />
//                         </div>

//                         {/* File Upload Field */}
//                         <div>
//                             <label className="block font-medium mb-2">
//                                 Attach File (Optional)
//                             </label>
//                             <div className="relative">
//                                 <label className={`flex flex-row justify-start w-full p-2 border-2 border-dashed border-gray-500 rounded-lg cursor-pointer hover:border-teal-500 transition-colors duration-300 ${!studentData ? 'opacity-50 cursor-not-allowed' : ''}`}>
//                                     <div className="flex items-center justify-start gap-3">
//                                         <FiFile className="h-6 w-6 text-teal-700 mb-2" />
//                                         <div className="text-xs font-medium italic space-y-1">
//                                             <p>
//                                                 {selectedFile ? (
//                                                     <span className="text-teal-800">{selectedFile.name}</span>
//                                                 ) : (
//                                                     <span>Click to upload file</span>
//                                                 )}
//                                             </p>
//                                             <p>
//                                                 {selectedFile ? (
//                                                     formatFileSize(selectedFile.size)
//                                                 ) : (
//                                                     <span>PDF, DOC, DOCX, JPG, PNG (max 5MB)</span>
//                                                 )}
//                                             </p>
//                                         </div>
//                                     </div>
//                                     <input
//                                         type="file"
//                                         ref={fileInputRef}
//                                         onChange={handleFileChange}
//                                         className="hidden"
//                                         accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
//                                         disabled={!studentData}
//                                     />
//                                 </label>
//                                 {selectedFile && (
//                                     <div className="flex justify-between items-center mt-2 space-x-2 text-sm">
//                                         <button
//                                             type="button"
//                                             onClick={removeFile}
//                                             className="flex items-center text-red-600 hover:text-red-700"
//                                         >
//                                             <FaTimes className="mr-1" /> Remove
//                                         </button>
//                                         <button
//                                             type="button"
//                                             onClick={() => setPreviewFile(selectedFile)}
//                                             className="flex items-center text-teal-700 hover:text-teal-800"
//                                         >
//                                             <FaEye className="mr-1" /> Preview
//                                         </button>
//                                     </div>
//                                 )}
//                             </div>
//                         </div>

//                         {/* Form Buttons */}
//                         <div className="flex justify-between gap-3 mt-3">
//                             <motion.button
//                                 type="button"
//                                 onClick={handleFormCancel}
//                                 whileTap={{ scale: 0.98 }}
//                                 className="px-4 py-2 bg-gray-200 font-medium rounded-lg shadow transition-all duration-300 hover:bg-gray-300 flex items-center justify-center"
//                                 disabled={!studentData}
//                             >
//                                 Cancel
//                             </motion.button>

//                             <motion.button
//                                 type="submit"
//                                 whileTap={{ scale: 0.98 }}
//                                 className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-lg shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
//                                 disabled={!studentData || !selectedTeacher || !formValues.title || !formValues.reason || !formValues.remarks || isSubmitting || (teacherCourses.length > 1 && !selectedCourse) || !user}
//                             >
//                                 {isSubmitting ? (
//                                     <>
//                                         <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                             <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                             <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                         </svg>
//                                         Scheduling...
//                                     </>
//                                 ) : (
//                                     <>
//                                         <FiSend className="mr-2" />
//                                         Schedule Meeting
//                                     </>
//                                 )}
//                             </motion.button>
//                         </div>
//                     </form>
//                 </motion.div>

//                 {/* Table Section */}
//                 <div className="lg:col-span-3 bg-white rounded-xl shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] border border-white/30 p-4 self-start sticky top-20">
//                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
//                         <div className="flex items-center gap-3">
//                             <div className="h-7 w-1 bg-teal-700 rounded-full"></div>
//                             <h3 className="text-xl font-bold text-teal-800">
//                                 Meeting List with Course Teacher
//                             </h3>
//                         </div>

//                         {/* Search Box */}
//                         <div className="w-full md:w-5/12 lg:w-3/12">
//                             <div className="relative w-full">
//                                 <div className="absolute left-3 top-3 flex items-center cursor-pointer">
//                                     <FaSearch className="text-gray-500" />
//                                 </div>
//                                 <input
//                                     type="text"
//                                     placeholder="Search by teacher, course, or reason..."
//                                     className="w-full pl-10 pr-3 py-2 border border-gray-500 rounded-lg bg-gray-50 placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
//                                     value={searchTerm}
//                                     onChange={(e) => setSearchTerm(e.target.value)}
//                                 />
//                             </div>
//                         </div>
//                     </div>

//                     {meetingsLoading ? (
//                         <div className="flex justify-center items-center h-96">
//                             <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
//                         </div>
//                     ) : isError ? (
//                         <div className="text-center py-12">
//                             <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
//                             </svg>
//                             <h4 className="mt-2 text-lg font-medium">Failed to load meetings</h4>
//                             <p className="mt-1">Please try again later</p>
//                         </div>
//                     ) : filteredMeetings.length === 0 ? (
//                         <div className="text-center py-12">
//                             <svg className="mx-auto h-12 w-12 text-teal-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
//                             </svg>
//                             <h4 className="mt-2 text-lg font-medium">
//                                 {searchTerm
//                                     ? "No meetings match your search"
//                                     : "No meetings scheduled"}
//                             </h4>
//                             <p className="mt-1">
//                                 {searchTerm
//                                     ? "Try adjusting your search"
//                                     : "Schedule a new meeting to get started"}
//                             </p>
//                             {searchTerm && (
//                                 <button
//                                     onClick={() => setSearchTerm("")}
//                                     className="mt-4 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br focus:ring-1 focus:outline-none focus:ring-teal-300 dark:focus:ring-teal-800 font-medium rounded-lg text-sm px-4 py-2 text-center"
//                                 >
//                                     Clear Search
//                                 </button>
//                             )}
//                         </div>
//                     ) : (
//                         <div className="overflow-y-auto">
//                             <div className="max-h-[700px] overflow-y-auto">
//                                 <table className="min-w-full text-sm border border-gray-200 whitespace-nowrap">
//                                     <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-white text-left font-semibold uppercase tracking-wider">
//                                         <tr>
//                                             <th className="px-6 py-3">SL</th>
//                                             <th className="px-6 py-3">Teacher</th>
//                                             <th className="px-6 py-3">Course</th>
//                                             <th className="px-6 py-3">Course Title</th>
//                                             <th className="px-6 py-3">Reason</th>
//                                             <th className="px-6 py-3">Status</th>
//                                             <th className="px-6 py-3">Attachment</th>
//                                         </tr>
//                                     </thead>
//                                     <tbody className="divide-y divide-gray-200">
//                                         {filteredMeetings.map((meeting, index) => (
//                                             <React.Fragment key={meeting.id}>
//                                                 <tr
//                                                     key={meeting.id}
//                                                     className={`cursor-pointer transition-colors duration-200 ${expandedRow === meeting.id
//                                                         ? 'bg-teal-50'
//                                                         : 'bg-white hover:bg-teal-50'
//                                                         }`}
//                                                     onClick={(e) => toggleRowExpansion(meeting.id, e)}
//                                                 >
//                                                     <td className={`px-6 py-3 ${expandedRow === meeting.id ? 'border-l-4 border-teal-700' : ''
//                                                         }`}>{index + 1}</td>
//                                                     <td className="px-6 py-3">{meeting.teacher_name}</td>
//                                                     <td className="px-6 py-3">
//                                                         {meeting.course_code ? `${meeting.course_code}` : 'N/A'}
//                                                     </td>
//                                                     <td className="px-6 py-3">{meeting.course_title}</td>
//                                                     <td className="px-6 py-3">{meeting.reason}</td>
//                                                     <td className="px-6 py-3">
//                                                         {getStatusBadge(meeting.status)}
//                                                     </td>
//                                                     <td className="px-6 py-3">
//                                                         {meeting.file_name ? (
//                                                             <button
//                                                                 onClick={(e) => {
//                                                                     e.stopPropagation();
//                                                                     handleDownloadFile(meeting.id, meeting.file_name);
//                                                                 }}
//                                                                 className="text-teal-700 hover:text-teal-800 flex items-center gap-1"
//                                                             >
//                                                                 <FaDownload />
//                                                                 <span className="font-semibold">Download</span>
//                                                             </button>
//                                                         ) : 'N/A'}
//                                                     </td>
//                                                 </tr>

//                                                 {expandedRow === meeting.id && (
//                                                     <tr className="bg-teal-50">
//                                                         {/* Content for large screens */}
//                                                         <td colSpan="7" className="px-3 py-3 border hidden lg:table-cell">
//                                                             <motion.div
//                                                                 initial={{ opacity: 0, height: 0 }}
//                                                                 animate={{ opacity: 1, height: 'auto' }}
//                                                                 exit={{ opacity: 0, height: 0 }}
//                                                                 transition={{ duration: 0.2 }}
//                                                                 className="overflow-hidden"
//                                                             >
//                                                                 <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                     <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
//                                                                             <p><span className="font-semibold">ID:</span> {meeting.student_id || 'N/A'}</p>
//                                                                             <p><span className="font-semibold">Name:</span> {meeting.student_name || 'N/A'}</p>
//                                                                             <p><span className="font-semibold">Email:</span> {meeting.student_email}</p>
//                                                                             <p><span className="font-semibold">Semester:</span> {meeting.student_semester}</p>
//                                                                             <p><span className="font-semibold">Department:</span> {meeting.student_department}</p>
//                                                                         </div>
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Teacher Details:</h4>
//                                                                             <p><span className="font-semibold">ID:</span> {meeting.teacher_id}</p>
//                                                                             <p><span className="font-semibold">Name:</span> {meeting.teacher_name || 'N/A'}</p>
//                                                                             <p><span className="font-semibold">Email:</span> {meeting.teacher_email}</p>
//                                                                             <p><span className="font-semibold">Designation:</span> {meeting.teacher_designation || 'N/A'}</p>
//                                                                             <p><span className="font-semibold">Department:</span> {meeting.teacher_department || 'N/A'}</p>
//                                                                             <p><span className="font-semibold">Course:</span> {meeting.course_code} - {meeting.course_title}</p>
//                                                                         </div>
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
//                                                                             <p><span className="font-semibold">Title:</span> {meeting.title}</p>
//                                                                             <p><span className="font-semibold">Reason:</span> {meeting.reason}</p>
//                                                                             {meeting.remarks && (
//                                                                                 <p><span className="font-semibold">Remarks:</span> {meeting.remarks}</p>
//                                                                             )}
//                                                                             <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(meeting.status)}</p>
//                                                                             {meeting.file_name && (
//                                                                                 <div className="flex items-center justify-between">
//                                                                                     <div>
//                                                                                         <span className="font-semibold">Attachment:</span>
//                                                                                         <span className="ml-1 text-sm truncate flex-1">{meeting.file_name}</span>
//                                                                                         <span className="ml-1 text-xs">({formatFileSize(meeting.file_size)})</span>
//                                                                                     </div>
//                                                                                     <button
//                                                                                         onClick={(e) => {
//                                                                                             e.stopPropagation();
//                                                                                             handleDownloadFile(meeting.id, meeting.file_name);
//                                                                                         }}
//                                                                                         className="px-3 py-2 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br rounded-lg text-sm"
//                                                                                     >
//                                                                                         <FaDownload />
//                                                                                     </button>
//                                                                                 </div>
//                                                                             )}
//                                                                             <p><span className="font-semibold">Requested on:</span> {format(new Date(meeting.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
//                                                                         </div>
//                                                                     </div>
//                                                                 </div>
//                                                             </motion.div>
//                                                         </td>

//                                                         {/* Content for medium screens */}
//                                                         <td colSpan="4" className="px-3 py-3 border hidden md:table-cell lg:hidden">
//                                                             <motion.div
//                                                                 initial={{ opacity: 0, height: 0 }}
//                                                                 animate={{ opacity: 1, height: 'auto' }}
//                                                                 exit={{ opacity: 0, height: 0 }}
//                                                                 transition={{ duration: 0.2 }}
//                                                                 className="overflow-hidden"
//                                                             >
//                                                                 <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                     <div className="grid grid-cols-1 gap-4">
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
//                                                                             <p><span className="font-semibold">ID:</span> {meeting.student_id || 'N/A'}</p>
//                                                                             <p><span className="font-semibold">Name:</span> {meeting.student_name || 'N/A'}</p>
//                                                                             <p><span className="font-semibold">Email:</span> {meeting.student_email}</p>
//                                                                             <p><span className="font-semibold">Semester:</span> {meeting.student_semester}</p>
//                                                                         </div>
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Teacher Details:</h4>
//                                                                             <p><span className="font-semibold">Name:</span> {meeting.teacher_name || 'N/A'}</p>
//                                                                             <p><span className="font-semibold">Email:</span> {meeting.teacher_email}</p>
//                                                                             <p><span className="font-semibold">Course:</span> {meeting.course_code}</p>
//                                                                         </div>
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
//                                                                             <p><span className="font-semibold">Title:</span> {meeting.title}</p>
//                                                                             <p><span className="font-semibold">Reason:</span> {meeting.reason}</p>
//                                                                             {meeting.remarks && (
//                                                                                 <p><span className="font-semibold">Remarks:</span> {meeting.remarks}</p>
//                                                                             )}
//                                                                             <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(meeting.status)}</p>
//                                                                             {meeting.file_name && (
//                                                                                 <div className="flex items-center justify-between">
//                                                                                     <div>
//                                                                                         <span className="font-semibold">Attachment:</span>
//                                                                                         <span className="ml-1 text-sm truncate flex-1">{meeting.file_name}</span>
//                                                                                         <span className="ml-1 text-xs">({formatFileSize(meeting.file_size)})</span>
//                                                                                     </div>
//                                                                                     <button
//                                                                                         onClick={(e) => {
//                                                                                             e.stopPropagation();
//                                                                                             handleDownloadFile(meeting.id, meeting.file_name);
//                                                                                         }}
//                                                                                         className="px-3 py-2 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br rounded-lg text-sm"
//                                                                                     >
//                                                                                         <FaDownload />
//                                                                                     </button>
//                                                                                 </div>
//                                                                             )}
//                                                                             <p><span className="font-semibold">Requested on:</span> {format(new Date(meeting.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
//                                                                         </div>
//                                                                     </div>
//                                                                 </div>
//                                                             </motion.div>
//                                                         </td>

//                                                         {/* Content for small screens */}
//                                                         <td colSpan="3" className="px-3 py-3 border table-cell md:hidden">
//                                                             <motion.div
//                                                                 initial={{ opacity: 0, height: 0 }}
//                                                                 animate={{ opacity: 1, height: 'auto' }}
//                                                                 exit={{ opacity: 0, height: 0 }}
//                                                                 transition={{ duration: 0.2 }}
//                                                                 className="overflow-hidden"
//                                                             >
//                                                                 <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
//                                                                     <div className="grid grid-cols-1 gap-4">
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Student Details:</h4>
//                                                                             <p><span className="font-semibold">ID:</span> {meeting.student_id || 'N/A'}</p>
//                                                                             <p><span className="font-semibold">Name:</span> {meeting.student_name || 'N/A'}</p>
//                                                                             <p><span className="font-semibold">Email:</span> {meeting.student_email}</p>
//                                                                             <p><span className="font-semibold">Semester:</span> {meeting.student_semester}</p>
//                                                                         </div>
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Teacher Details:</h4>
//                                                                             <p><span className="font-semibold">Name:</span> {meeting.teacher_name || 'N/A'}</p>
//                                                                             <p><span className="font-semibold">Email:</span> {meeting.teacher_email}</p>
//                                                                             <p><span className="font-semibold">Course:</span> {meeting.course_code}</p>
//                                                                         </div>
//                                                                         <div className="space-y-1.5">
//                                                                             <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
//                                                                             <p><span className="font-semibold">Title:</span> {meeting.title}</p>
//                                                                             <p><span className="font-semibold">Reason:</span> {meeting.reason}</p>
//                                                                             {meeting.remarks && (
//                                                                                 <p><span className="font-semibold">Remarks:</span> {meeting.remarks}</p>
//                                                                             )}
//                                                                             <p><span className="font-semibold mr-1">Status:</span> {getStatusBadge(meeting.status)}</p>
//                                                                             {meeting.file_name && (
//                                                                                 <div className="flex items-center justify-between">
//                                                                                     <div>
//                                                                                         <span className="font-semibold">Attachment:</span>
//                                                                                         <span className="ml-1 text-sm truncate flex-1">{meeting.file_name}</span>
//                                                                                         <span className="ml-1 text-xs">({formatFileSize(meeting.file_size)})</span>
//                                                                                     </div>
//                                                                                     <button
//                                                                                         onClick={(e) => {
//                                                                                             e.stopPropagation();
//                                                                                             handleDownloadFile(meeting.id, meeting.file_name);
//                                                                                         }}
//                                                                                         className="px-3 py-2 text-white bg-gradient-to-b from-teal-700 to-teal-950 hover:bg-gradient-to-br rounded-lg text-sm"
//                                                                                     >
//                                                                                         <FaDownload />
//                                                                                     </button>
//                                                                                 </div>
//                                                                             )}
//                                                                             <p><span className="font-semibold">Requested on:</span> {format(new Date(meeting.created_at), "MMMM d, yyyy 'at' h:mm a")}</p>
//                                                                         </div>
//                                                                     </div>
//                                                                 </div>
//                                                             </motion.div>
//                                                         </td>
//                                                     </tr>
//                                                 )}
//                                             </React.Fragment>
//                                         ))}
//                                     </tbody>
//                                 </table>
//                             </div>
//                         </div>
//                     )}
//                 </div>
//             </div>

//             {/* File Preview Modal */}
//             {previewFile && (
//                 <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
//                     <div className="bg-white p-4 rounded-lg max-w-xl max-h-[90vh] overflow-auto">
//                         <div className="flex justify-end items-center gap-5 mb-2">
//                             <button
//                                 onClick={() => setPreviewFile(null)}
//                                 className="text-gray-500 hover:text-gray-700"
//                             >
//                                 <FaTimes className="w-5 h-5" />
//                             </button>
//                         </div>
//                         {previewFile.type.startsWith('image/') ? (
//                             <img
//                                 src={URL.createObjectURL(previewFile)}
//                                 alt="Preview"
//                                 className="max-w-full max-h-[70vh]"
//                             />
//                         ) : (
//                             <div className="p-4 text-center">
//                                 <FaPaperclip className="mx-auto text-4xl text-gray-400 mb-5" />
//                                 <p className="text- font-bold px-3 mt-2">
//                                     {previewFile.name} ({formatFileSize(previewFile.size)})
//                                 </p>
//                                 <button
//                                     onClick={() => {
//                                         const url = URL.createObjectURL(previewFile);
//                                         const a = document.createElement('a');
//                                         a.href = url;
//                                         a.download = previewFile.name;
//                                         document.body.appendChild(a);
//                                         a.click();
//                                         URL.revokeObjectURL(url);
//                                         document.body.removeChild(a);
//                                     }}
//                                     className="mt-4 inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
//                                 >
//                                     <FaDownload className="mr-2" />
//                                     Download File
//                                 </button>
//                             </div>
//                         )}
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// };

// export default MeetingWithCourseTeacher;
