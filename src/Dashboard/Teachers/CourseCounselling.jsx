import { Helmet } from "react-helmet-async";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { FiChevronDown, FiCheck, FiX, FiCalendar, FiUser, FiBook, FiMessageSquare, FiSend } from "react-icons/fi";

const CourseCounselling = () => {
    const axiosSecure = useAxiosSecure();
    const [isIntroModalOpen, setIsIntroModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState("toMentor");
    const [selectedSemester, setSelectedSemester] = useState("");
    const [studentId, setStudentId] = useState("");
    const [studentName, setStudentName] = useState("");
    const [studentData, setStudentData] = useState(null);
    const [showReasonDropdown, setShowReasonDropdown] = useState(false);
    const [selectedReason, setSelectedReason] = useState("");
    const [showSemesterDropdown, setShowSemesterDropdown] = useState(false);
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [additionalNotes, setAdditionalNotes] = useState("");

    // Sample data
    const reasons = [
        "Academic Discussion",
        "Personal Dialogue",
        "Career Building",
        "Motivational Talk",
        "Class Monitoring",
        "Registration",
        "Result",
        "Attendance",
        "Payment Due",
        "Extracurricular Activities"
    ];

    const semesters = [
        "Spring 2023",
        "Summer 2023",
        "Fall 2023",
        "Spring 2024",
        "Summer 2024",
        "Fall 2024"
    ];

    // Custom Dropdown Components with Modal Design
    const DropdownButton = ({ isOpen, onClick, selectedValue, placeholder, icon }) => (
        <motion.button
            onClick={onClick}
            whileTap={{ scale: 0.98 }}
            className={`w-full px-4 py-3 text-left rounded-xl transition-all duration-300 flex items-center justify-between bg-white/80 backdrop-blur-sm border border-white/30
            ${isOpen ? "ring-2 ring-teal-400/20 shadow-xl" : "shadow-lg hover:shadow-xl"}`}
            style={{
                boxShadow: isOpen
                    ? "0 10px 25px -5px rgba(16, 185, 129, 0.1)"
                    : "0 4px 6px -1px rgba(0, 0, 0, 0.2)"
            }}
        >
            <div className="flex items-center">
                <span className="text-teal-600 mr-3 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm">
                    {icon}
                </span>
                <span className={`${selectedValue ? "text-gray-800 font-medium" : "text-gray-500"}`}>
                    {selectedValue || placeholder}
                </span>
            </div>
            <motion.span
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={{ duration: 0.3 }}
                className="text-gray-500"
            >
                <FiChevronDown className="h-6 w-6 text-black" />
            </motion.span>
        </motion.button>
    );

    // Modal Dropdown List
    const DropdownList = ({ items, isVisible, onSelect, selectedValue, onClose, title }) => (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ type: "spring", damping: 20, stiffness: 300 }}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/30 backdrop-blur-sm"
                    onClick={onClose}
                >
                    <motion.div
                        className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[50vh] flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ y: 20 }}
                        animate={{ y: 0 }}
                        exit={{ y: 20 }}
                    >
                        <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center z-10 rounded-t-lg">
                            <h3 className="font-medium text-gray-800">{title}</h3>
                            <button
                                onClick={onClose}
                                className="text-gray-500 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100"
                            >
                                <FiX className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="overflow-y-auto flex-1">
                            <div className="p-2">
                                {items.map((item, index) => (
                                    <motion.div
                                        key={item}
                                        onClick={() => {
                                            onSelect(item);
                                            onClose();
                                        }}
                                        className={`px-6 py-3 cursor-pointer transition-all duration-200 flex items-center rounded-lg mx-2 my-1
                                        ${selectedValue === item
                                                ? "bg-gradient-to-r from-teal-50/80 to-teal-100/80 text-teal-800 font-medium"
                                                : "hover:bg-gray-50/80 hover:font-bold text-gray-700"
                                            }`}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                    >
                                        <span className="flex-grow">{item}</span>
                                        {selectedValue === item && (
                                            <span className="bg-teal-100/80 p-1 rounded-full">
                                                <FiCheck className="h-4 w-4 text-teal-600" />
                                            </span>
                                        )}
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                        <div className="sticky bottom-0 bg-gradient-to-t from-white to-white/80 p-2 border-t text-center rounded-b-lg">
                            <p className="text-xs text-gray-500">{items.length} options available</p>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );

    // Fetch students data
    useEffect(() => {
        const fetchStudents = async () => {
            try {
                setLoading(true);
                const response = await axiosSecure.get("/users");
                const studentUsers = response.data.filter(user => user.role === "student");
                setStudents(studentUsers);
                setLoading(false);
            } catch (err) {
                console.error("Error fetching students:", err);
                setError("Failed to load student data");
                setLoading(false);
            }
        };

        fetchStudents();
    }, [axiosSecure]);

    // Find student when ID changes
    useEffect(() => {
        if (studentId && students.length > 0) {
            const foundStudent = students.find(student =>
                student.user_id === studentId ||
                student.id.toString() === studentId
            );

            if (foundStudent) {
                setStudentName(`${foundStudent.first_name} ${foundStudent.last_name}`);
                setStudentData(foundStudent);
                if (foundStudent.semester && !selectedSemester) {
                    setSelectedSemester(foundStudent.semester);
                }
            } else {
                setStudentName("Student not found");
                setStudentData(null);
            }
        } else {
            setStudentName("");
            setStudentData(null);
        }
    }, [studentId, students, selectedSemester]);

    // Submit form
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!selectedSemester || !studentId || !selectedReason) {
            alert("Please fill all required fields");
            return;
        }

        try {
            const requestData = {
                student_id: studentData?.id,
                student_user_id: studentData?.user_id,
                student_name: studentName,
                semester: selectedSemester,
                reason: selectedReason,
                additional_notes: additionalNotes,
                status: "pending",
                request_date: new Date().toISOString(),
                mentor_id: studentData?.mentor_id || null,
                mentor_name: studentData?.mentor_name || "Not assigned"
            };

            const response = await axiosSecure.post("/counselling-requests", requestData);
            alert("Counselling request submitted successfully!");
            // Reset form
            setStudentId("");
            setSelectedReason("");
            setSelectedSemester("");
            setAdditionalNotes("");
        } catch (err) {
            console.error("Error submitting request:", err);
            alert("Failed to submit request. Please try again.");
        }
    };

    return (
        <div className='pt-16 pb-8 min-h-screen'>
            <Helmet>
                <title>Course Counselling | Smart Mentoring System</title>
            </Helmet>

            {/* Title */}
            <div className="flex flex-row justify-between lg:justify-around items-center text-teal-800 bg-teal-50 p-3 px-5 mb-16 gap-4">
                <h2 className="text-xl md:text-3xl font-bold text-teal-800">
                    Course Counselling
                </h2>
                <motion.button
                    onClick={() => setIsIntroModalOpen(true)}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    className="px-5 py-2.5 bg-gradient-to-r from-teal-700 to-teal-600 md:text-lg text-white font-bold rounded-lg 
                        hover:shadow-lg transition-all duration-300 flex items-center shadow-md"
                >
                    <FiMessageSquare className="mr-2" />
                    Instruction
                </motion.button>
            </div>


            <div className="max-w-6xl mx-auto px-5">
                {/* Tab Buttons */}
                <div className="flex justify-center mb-8">
                    <div className="inline-flex rounded-xl shadow-sm overflow-hidden" role="group">
                        <motion.button
                            onClick={() => setActiveTab("toMentor")}
                            whileTap={{ scale: 0.98 }}
                            className={`px-6 py-3 text-sm md:text-base font-medium transition-all duration-300 flex items-center ${activeTab === "toMentor"
                                ? 'bg-gradient-to-r from-teal-700 to-teal-600 text-white shadow-lg'
                                : 'bg-white text-teal-800 hover:bg-gray-50 shadow-md'
                                }`}
                        >
                            <FiUser className="mr-2" />
                            Request to Mentor
                        </motion.button>
                        <motion.button
                            onClick={() => setActiveTab("fromMentor")}
                            whileTap={{ scale: 0.98 }}
                            className={`px-6 py-3 text-sm md:text-base font-medium transition-all duration-300 flex items-center ${activeTab === "fromMentor"
                                ? 'bg-gradient-to-r from-teal-700 to-teal-600 text-white shadow-lg'
                                : 'bg-white text-teal-800 hover:bg-gray-50 shadow-md'
                                }`}
                        >
                            <FiUser className="mr-2" />
                            Request from Mentor
                        </motion.button>
                    </div>
                </div>

                {/* Loading and Error States */}
                {loading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-12"
                    >
                        <div className="inline-block animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-teal-600"></div>
                        <p className="mt-3 text-teal-700 font-medium">Loading student data...</p>
                    </motion.div>
                )}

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
                {activeTab === "toMentor" && !loading && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="bg-white/90 backdrop-blur-sm p-5 lg:p-8 rounded-2xl shadow-xl border border-white/30 mb-8"
                    >
                        <h3 className="text-xl md:text-2xl font-bold text-teal-800 mb-8 flex items-center">
                            <span className="bg-teal-100/50 p-2 rounded-xl mr-3 backdrop-blur-sm">
                                <FiBook className="text-teal-600" />
                            </span>
                            Request Counselling Session
                        </h3>

                        {/* Semester Selection */}
                        <div className="mb-8">
                            <label className="block text-sm font-medium text-gray-700 mb-2 ml-1">
                                Select Semester <span className="text-red-500">*</span>
                            </label>
                            <div onClick={() => setShowSemesterDropdown(true)}>
                                <DropdownButton
                                    isOpen={showSemesterDropdown}
                                    onClick={() => { }}
                                    selectedValue={selectedSemester}
                                    placeholder="Select your semester"
                                    icon={<FiCalendar />}
                                />
                            </div>
                            <DropdownList
                                items={semesters}
                                isVisible={showSemesterDropdown}
                                onSelect={(semester) => {
                                    setSelectedSemester(semester);
                                }}
                                onClose={() => setShowSemesterDropdown(false)}
                                selectedValue={selectedSemester}
                                title="Select Semester"
                            />
                        </div>

                        {/* Student ID Input */}
                        <div className="mb-8">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Student ID <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <FiUser className="h-8 w-8 text-teal-600 mr-3 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm" />
                                </div>
                                <input
                                    type="text"
                                    value={studentId}
                                    onChange={(e) => setStudentId(e.target.value)}
                                    className="block w-full pl-14 pr-3 py-3 rounded-lg text-gray-700 font-semibold placeholder:text-gray-500 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                    placeholder="Enter your student ID"
                                />
                            </div>
                            {studentName && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    transition={{ duration: 0.3 }}
                                    className="mt-4 bg-teal-50 p-4 rounded-xl border border-teal-100 shadow-sm"
                                >
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
                                        <div>
                                            <p className="text-xs pb-0.5">Student Name</p>
                                            <p className="font-medium text-teal-800 truncate">{studentName}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs pb-0.5">Department</p>
                                            <p className="font-medium text-teal-800 truncate">{studentData?.department || "-"}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs pb-0.5">Assigned Mentor</p>
                                            <p className="font-medium text-teal-800">
                                                {studentData?.mentor_name || "Not assigned"}
                                            </p>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </div>

                        {/* Counselling Reason */}
                        <div className="mb-8">
                            <label className="block text-sm font-medium text-gray-700 mb-2 ml-1">
                                Counselling Reason <span className="text-red-500">*</span>
                            </label>
                            <div onClick={() => setShowReasonDropdown(true)}>
                                <DropdownButton
                                    isOpen={showReasonDropdown}
                                    onClick={() => { }}
                                    selectedValue={selectedReason}
                                    placeholder="Select counselling reason"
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

                        {/* Additional Notes */}
                        <div className="mb-8">
                            <label className="block text-sm font-medium text-gray-700 mb-2 ml-1">
                                Additional Notes (Optional)
                            </label>
                            <textarea
                                rows="4"
                                value={additionalNotes}
                                onChange={(e) => setAdditionalNotes(e.target.value)}
                                className="w-full px-4 py-3 rounded-lg text-gray-700 font-semibold placeholder:text-gray-500 placeholder:font-normal shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                placeholder="Any specific topics you'd like to discuss..."
                            />
                        </div>

                        {/* Submit Button */}
                        <motion.button
                            onClick={handleSubmit}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className="w-full py-4 px-6 bg-gradient-to-r from-teal-600 to-teal-500 text-white 
                            font-medium rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 
                            flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={!selectedSemester || !studentId || !selectedReason}
                        >
                            <FiSend className="mr-2" />
                            Submit Request
                        </motion.button>
                    </motion.div>
                )}

                {/* Placeholder for "from mentor" tab */}
                {activeTab === "fromMentor" && !loading && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="bg-white/80 backdrop-blur-sm p-5 lg:p-8 rounded-2xl shadow-xl border border-white/30 text-center"
                    >
                        <h3 className="text-xl md:text-2xl font-bold text-teal-800 mb-4 flex items-center justify-center">
                            <span className="bg-teal-100/50 p-2 rounded-xl mr-3 backdrop-blur-sm">
                                <FiUser className="text-teal-600" />
                            </span>
                            Counselling Requests from Mentor
                        </h3>
                        <p className="text-gray-600 mb-6">View and manage counselling sessions requested by your mentor.</p>
                        <div className="mt-6 p-8 border-2 border-dashed border-gray-300/50 rounded-xl bg-white/50">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            <p className="mt-2 text-sm text-gray-600">No counselling requests from mentor yet</p>
                        </div>
                    </motion.div>
                )}
            </div>

            {/* Instructional Modal */}
            <AnimatePresence>
                {isIntroModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50"
                        onClick={() => setIsIntroModalOpen(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-white/30"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="p-8">
                                <div className="flex justify-between items-start mb-6">
                                    <h3 className="text-2xl font-bold text-teal-800">About Course Counselling</h3>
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

                                <div className="mt-8 pt-5 border-t border-gray-200/50">
                                    <motion.button
                                        onClick={() => setIsIntroModalOpen(false)}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        className="px-5 py-2.5 bg-gradient-to-r from-teal-600 to-teal-500 text-white rounded-xl 
                                        hover:shadow-lg transition-all duration-300 w-full font-medium"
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

