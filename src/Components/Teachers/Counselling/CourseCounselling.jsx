import { Helmet } from "react-helmet-async";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { FiX, FiUser, FiBook, FiMessageSquare, FiSend, FiClock, FiAlertTriangle } from "react-icons/fi";
import DropdownButton from "./DropdownButton";
import DropdownList from "./DropdownList";
import useDataFetch from "../../../Hooks/useDataFetch";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { FaTimesCircle } from "react-icons/fa";
import useHiddenFeatures from "../../../Hooks/useHiddenFeatures";
import { showAlert } from "../../../Utilities/alertConfig";

// // Custom SweetAlert2 configuration
// const showAlert = {
//     loading: () => {
//         return Swal.fire({
//             title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-[#0d9488]">Processing<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
//             html: 'Please wait while we submit your request.',
//             icon: 'info',
//             iconColor: '#0d9488',
//             allowOutsideClick: false,
//             showConfirmButton: false,
//             backdrop: `
//                 url("/images/confetti-teal.svg")
//                 rgba(16,185,129,0.1)
//                 no-repeat
//                 center top
//             `,
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 htmlContainer: 'text-base text-gray-700',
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
//     },
//     success: (title, text) => {
//         Swal.fire({
//             title: title,
//             text: text,
//             icon: "success",
//             iconColor: '#0d9488',
//             showConfirmButton: false,
//             timer: 2000,
//             backdrop: `
//                     url("/images/confetti-teal.svg")
//                     rgba(16,185,129,0.1)
//                     no-repeat
//                     center top
//                 `,
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
//                 htmlContainer: 'text-base text-gray-700',
//             }
//         });
//         // Swal.fire({
//         //     title: title,
//         //     text: text,
//         //     icon: 'success',
//         //     background: '#f0fdfa',
//         //     color: '#134e4a',
//         //     iconColor: '#0d9488',
//         //     confirmButtonText: 'OK',
//         //     width: '32rem',
//         //     padding: '2rem',
//         //     backdrop: `
//         //         rgba(16,185,129,0.1)
//         //         url("/images/confetti-teal.svg")
//         //         center top
//         //         no-repeat
//         //     `,
//         //     customClass: {
//         //         container: 'z-[99999]',
//         //         popup: 'rounded-2xl shadow-xl border border-white/30',
//         //         title: 'text-2xl font-bold text-teal-800',
//         //         htmlContainer: 'text-gray-700',
//         //         confirmButton: `
//         //             bg-gradient-to-r from-teal-600 to-teal-500
//         //             text-white font-medium py-2.5 px-6 rounded-lg
//         //             shadow-md hover:shadow-lg transition-all duration-300
//         //             focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-opacity-50
//         //         `,
//         //         closeButton: `
//         //             hover:bg-teal-100/50 rounded-full p-1 transition-colors
//         //         `
//         //     },
//         //     buttonsStyling: false,
//         //     showClass: {
//         //         popup: 'animate__animated animate__fadeInDown animate__faster'
//         //     },
//         //     hideClass: {
//         //         popup: 'animate__animated animate__fadeOutUp animate__faster'
//         //     }
//         // });
//     },
//     warning: (title, text) => {
//         Swal.fire({
//             title: title,
//             text: text,
//             icon: 'warning',
//             background: '#fffbeb',
//             color: '#78350f',
//             iconColor: '#d97706',
//             confirmButtonText: 'Got it!',
//             width: '32rem',
//             padding: '2rem',
//             customClass: {
//                 confirmButton: `
//                         bg-gradient-to-r from-amber-500 to-amber-600
//                         text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
//                         transition-all duration-300 focus:outline-none focus:ring-2
//                         focus:ring-red-600 focus:ring-opacity-50
//                     `,
//                 popup: 'rounded-2xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#d97706]',
//                 htmlContainer: 'text-base text-gray-700',
//             },
//             backdrop: `
//                 rgba(251,191,36,0.1)
//                 center top
//                 no-repeat
//             `,
//             buttonsStyling: false
//         });
//     },
//     error: (title, text) => {
//         Swal.fire({
//             title: title,
//             text: text,
//             icon: 'error',
//             background: '#fef2f2',
//             color: '#9f1d24',
//             iconColor: '#dc2626',
//             confirmButtonText: 'Try again',
//             width: '32rem',
//             padding: '2rem',
//             customClass: {
//                 confirmButton: `
//                         bg-gradient-to-r from-red-500 to-red-600 text-sm md:text-base
//                         text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
//                         transition-all duration-300 focus:outline-none focus:ring-2
//                         focus:ring-red-600 focus:ring-opacity-50
//                     `,
//                 popup: 'rounded-2xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#dc2626]',
//                 htmlContainer: 'text-base text-gray-700',
//             },
//             backdrop: `
//                 rgba(226, 55, 68, 0.1)
//                 center top
//                 no-repeat
//             `,
//             buttonsStyling: false
//         });
//     }
// };

// Generate Automatically Semester
const generateSeasonalSemesters = () => {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();
    const START_YEAR = 2025;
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

    for (let year = currentYear + 1; year >= START_YEAR; year--) {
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

const CourseCounselling = () => {
    const location = useLocation();
    const axiosSecure = useAxiosSecure();
    const { user, unreadMessageCount, pendingRequest, totalUnreadRequestFromMentorCount } = useDataFetch();
    const { isMentor } = useHiddenFeatures();
    const navigate = useNavigate();

    // Scroll to top on component mount and route change
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [location.pathname]);

    const [isIntroModalOpen, setIsIntroModalOpen] = useState(false);
    const [selectedSemester, setSelectedSemester] = useState("");
    const [studentId, setStudentId] = useState("");
    const [studentName, setStudentName] = useState("");
    const [studentData, setStudentData] = useState(null);
    const [showReasonDropdown, setShowReasonDropdown] = useState(false);
    const [selectedReason, setSelectedReason] = useState("");
    const [showSemesterDropdown, setShowSemesterDropdown] = useState(false);
    const [students, setStudents] = useState([]);
    const [error, setError] = useState(null);
    const [isStudentIdFocused, setIsStudentIdFocused] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [counsellingTitle, setCounsellingTitle] = useState("");
    const [counsellingDetails, setCounsellingDetails] = useState("");
    const [isTitleFocused, setIsTitleFocused] = useState(false);
    const [isDetailsFocused, setIsDetailsFocused] = useState(false);
    const [searchingStudent, setSearchingStudent] = useState(false);
    const [isSemesterManuallySelected, setIsSemesterManuallySelected] = useState(false);

    const reasons = [
        "Result",
        "Registration",
        "Attendance",
        "Class Monitoring",
        "Academic Discussion",
        "Personal Dialogue",
        "Motivational Talk",
        "Career Building",
        "Payment Due",
        "Extracurricular Activities"
    ];

    const semesters = generateSeasonalSemesters();

    const fetchStudents = async (semester = "") => {
        try {
            const response = await axiosSecure.get("/users");
            const studentUsers = response.data.filter(user =>
                user.role === "student" &&
                (!semester || user.semester === semester)
            );
            setStudents(studentUsers);
        } catch (err) {
            console.error("Error fetching students:", err);
            setError("Failed to load student data");
            showAlert.error("Error", "Failed to load student data");
        }
    };

    useEffect(() => {
        fetchStudents(); // Initial fetch without semester filter
    }, [axiosSecure]);

    useEffect(() => {
        if (studentId && students.length > 0) {
            setSearchingStudent(true);
            const foundStudent = students.find(student =>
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
                    setStudentName("Not found");
                    setStudentData(null);
                    if (!isSemesterManuallySelected) {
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
            if (!isSemesterManuallySelected) {
                setSelectedSemester("");
            }
        }
    }, [studentId, students, selectedSemester, isSemesterManuallySelected]);

    const handleSemesterSelect = (semester) => {
        setSelectedSemester(semester);
        setShowSemesterDropdown(false);
        setIsSemesterManuallySelected(true);
        fetchStudents(semester); // Fetch students for the selected semester
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!selectedSemester || !studentId || !selectedReason || !counsellingTitle || !counsellingDetails) {
            setError("Please fill all required fields");
            showAlert.warning("Incomplete Form", "Please fill all required fields");
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        try {
            setSubmitting(true);
            showAlert.loading();
            setError(null); // Clear any previous errors

            const requestData = {
                student_user_id: studentData?.user_id,
                student_name: studentName,
                student_email: studentData?.email,
                student_phone: studentData?.phone_number,
                student_department: studentData?.department,
                semester: selectedSemester,
                mentor_user_id: user?.user_id || user?.id || "Not assigned",
                mentor_name: studentData?.mentor_name || "Not assigned",
                mentor_email: user?.email || "Not assigned",
                mentor_phone: user?.phone_number || "Not assigned",
                mentor_designation: user?.designation || "Not assigned",
                mentor_department: user?.department || "Not assigned",
                reason: selectedReason,
                counselling_title: counsellingTitle,
                counselling_details: counsellingDetails,
                request_date: new Date().toISOString()
            };

            await axiosSecure.post("/counselling-requests", requestData);
            showAlert.success("Success!", "Counselling request submitted successfully!");

            // Reset form
            setStudentId("");
            setSelectedReason("");
            setSelectedSemester("");
            setIsSemesterManuallySelected(false);
            setCounsellingTitle("");
            setCounsellingDetails("");
            setIsTitleFocused(false);
            setIsDetailsFocused(false);

            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
            console.error("Error submitting request:", err);
            setError(err.response?.data?.message || "Failed to submit request. Please try again.");
            showAlert.error("Error", err.response?.data?.message || "Failed to submit request. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    // Check if any field has content
    const hasContent =
        studentId ||
        selectedSemester ||
        selectedReason ||
        counsellingTitle ||
        counsellingDetails;

    const handleCancel = () => {
        setStudentId("");
        setSelectedReason("");
        setSelectedSemester("");
        setIsSemesterManuallySelected(false);
        setCounsellingTitle("");
        setCounsellingDetails("");
        setIsTitleFocused(false);
        setIsDetailsFocused(false);
        setError(null);

        toast.success("Form cleared", {
            icon: <FaTimesCircle className="text-red-600 text-lg" />,
            style: {
                background: '#f0fdf4',
                // color: '#166534',
            },
        });
    };

    return (
        <div className='pt-16 pb-8 min-h-screen'>
            <Helmet>
                <title>Course Counselling | Smart Mentoring System</title>
            </Helmet>

            {/* Top Title and Instruction Button */}
            <div className="bg-teal-50 px-3 py-2 mb-5 shadow-md">
                <div className="container mx-auto">
                    <div className="flex justify-between items-center ">
                        <h2 className="text-lg md:text-2xl font-bold text-teal-800">
                            Course Counselling
                        </h2>
                        <motion.button
                            onClick={() => setIsIntroModalOpen(true)}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.98 }}
                            className="px-2 py-1 bg-gradient-to-t from-teal-800 to-teal-900 text-sm md:text-lg text-white font-bold rounded-md hover:shadow-lg transition-all duration-300 flex items-center shadow-md"
                        >
                            <FiMessageSquare className="hidden md:block mr-2" />
                            Instruction
                        </motion.button>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-3">
                {/* Two Counselling Button */}
                {isMentor &&
                    <div className="flex flex-col md:flex-row justify-center gap-5 mb-5">
                        <motion.button
                            onClick={() => navigate('/courseCounselling/requestToMentor')}
                            whileTap={{ scale: 0.98 }}
                            className="relative px-5 py-2.5 font-semibold flex justify-center items-center rounded-lg bg-white text-teal-700 cursor-pointer border border-teal-500 hover:bg-gradient-to-l from-teal-700 to-teal-950 hover:text-white shadow-md transition-all duration-300"
                        >
                            <FiUser className="hidden md:block mr-2" />
                            Counselling Request to Mentor
                            {totalUnreadRequestFromMentorCount > 0 && (
                                <div className="absolute -top-1 -right-1 flex items-center justify-center">
                                    {/* Ping animation */}
                                    <span className="absolute w-5 h-5 bg-red-600 rounded-full opacity-75 animate-ping"></span>

                                    {/* Badge count */}
                                    <span className="relative bg-red-600 text-white text-xs font-semibold rounded-full h-5 w-5 flex items-center justify-center">
                                        {totalUnreadRequestFromMentorCount > 9 ? "9+" : totalUnreadRequestFromMentorCount}
                                    </span>
                                </div>
                            )}
                        </motion.button>

                        <motion.button
                            onClick={() => navigate('/courseCounselling/requestFromMentor')}
                            whileTap={{ scale: 0.98 }}
                            className="relative px-5 py-2.5 font-semibold flex justify-center items-center rounded-lg bg-white text-teal-700 cursor-pointer border border-teal-500 hover:bg-gradient-to-r from-teal-700 to-teal-950 hover:text-white shadow-md transition-all duration-300"
                        >
                            <FiUser className="hidden md:block mr-2" />
                            Counselling Request from Mentor
                            {pendingRequest > 0 && (
                                <div className="absolute -top-1 -right-1 flex items-center justify-center">
                                    {/* Ping animation */}
                                    <span className="absolute w-5 h-5 bg-red-600 rounded-full opacity-75 animate-ping"></span>

                                    {/* Badge count */}
                                    <span className="relative bg-red-600 text-white text-xs font-semibold rounded-full h-5 w-5 flex items-center justify-center">
                                        {pendingRequest > 9 ? "9+" : pendingRequest}
                                    </span>
                                </div>
                            )}
                        </motion.button>
                    </div>
                }

                {/* Error */}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="bg-red-50/80 backdrop-blur-sm border-l-4 border-red-500 text-red-700 p-2 md:p-4 mb-5 rounded-lg shadow"
                        role="alert"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center">
                                <FiAlertTriangle className="hidden md:block h-5 w-5 mr-2" />
                                <p className="font-medium">{error}</p>
                            </div>
                            <button
                                onClick={() => setError(null)}
                                className="text-red-700 hover:text-red-900"
                                aria-label="Dismiss error"
                            >
                                <FiX className="h-5 w-5" />
                            </button>
                        </div>
                    </motion.div>
                )}

                {/* Counselling Form */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-white/90 backdrop-blur-sm p-4 lg:p-7 rounded-2xl customized-shadow border border-white/30"
                >
                    {/* Form Title */}
                    <h3 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 flex items-center">
                        <span className="bg-teal-100/50 p-2 rounded-lg mr-3 backdrop-blur-sm">
                            <FiBook className="text-teal-600" />
                        </span>
                        Request Counselling Session
                    </h3>

                    <div className="grid grid-cols-1 lg:grid-cols-3 lg:gap-8">
                        <div className="col-span-1">
                            {/* Student ID */}
                            <div className="mb-6">
                                <label className="block font-medium mb-2">
                                    Student ID <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <FiUser className="h-9 w-9 text-teal-600 mr-5 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm" />
                                    </div>
                                    <input
                                        type="text"
                                        value={studentId}
                                        onChange={(e) => setStudentId(e.target.value)}
                                        onFocus={() => setIsStudentIdFocused(true)}
                                        onBlur={() => setIsStudentIdFocused(false)}
                                        className="block w-full pl-[60px] pr-3 py-3 rounded-lg placeholder:text-gray-500 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        placeholder={!isStudentIdFocused && studentId === "" ? "Enter Student ID" : ""}
                                    />
                                </div>
                            </div>

                            {/* Select Semester */}
                            {/* <div className="mb-6">
                                <label className="block font-medium mb-2 ml-1">
                                    Select Semester <span className="text-red-500">*</span>
                                </label>
                                <div onClick={() => setShowSemesterDropdown(true)}>
                                    <DropdownButton
                                        isOpen={showSemesterDropdown}
                                        onClick={() => { }}
                                        selectedValue={selectedSemester}
                                        placeholder="Select Semester"
                                        icon={<FiCalendar />}
                                    />
                                </div>

                                <DropdownList
                                    items={semesters.map(sem => sem.value)}
                                    isVisible={showSemesterDropdown}
                                    onSelect={handleSemesterSelect}
                                    onClose={() => setShowSemesterDropdown(false)}
                                    selectedValue={selectedSemester}
                                    title="Select Semester"
                                />
                            </div> */}

                            {searchingStudent ? (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    transition={{ duration: 0.3 }}
                                    className="mb-6 bg-teal-50 p-4 rounded-lg border border-teal-100 customized-shadow"
                                >
                                    <div className="flex justify-center items-center text-teal-700">
                                        <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        <span>Searching for student...</span>
                                    </div>
                                </motion.div>
                            ) : studentName && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    transition={{ duration: 0.3 }}
                                    className={`mb-6 p-3 rounded-lg customized-shadow ${studentData ? 'bg-teal-50 border-teal-200' : 'bg-red-50 border-red-200 italic'}`}
                                >
                                    {/* Check if student data is mostly unavailable */}
                                    {(!studentData?.email && !studentData?.mentor_name && !studentData?.semester && !studentData?.department) ? (
                                        <div className="text-red-700">
                                            <div className="flex items-center">
                                                <FiAlertTriangle className="h-4 w-4 mr-2 flex-shrink-0" />
                                                <p className="font-semibold">Student Not Found</p>
                                            </div>
                                            <p className="text-sm text-red-600 mt-1">
                                                <strong>**</strong> No student found with this ID. Please check the Student ID and try again or please contact the administration.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm font-medium italic break-all">
                                            <div>
                                                <p className="pb-0.5 text-xs">Student Name</p>
                                                <p className="text-teal-800 font-semibold">{studentName}</p>
                                            </div>
                                            <div>
                                                <p className="pb-0.5 text-xs">Current Semester</p>
                                                <p className={`font-semibold ${studentData?.semester ? "text-teal-800" : "text-red-600"}`}>
                                                    {studentData?.semester || "Not found"}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="pb-0.5 text-xs">Student Email</p>
                                                <p className={`font-semibold ${studentData?.email ? "text-teal-800" : "text-red-600"}`}>
                                                    {studentData?.email || "Not found"}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="pb-0.5 text-xs">Mentor Name</p>
                                                <p className={`font-semibold ${studentData?.mentor_name ? "text-teal-800" : "text-red-600"}`}>
                                                    {studentData?.mentor_name || "Not assigned"}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="pb-0.5 text-xs">Mentor Id</p>
                                                <p className={`font-semibold ${studentData?.mentor_id ? "text-teal-800" : "text-red-600"}`}>
                                                    {studentData?.mentor_id || "Not assigned"}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="pb-0.5 text-xs">Mentor Email</p>
                                                <p className={`font-semibold ${studentData?.mentor_email ? "text-teal-800" : "text-red-600"}`}>
                                                    {studentData?.mentor_email || "Not assigned"}
                                                </p>
                                            </div>
                                            <div className="md:col-span-3">
                                                <p className="pb-0.5 text-xs">Department</p>
                                                <p className={`font-semibold whitespace-normal truncate ${studentData?.department ? "text-teal-800" : "text-red-600"}`}>
                                                    {studentData?.department || "Not found"}
                                                </p>
                                            </div>

                                            {/* Show warning if critical data is missing */}
                                            {(!studentData?.mentor_name || !studentData?.mentor_email || !studentData?.mentor_id) && (
                                                <div className="md:col-span-3 mt-2 p-2 bg-amber-50 border border-amber-200 rounded-lg">
                                                    <div className="flex items-center text-amber-700">
                                                        <FiAlertTriangle className="h-4 w-4 mr-2 flex-shrink-0" />
                                                        <p className="text-sm">
                                                            {!studentData?.mentor_name && !studentData?.mentor_email || !studentData?.mentor_id
                                                                ? "Mentor not assigned. Please contact the administration."
                                                                : "Mentor information is incomplete."}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </motion.div>
                            )}

                            {/* Counselling Reason */}
                            <div className="mb-6">
                                <label className="block font-medium mb-2 ml-1">
                                    Counselling Reason <span className="text-red-500">*</span>
                                </label>
                                <div onClick={() => setShowReasonDropdown(true)}>
                                    <DropdownButton
                                        isOpen={showReasonDropdown}
                                        onClick={() => { }}
                                        selectedValue={selectedReason}
                                        placeholder="Select Counselling Reason"
                                        icon={<FiMessageSquare />}
                                    />
                                </div>
                                <DropdownList
                                    items={reasons}
                                    isVisible={showReasonDropdown}
                                    onSelect={(reason) => {
                                        setSelectedReason(reason);
                                    }}
                                    onClose={() => setShowReasonDropdown(false)}
                                    selectedValue={selectedReason}
                                    title="Select Counselling Reason"
                                />
                            </div>
                        </div>

                        {/* Counselling Title */}
                        <div className="col-span-2">
                            {/* Counselling Title */}
                            <div className="mb-6">
                                <label className="block font-medium mb-2">
                                    Counselling Title <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <FiBook className="h-9 w-9 text-teal-600 mr-5 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm" />
                                    </div>
                                    <input
                                        type="text"
                                        value={counsellingTitle}
                                        onChange={(e) => setCounsellingTitle(e.target.value)}
                                        onFocus={() => setIsTitleFocused(true)}
                                        onBlur={() => setIsTitleFocused(false)}
                                        className="block w-full pl-14 pr-3 py-3 rounded-lg placeholder:text-gray-500 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        placeholder={!isTitleFocused && counsellingTitle === "" ? "Enter a title for Counselling Request" : ""}
                                    />
                                </div>
                            </div>

                            {/* Counselling Details */}
                            <div className="mb-8">
                                <label className="block font-medium mb-2">
                                    Counselling Details <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <div className="absolute top-2 left-3">
                                        <FiMessageSquare className="h-9 w-9 text-teal-600 mr-5 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm" />
                                    </div>
                                    <textarea
                                        rows={6}
                                        value={counsellingDetails}
                                        onChange={(e) => setCounsellingDetails(e.target.value)}
                                        onFocus={() => setIsDetailsFocused(true)}
                                        onBlur={() => setIsDetailsFocused(false)}
                                        className="block w-full pl-14 pr-3 py-3 rounded-lg placeholder:text-gray-500 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        placeholder={!isDetailsFocused && counsellingDetails === "" ? "Describe counselling request in detail" : ""}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-between lg:justify-end gap-5 mt-3">
                        {hasContent && (
                            <motion.button
                                type="button"
                                onClick={handleCancel}
                                whileTap={{ scale: 0.98 }}
                                className="px-4 py-2 bg-gray-200 text-gray-700 font-medium rounded-md shadow-md hover:bg-gray-300 transition-all duration-300"
                            >
                                Cancel
                            </motion.button>
                        )}

                        <motion.button
                            onClick={handleSubmit}
                            whileTap={{ scale: 0.99 }}
                            className="px-4 py-2 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-md shadow-xl transition-all duration-300 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                            disabled={
                                !selectedSemester ||
                                !studentId ||
                                !selectedReason ||
                                !counsellingTitle ||
                                !counsellingDetails ||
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
                                    Submit Request
                                </>
                            )}
                        </motion.button>
                    </div>
                </motion.div>

                {/* Counselling History Button */}
                <div className="flex justify-start mt-8">
                    <motion.button
                        onClick={() => {
                            navigate('/courseCounselling/counselingHistory');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="relative px-4 py-2 bg-white text-teal-700 hover:bg-gradient-to-b from-teal-700 to-teal-950 hover:text-white font-medium rounded-lg shadow-lg flex items-center border border-teal-500"
                    >
                        <FiClock className="mr-2" />
                        View Counselling History
                        {unreadMessageCount > 0 && (
                            <div className="absolute -top-1 -right-1 flex items-center justify-center">
                                {/* Ping animation */}
                                <span className="absolute w-5 h-5 bg-red-600 rounded-full opacity-75 animate-ping"></span>

                                {/* Badge count */}
                                <span className="relative bg-red-600 text-white text-xs font-semibold rounded-full h-5 w-5 flex items-center justify-center">
                                    {unreadMessageCount > 9 ? "9+" : unreadMessageCount}
                                </span>
                            </div>
                        )}
                    </motion.button>
                </div>
            </div>

            {/* Instruction Modal */}
            <AnimatePresence>
                {isIntroModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-3 z-50"
                        onClick={() => setIsIntroModalOpen(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 1, y: 20 }}
                            className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-2xl max-w-4xl w-full max-h-[70vh] md:max-h-[90vh] overflow-y-auto border border-white/30"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="p-5">
                                <div className="flex justify-between items-start mb-6">
                                    <h3 className="text-xl md:text-2xl font-bold text-teal-800">About Course Counselling</h3>
                                    <button
                                        onClick={() => setIsIntroModalOpen(false)}
                                        className="text-gray-500 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100/50"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>

                                <div className="space-y-5 text-gray-700">
                                    <div className="flex items-start">
                                        <div className="bg-teal-100/50 p-2 rounded-xl mr-3 mt-1 backdrop-blur-sm">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-teal-600" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                        <p>
                                            Our <span className="font-semibold text-teal-700">Course Counselling</span> service connects students with experienced mentors for personalized academic guidance through scheduled one-on-one sessions.
                                        </p>
                                    </div>
                                    <div className="flex items-start">
                                        <div className="bg-teal-100/50 p-2 rounded-xl mr-3 mt-1 backdrop-blur-sm">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-teal-600" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                        <p>
                                            <span className="font-semibold text-teal-700">Request to Mentor:</span> Initiate a counselling session by selecting your current semester, providing your student ID, and specifying the reason for counselling. Your assigned mentor will be notified automatically.
                                        </p>
                                    </div>
                                    <div className="flex items-start">
                                        <div className="bg-teal-100/50 p-2 rounded-xl mr-3 mt-1 backdrop-blur-sm">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-teal-600" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                        <p>
                                            <span className="font-semibold text-teal-700">Request from Mentor:</span> View and respond to invitations for group sessions or individual follow-ups initiated by your mentor. You'll receive notifications when new requests are available.
                                        </p>
                                    </div>
                                    <div className="flex items-start">
                                        <div className="bg-teal-100/50 p-2 rounded-xl mr-3 mt-1 backdrop-blur-sm">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-teal-600" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                        <p>
                                            All counselling sessions are tracked in your academic profile, creating a comprehensive record for future reference and progress monitoring. You can review past sessions and mentor recommendations anytime.
                                        </p>
                                    </div>
                                </div>

                                <div className="pt-5 border-t border-gray-200/50">
                                    <motion.button
                                        onClick={() => setIsIntroModalOpen(false)}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        className="px-5 py-2.5 bg-gradient-to-r from-teal-700 to-teal-800 text-white rounded-lg hover:shadow-lg transition-all duration-300 w-full font-medium"
                                    >
                                        Got It!
                                    </motion.button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CourseCounselling;


// {/* Two Counselling Button */ }
// <div className="flex justify-center mb-5">
//     <div className="inline-flex rounded-lg shadow-sm overflow-hidden" role="group">
//         <motion.button
//             onClick={() => handleTabChange("toMentor")}
//             whileTap={{ scale: 0.98 }}
//             className={`px-5 py-2 text-xs md:text-base font-medium transition-all duration-300 flex items-center ${activeTab === "toMentor"
//                 ? 'bg-gradient-to-r from-teal-700 to-teal-500 text-white shadow-lg'
//                 : 'bg-white text-teal-800 hover:bg-gray-50 shadow-md'
//                 }`}
//         >
//             <FiUser className="hidden md:block mr-2" />
//             Counselling Request to Mentor
//         </motion.button>
//         <motion.button
//             onClick={() => handleTabChange("fromMentor")}
//             whileTap={{ scale: 0.98 }}
//             className={`px-5 py-2 text-xs md:text-base font-medium transition-all duration-300 flex items-center ${activeTab === "fromMentor"
//                 ? 'bg-gradient-to-r from-teal-500 to-teal-700 text-white shadow-lg'
//                 : 'bg-white text-teal-800 hover:bg-gray-50 shadow-md'
//                 }`}
//         >
//             <FiUser className="hidden md:block mr-2" />
//             Counselling Request from Mentor
//         </motion.button>
//     </div>
// </div>