import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { FaSearch, FaCalendarAlt, FaUserGraduate, FaTimes } from "react-icons/fa";
import useAxiosSecure from "../../../../Hooks/useAxiosSecure";
import useAuth from "../../../../Hooks/useAuth";
import Swal from "sweetalert2";
import { motion } from "framer-motion";

const StuNextMeetings = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [selectedMeeting, setSelectedMeeting] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRow, setExpandedRow] = useState(null);

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setValue,
        formState: { errors }
    } = useForm();

    const [focusedFields, setFocusedFields] = useState({
        title: false,
        semester: false,
        reason: false,
        remarks: false
    });

    // Fetch meetings data
    const { data: meetings = [], isLoading: isLoadingMeetings } = useQuery({
        queryKey: ['student-meetings'],
        queryFn: async () => {
            const res = await axiosSecure.get('/student-meetings');
            return res.data;
        }
    });

    // Fetch next meetings data
    const { data: nextMeetings = [], isLoading: isLoadingNextMeetings, refetch: refetchNextMeetings } = useQuery({
        queryKey: ['student-next-meetings'],
        queryFn: async () => {
            const res = await axiosSecure.get('/student-next-meetings');
            return res.data;
        }
    });

    const meetingTitle = watch("last_meet_title");

    // Handle meeting title change
    const handleMeetingTitleChange = (e) => {
        const title = e.target.value;
        if (title) {
            const foundMeeting = meetings.find(meeting => meeting.title === title);
            setSelectedMeeting(foundMeeting);
        } else {
            setSelectedMeeting(null);
        }
    };

    // Filter next meetings based on search term
    const filteredNextMeetings = nextMeetings.filter(meeting => {
        return searchTerm === "" ||
            meeting.last_meet_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.student_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.student_semester.toLowerCase().includes(searchTerm.toLowerCase()) ||
            meeting.mentor_name.toLowerCase().includes(searchTerm.toLowerCase());
    });

    // Submit form
    const onSubmit = async (data) => {
        if (!selectedMeeting) {
            Swal.fire({
                title: 'Error!',
                text: 'Please select a valid meeting',
                icon: 'error',
                confirmButtonText: 'OK',
                confirmButtonColor: '#dc2626',
            });
            return;
        }

        const meetingData = {
            last_meet_title: selectedMeeting.title,
            student_id: selectedMeeting.student_id,
            student_semester: selectedMeeting.semester,
            last_meet_reason: selectedMeeting.reason,
            next_meeting_date: data.next_meeting_date,
            mentor_id: user?.user_id,
            mentor_name: `${user?.first_name} ${user?.last_name}`,
            mentor_email: user?.email
        };

        try {
            await axiosSecure.post('/student-next-meetings', meetingData);
            await refetchNextMeetings();
            reset();
            setSelectedMeeting(null);

            Swal.fire({
                title: 'Success!',
                text: 'Next meeting scheduled successfully!',
                icon: 'success',
                confirmButtonText: 'OK',
                confirmButtonColor: '#0d9488',
            });
        } catch (error) {
            console.error("Error submitting meeting:", error);
            Swal.fire({
                title: 'Error!',
                text: error.response?.data?.error || "Failed to schedule next meeting",
                icon: 'error',
                confirmButtonText: 'OK',
                confirmButtonColor: '#dc2626',
            });
        }
    };

    const toggleRowExpansion = (id, e) => {
        setExpandedRow(expandedRow === id ? null : id);
    };

    return (
        <div>
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
                {/* Form Section */}
                <div className="lg:col-span-1 bg-white rounded-xl shadow-lg border border-gray-200 p-4">
                    <div className="flex items-center gap-3 mb-5">
                        <div className="h-7 w-1 bg-teal-500 rounded-full"></div>
                        <h3 className="text-xl font-bold">
                            Schedule Next Meeting
                        </h3>
                    </div>

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        {/* Meeting Title */}
                        <div className="relative">
                            <label className="block text-sm font-semibold mb-1">
                                Last Meeting Title <span className="text-red-500">*</span>
                            </label>
                            <input
                                {...register("last_meet_title", { required: "Meeting title is required" })}
                                id="last_meet_title"
                                type="text"
                                className={`w-full py-1 border-0 border-b-2 placeholder:text-gray-500 ${errors.last_meet_title
                                    ? "border-red-500"
                                    : focusedFields.title
                                        ? "border-teal-500"
                                        : "border-gray-500"
                                    } focus:outline-none focus:ring-0 focus:border-teal-500 bg-transparent`}
                                onChange={handleMeetingTitleChange}
                                list="meetingTitles"
                                placeholder="Select a meeting"
                            />
                            <datalist id="meetingTitles">
                                {meetings.map((meeting) => (
                                    <option key={meeting.id} value={meeting.title} />
                                ))}
                            </datalist>
                            {errors.last_meet_title && (
                                <p className="mt-1 text-sm text-red-600">{errors.last_meet_title.message}</p>
                            )}
                        </div>

                        {/* Display meeting details when a title is selected */}
                        {selectedMeeting && (
                            <div className="mt-4 p-4 bg-teal-50 rounded-lg border border-teal-100">
                                <h3 className="font-bold text-teal-800 mb-3 flex items-center gap-2">
                                    <FaUserGraduate /> Meeting Details
                                </h3>
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <span>Student ID:</span>
                                        <span className="font-medium">{selectedMeeting.student_id}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Semester:</span>
                                        <span className="font-medium">{selectedMeeting.semester}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Reason:</span>
                                        <span className="font-medium">{selectedMeeting.reason}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Next Meeting Date */}
                        <div className="relative">
                            <label className="block text-sm font-semibold mb-1">
                                Next Meeting Date <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <input
                                    {...register("next_meeting_date", { required: "Meeting date is required" })}
                                    id="next_meeting_date"
                                    type="date"
                                    className={`w-full pl-7 py-1 border-0 border-b-2 ${errors.next_meeting_date
                                        ? "border-red-500"
                                        : focusedFields.title
                                            ? "border-teal-500"
                                            : "border-gray-500"
                                        } focus:outline-none focus:ring-0 focus:border-teal-500 bg-transparent`}
                                />
                                <FaCalendarAlt className="absolute left-0 top-2.5 text-gray-500" />
                            </div>
                            {errors.next_meeting_date && (
                                <p className="mt-1 text-sm text-red-600">{errors.next_meeting_date.message}</p>
                            )}
                        </div>

                        {/* Form Actions */}
                        <div className="flex justify-between gap-4 pt-5">
                            <button
                                type="button"
                                onClick={() => {
                                    reset();
                                    setSelectedMeeting(null);
                                }}
                                className="px-3 py-2 border border-gray-400 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all duration-100"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={!selectedMeeting}
                                className={`px-3 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white ${selectedMeeting ? 'bg-teal-600 hover:bg-teal-700' : 'bg-gray-400 cursor-not-allowed'} focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all duration-100`}
                            >
                                Schedule Meeting
                            </button>
                        </div>
                    </form>
                </div>

                {/* Table Section */}
                <div className="lg:col-span-3 bg-white rounded-xl shadow-lg border border-gray-200 p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-1 bg-teal-600 rounded-full"></div>
                            <h3 className="text-xl font-bold">
                                Scheduled Next Meetings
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
                                    placeholder="Search by ID or meetings Title"
                                    className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                                {searchTerm && (
                                    <button
                                        onClick={() => setSearchTerm("")}
                                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                    >
                                        <FaTimes className="text-gray-400 hover:text-gray-600" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {isLoadingNextMeetings ? (
                        <div className="flex justify-center items-center h-96">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
                        </div>
                    ) : filteredNextMeetings.length === 0 ? (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <h4 className="mt-2 text-lg font-medium text-gray-900">
                                {searchTerm
                                    ? "No meetings match your search"
                                    : "No next meetings scheduled"}
                            </h4>
                            <p className="mt-1">
                                {searchTerm
                                    ? "Try adjusting your search"
                                    : "Schedule a new meeting to get started"}
                            </p>
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm("")}
                                    className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
                                >
                                    Clear Search
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-y-auto">
                            <table className="min-w-full text-sm border border-gray-200">
                                <thead className="bg-teal-800 text-white">
                                    <tr>
                                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">SL</th>
                                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Last Meeting</th>
                                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Student ID</th>
                                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Next Meeting</th>
                                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Semester</th>
                                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Mentor</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {filteredNextMeetings.map((meeting, index) => (
                                        <React.Fragment key={meeting.id}>
                                            <tr
                                                className={`cursor-pointer transition-colors duration-200 ${expandedRow === meeting.id
                                                    ? 'bg-teal-50 border-l-4 border-teal-500'
                                                    : 'bg-white hover:bg-teal-50'
                                                    }`}
                                                onClick={(e) => toggleRowExpansion(meeting.id, e)}
                                            >
                                                <td className="px-6 py-3 whitespace-nowrap">{index + 1}</td>
                                                <td className="px-6 py-3">
                                                    <span className="line-clamp-1">{meeting.last_meet_title}</span>
                                                </td>
                                                <td className="px-6 py-3 whitespace-nowrap">{meeting.student_id}</td>
                                                <td className="px-6 py-3 whitespace-nowrap">
                                                    {new Date(meeting.next_meeting_date).toLocaleDateString()}
                                                </td>
                                                <td className="px-6 py-3 whitespace-nowrap">{meeting.student_semester}</td>
                                                <td className="px-6 py-3">
                                                    <span className="line-clamp-1">{meeting.mentor_name}</span>
                                                </td>
                                            </tr>

                                            {expandedRow === meeting.id && (
                                                <tr className="bg-teal-50">
                                                    <td colSpan="6" className="px-3 py-3 border">
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            exit={{ opacity: 0, height: 0 }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="p-4 bg-white rounded-lg shadow-inner border border-teal-100">
                                                                <h4 className="font-bold text-teal-800 mb-1">Meeting Details:</h4>
                                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                    <div className="space-y-1.5">
                                                                        <p><span className="font-semibold">Student ID:</span> {meeting.student_id}</p>
                                                                        <p><span className="font-semibold">Semester:</span> {meeting.student_semester}</p>
                                                                        <p><span className="font-semibold">Last Meeting:</span> {meeting.last_meet_title}</p>
                                                                        <p><span className="font-semibold">Reason:</span> {meeting.last_meet_reason || 'N/A'}</p>
                                                                    </div>
                                                                    <div className="space-y-1.5">
                                                                        <p><span className="font-semibold">Next Meeting:</span> {new Date(meeting.next_meeting_date).toLocaleDateString()}</p>
                                                                        <p><span className="font-semibold">Mentor:</span> {meeting.mentor_name}</p>
                                                                        <p><span className="font-semibold">Mentor Email:</span> {meeting.mentor_email}</p>
                                                                        <p><span className="font-semibold">Scheduled On:</span> {new Date(meeting.created_at).toLocaleDateString()}</p>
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
                    )}
                </div>
            </div>
        </div>
    );
};

export default StuNextMeetings;