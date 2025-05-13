import { Helmet } from "react-helmet-async";
import { useParams, useNavigate } from "react-router-dom";
import { FaArrowLeft, FaChevronDown } from "react-icons/fa";
import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { toast } from "react-toastify";

const MeetingWithGuardian = () => {
    const { studentId } = useParams();
    const navigate = useNavigate();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [formData, setFormData] = useState({
        semester: '',
        guardianType: '',
        reason: '',
        remarks: '',
        title: ''
    });
    const [dropdownOpen, setDropdownOpen] = useState({
        semester: false,
        guardianType: false,
        reason: false
    });
    const dropdownRefs = {
        semester: useRef(null),
        guardianType: useRef(null),
        reason: useRef(null)
    };

    const currentYear = new Date().getFullYear();
    const semesterOptions = [
        `Spring ${currentYear}`,
        `Summer ${currentYear}`,
        `Fall ${currentYear}`,
        `Spring ${currentYear + 1}`,
        `Summer ${currentYear + 1}`,
        `Fall ${currentYear + 1}`
    ];

    const guardianTypeOptions = [
        "Father",
        "Mother",
        "Local Guardian",
        "Other"
    ];

    const reasonOptions = [
        "Academic Performance",
        "Behavioral Issues",
        "Attendance Problems",
        "Financial Matters",
        "Personal Issues",
        "Other"
    ];

    useEffect(() => {
        const handleClickOutside = (event) => {
            Object.keys(dropdownRefs).forEach(key => {
                if (dropdownRefs[key].current && !dropdownRefs[key].current.contains(event.target)) {
                    setDropdownOpen(prev => ({ ...prev, [key]: false }));
                }
            });
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const { data: meetings = [], isLoading, isError } = useQuery({
        queryKey: ['guardianMeetings', studentId],
        queryFn: async () => {
            const response = await axiosSecure.get(`/guardian-meetings/${studentId}`);
            return response.data;
        },
        refetchOnWindowFocus: false,
    });

    const addMeetingMutation = useMutation({
        mutationFn: async (meetingData) => {
            const response = await axiosSecure.post('/guardian-meetings', {
                ...meetingData,
                studentId
            });
            return response.data;
        },
        onSuccess: () => {
            toast.success("Meeting scheduled successfully!");
            queryClient.invalidateQueries(['guardianMeetings', studentId]);
            setFormData({
                semester: '',
                guardianType: '',
                reason: '',
                remarks: '',
                title: ''
            });
        },
        onError: (error) => {
            console.error("Error scheduling meeting:", error);
            toast.error("Failed to schedule meeting");
        }
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSelect = (field, value) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
        setDropdownOpen(prev => ({ ...prev, [field]: false }));
    };

    const toggleDropdown = (field) => {
        setDropdownOpen(prev => ({
            guardianType: false,
            reason: false,
            [field]: !prev[field]
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        addMeetingMutation.mutate(formData);
    };

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Meeting With Guardian | Smart Mentoring System</title>
            </Helmet>

            {/* Title */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-3 shadow-md">Meeting With Guardian</h2>

            {/* <div className="flex items-center justify-between mb-5">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-teal-600 transition-colors duration-200"
                >
                    <FaArrowLeft className="h-4 w-4" />
                    <span className="font-medium">Back to Student</span>
                </button>

                <div className="w-24"></div>
            </div> */}

            <div className="w-11/12 mx-auto grid grid-cols-1 lg:grid-cols-4 gap-5 px-4">
                <div className="lg:col-span-1 bg-white rounded-xl shadow-lg border border-gray-200 p-4">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="h-10 w-1 bg-teal-500 rounded-full"></div>
                        <h3 className="text-xl font-semibold text-gray-800">
                            Meeting Details
                        </h3>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Title Field */}
                            <div className="space-y-1">
                                <label className="block text-sm font-medium text-gray-700">
                                    Meeting Title
                                </label>
                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-200"
                                    placeholder="Enter meeting title"
                                    required
                                />
                            </div>

                            {/* Semester Dropdown */}
                            <div className="space-y-1 relative" ref={dropdownRefs.semester}>
                                <label className="block text-sm font-medium text-gray-700">
                                    Semester
                                </label>
                                <div
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg shadow-sm flex items-center justify-between cursor-pointer bg-white"
                                    onClick={() => toggleDropdown('semester')}
                                >
                                    <span className={formData.semester ? "text-gray-800" : "text-gray-400"}>
                                        {formData.semester || "Select semester"}
                                    </span>
                                    <FaChevronDown className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${dropdownOpen.semester ? "transform rotate-180" : ""}`} />
                                </div>
                                {dropdownOpen.semester && (
                                    <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg py-1 max-h-60 overflow-auto">
                                        {semesterOptions.map((option) => (
                                            <div
                                                key={option}
                                                className={`px-4 py-2 hover:bg-teal-50 cursor-pointer ${formData.semester === option ? "bg-teal-50 text-teal-600" : "text-gray-700"}`}
                                                onClick={() => handleSelect('semester', option)}
                                            >
                                                {option}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Guardian Type Dropdown */}
                            <div className="space-y-1 relative" ref={dropdownRefs.guardianType}>
                                <label className="block text-sm font-medium text-gray-700">
                                    Guardian Type
                                </label>
                                <div
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg shadow-sm flex items-center justify-between cursor-pointer bg-white"
                                    onClick={() => toggleDropdown('guardianType')}
                                >
                                    <span className={formData.guardianType ? "text-gray-800" : "text-gray-400"}>
                                        {formData.guardianType || "Select guardian type"}
                                    </span>
                                    <FaChevronDown className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${dropdownOpen.guardianType ? "transform rotate-180" : ""}`} />
                                </div>
                                {dropdownOpen.guardianType && (
                                    <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg py-1 max-h-60 overflow-auto">
                                        {guardianTypeOptions.map((option) => (
                                            <div
                                                key={option}
                                                className={`px-4 py-2 hover:bg-teal-50 cursor-pointer ${formData.guardianType === option ? "bg-teal-50 text-teal-600" : "text-gray-700"}`}
                                                onClick={() => handleSelect('guardianType', option)}
                                            >
                                                {option}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Reason Dropdown */}
                            <div className="space-y-1 relative" ref={dropdownRefs.reason}>
                                <label className="block text-sm font-medium text-gray-700">
                                    Reason for Meeting
                                </label>
                                <div
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg shadow-sm flex items-center justify-between cursor-pointer bg-white"
                                    onClick={() => toggleDropdown('reason')}
                                >
                                    <span className={formData.reason ? "text-gray-800" : "text-gray-400"}>
                                        {formData.reason || "Select reason"}
                                    </span>
                                    <FaChevronDown className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${dropdownOpen.reason ? "transform rotate-180" : ""}`} />
                                </div>
                                {dropdownOpen.reason && (
                                    <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg py-1 max-h-60 overflow-auto">
                                        {reasonOptions.map((option) => (
                                            <div
                                                key={option}
                                                className={`px-4 py-2 hover:bg-teal-50 cursor-pointer ${formData.reason === option ? "bg-teal-50 text-teal-600" : "text-gray-700"}`}
                                                onClick={() => handleSelect('reason', option)}
                                            >
                                                {option}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Remarks Field */}
                            <div className="space-y-1">
                                <label className="block text-sm font-medium text-gray-700">
                                    Additional Remarks
                                </label>
                                <textarea
                                    rows={3}
                                    name="remarks"
                                    value={formData.remarks}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-200"
                                    placeholder="Any additional comments or notes..."
                                />
                            </div>

                            {/* Form Actions */}
                            <div className="flex justify-end gap-4 pt-4">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFormData({
                                            semester: '',
                                            guardianType: '',
                                            reason: '',
                                            remarks: '',
                                            title: ''
                                        });
                                    }}
                                    className="px-6 py-2.5 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-all duration-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={addMeetingMutation.isLoading}
                                    className="px-6 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-200"
                                >
                                    {addMeetingMutation.isLoading ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Scheduling...
                                        </span>
                                    ) : (
                                        "Schedule Meeting"
                                    )}
                                </button>
                            </div>
                        </form>
                    </form>
                </div>

                {/* Table */}
                <div className="lg:col-span-3 bg-white rounded-xl shadow-lg border border-gray-200 p-4">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="h-10 w-1 bg-indigo-500 rounded-full"></div>
                        <h3 className="text-xl font-bold">
                            Meeting List with Guardian
                        </h3>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center items-center h-96">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
                        </div>
                    ) : isError ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium text-gray-900">Failed to load meetings</h4>
                            <p className="mt-1">Please try again later</p>
                        </div>
                    ) : meetings.length === 0 ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium text-gray-900">No meetings scheduled</h4>
                            <p className="mt-1">Schedule a new meeting to get started</p>
                        </div>
                    ) : (
                        <div className="overflow-y-auto rounded-lg border border-gray-200">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-teal-600 text-white">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">SL</th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Semester</th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Guardian Type</th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Reason</th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">Remarks</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {meetings.map((meeting, index) => (
                                        <tr key={meeting.id} className="hover:bg-teal-50 transition-colors duration-150">
                                            <td className="px-6 py-3 whitespace-nowrap text-sm">
                                                {index + 1}
                                            </td>
                                            <td className="px-6 py-3 whitespace-nowrap text-sm">
                                                {meeting.semester}
                                            </td>
                                            <td className="px-6 py-3 whitespace-nowrap text-sm">
                                                {meeting.guardian_type}
                                            </td>
                                            <td className="px-6 py-3 whitespace-nowrap text-sm">
                                                {meeting.reason}
                                            </td>
                                            <td className="px-6 py-3 text-sm">
                                                {meeting.remarks || '-'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MeetingWithGuardian;