import { Helmet } from "react-helmet-async";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import useAuth from "../../../Hooks/useAuth";
import useHiddenFeatures from "../../../Hooks/useHiddenFeatures";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FaSearch, FaChalkboardTeacher, FaUserGraduate, FaUsers, FaUserCheck, FaTimes } from "react-icons/fa";
import { GiGraduateCap } from "react-icons/gi";
import { IoArrowRedoCircle } from "react-icons/io5";
import { GiCheckMark } from "react-icons/gi";
import { motion, AnimatePresence } from "framer-motion";
import Swal from 'sweetalert2';
import SearchBar from "../../../Shared/SearchBar/SearchBar";

const HeadAccess = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const { isHead, isAssociateHead } = useHiddenFeatures();
    const queryClient = useQueryClient();
    const [teacherSearch, setTeacherSearch] = useState("");
    const [studentSearch, setStudentSearch] = useState("");
    const [selectedTeachers, setSelectedTeachers] = useState([]);
    const [selectedStudents, setSelectedStudents] = useState([]);
    const [selectedSemester, setSelectedSemester] = useState("All Semesters");
    const [showSemesterModal, setShowSemesterModal] = useState(false);
    const [isAssigning, setIsAssigning] = useState(false);

    // Get the logged-in user's department
    const userDepartment = user?.department || null;

    const roleTitle = isHead
        ? "Head Access"
        : isAssociateHead
            ? "Associate Head Access"
            : "";

    // Fetch all users data
    const { data: users = [], isLoading, isError } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axiosSecure.get("/users");
            return res.data;
        }
    });

    // Process teachers data - only show unassigned teachers from the same department
    const sortedTeachers = useMemo(() => {
        return users
            .filter(user => {
                // Filter by department first
                if (userDepartment && user.department !== userDepartment) return false;

                if (user.role !== "teacher") return false;

                // Check if any student has this teacher as mentor (by ID only)
                const hasMentee = users.some(s =>
                    s.role === "student" &&
                    String(s.mentor_id) === user.user_id // Convert mentor_id to string for comparison
                );

                // Only include teachers who don't have any mentees
                return !hasMentee;
            })
            .sort((a, b) => a.user_id.localeCompare(b.user_id));
    }, [users, userDepartment]);

    // Process students data - only show unmentored students from the same department
    const sortedStudents = useMemo(() => {
        return users
            .filter(user => {
                // Filter by department first
                if (userDepartment && user.department !== userDepartment) return false;

                if (user.role !== "student") return false;

                // Only include students who don't have a mentor
                return user.mentor_id === null ||
                    user.mentor_id === undefined ||
                    user.mentor_id === "";
            })
            .sort((a, b) => a.user_id.localeCompare(b.user_id));
    }, [users, userDepartment]);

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

    // Clear all selections
    const clearSelections = () => {
        setSelectedTeachers([]);
        setSelectedStudents([]);
        Swal.fire({
            title: 'Selections Cleared',
            // text: 'All teacher and student selections have been reset',
            icon: 'info',
            iconColor: '#0d9488',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
            timerProgressBar: false,
            background: '#f0fdfa',
            customClass: {
                popup: 'rounded-xl shadow-lg',
            }
        });
    };

    // Mutation to update mentor_id for students
    const updateMentorMutation = useMutation({
        mutationFn: async ({ studentId, mentorId }) => {
            const teacher = users.find(t => t.user_id === mentorId);
            const mentorName = teacher ? `${teacher.first_name} ${teacher.last_name}` : null;
            const mentorEmail = teacher ? `${teacher.email}` : null;
            const mentorPhone = teacher ? `${teacher.phone_number}` : null;
            const mentorDesignation = teacher ? `${teacher.designation}` : null;
            const mentorDepartment = teacher ? `${teacher.department}` : null;

            const res = await axiosSecure.patch(`/users/${studentId}`, {
                mentor_id: mentorId,
                mentor_name: mentorName,
                mentor_email: mentorEmail,
                mentor_phone: mentorPhone,
                mentor_designation: mentorDesignation,
                mentor_department: mentorDepartment,
            });
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['users']);
        },
        onError: (error) => {
            Swal.fire({
                title: 'Update Failed',
                text: `Failed to update mentor: ${error.message}`,
                icon: 'error',
                background: '#fef2f2',
                color: '#7f1d1d',
                iconColor: '#dc2626',
                confirmButtonText: 'Try again',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `
                        bg-gradient-to-r from-red-500 to-red-600
                        text-white font-medium py-2.5 px-6 rounded-lg
                        shadow-md hover:shadow-lg transition-all duration-300
                    `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-700',
                },
                backdrop: `
                    rgba(226, 55, 68, 0.1)
                    center top
                    no-repeat
                    `,
                buttonsStyling: false
            });
        }
    });

    const assignMentors = async () => {
        if (selectedTeachers.length === 0 || selectedStudents.length === 0) {
            Swal.fire({
                title: 'Selection Required',
                text: 'Please select at least one teacher and one student',
                icon: 'warning',
                background: '#fffbeb',
                color: '#78350f',
                iconColor: '#d97706',
                confirmButtonText: 'Got it!',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `
                        bg-gradient-to-r from-amber-500 to-amber-600
                        text-white font-medium py-2.5 px-6 rounded-lg
                        shadow-md hover:shadow-lg transition-all duration-300
                    `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-700',
                },
                backdrop: `
                    rgba(251,191,36,0.1)
                    center top
                    no-repeat
                    `,
                buttonsStyling: false
            });
            return;
        }

        setIsAssigning(true);

        try {
            // Get teacher info (user_id only)
            const teacherInfo = selectedTeachers.map(teacherId => {
                const teacher = users.find(t => t.id === teacherId);
                return teacher ? {
                    id: teacher.user_id,
                    name: `${teacher.first_name} ${teacher.last_name}` // Only for display
                } : null;
            }).filter(info => info);

            if (teacherInfo.length === 0) {
                throw new Error("No valid teachers selected");
            }

            // For simplicity, assign all selected students to the first selected teacher
            const mentorId = teacherInfo[0].id;
            const mentorName = teacherInfo[0].name; // Only for display

            const result = await Swal.fire({
                title: 'Confirm Assignment',
                text: `Are you sure you want to assign ${selectedStudents.length} student(s) to teacher ${mentorName}?`,
                icon: 'question',
                iconColor: '#0d9488',
                showCancelButton: true,
                confirmButtonColor: '#0d9488',
                cancelButtonColor: '#d33',
                confirmButtonText: 'Yes, assign them!',
                backdrop: `
                    rgba(16,185,129,0.1)
                    url("/images/confetti-teal.svg")
                    center top
                    no-repeat
                    `,
                customClass: {
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-teal-700',
                    htmlContainer: 'text-base text-gray-700',
                    confirmButton: `
                        bg-gradient-to-r from-teal-600 to-teal-500
                        text-white font-medium py-2.5 px-6 rounded-lg
                        shadow-md hover:shadow-lg transition-all duration-300
                        focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-opacity-50
                    `,
                    cancelButton: `
                        py-2.5 px-6 rounded-lg p-1 transition-colors
                    `
                },
            });

            if (!result.isConfirmed) {
                setIsAssigning(false);
                return;
            }

            // Show loading modal after confirmation
            const loadingSwal = Swal.fire({
                title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-700">Assigning<span class="dot-animate inline-block w-[2ch] text-teal-800 text-left">.</span></span>',
                html: 'Please wait until the selected mentors and students are assigned.',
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
                    htmlContainer: 'text-base text-gray-700',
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

            // Update each selected student with the mentor's ID
            const updatePromises = selectedStudents.map(studentId => {
                const student = users.find(s => s.id === studentId);
                if (!student) return Promise.resolve();

                return updateMentorMutation.mutateAsync({
                    studentId: student.user_id,
                    mentorId
                });
            });

            await Promise.all(updatePromises);

            // Close loading modal
            await loadingSwal.close();

            Swal.fire({
                icon: 'success',
                iconColor: '#0d9488',
                title: 'Assigned Successfully',
                text: `Students assigned to teacher ${mentorName}`,
                showConfirmButton: false,
                timer: 1500,
                backdrop: `
                    rgba(16,185,129,0.1)
                    url("/images/confetti-teal.svg")
                    center top
                    no-repeat
                    `,
                customClass: {
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-teal-700',
                    htmlContainer: 'text-gray-700',
                    confirmButton: `
                        bg-gradient-to-r from-teal-600 to-teal-500
                        text-white font-medium py-2.5 px-6 rounded-lg
                        shadow-md hover:shadow-lg transition-all duration-300
                        focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-opacity-50
                    `,
                },
            });

            setSelectedTeachers([]);
            setSelectedStudents([]);
        } catch (error) {
            Swal.fire({
                title: 'Assignment Error',
                text: `Error during assignment: ${error.message}`,
                icon: 'error',
                background: '#fef2f2',
                color: '#7f1d1d',
                iconColor: '#dc2626',
                confirmButtonText: 'Try again',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `
                        bg-gradient-to-r from-red-500 to-red-600
                        text-white font-medium py-2.5 px-6 rounded-lg
                        shadow-md hover:shadow-lg transition-all duration-300
                    `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-red-700',
                },
                backdrop: `
                    rgba(226, 55, 68, 0.1)
                    center top
                    no-repeat
                    `,
                buttonsStyling: false
            });
        } finally {
            setIsAssigning(false);
        }
    };

    // Stats calculation
    const statsStudents = selectedSemester === "All Semesters"
        ? sortedStudents
        : sortedStudents.filter(s => s.semester === selectedSemester);

    // Calculate counts for the dashboard
    const totalAvailableTeachers = sortedTeachers.length;
    const totalAvailableStudents = sortedStudents.length;

    // Count total mentor assignments by ID only
    const totalMentorsAssigned = useMemo(() => {
        return users.filter(user =>
            user.role === "student" &&
            user.department === userDepartment &&
            user.mentor_id !== null &&
            user.mentor_id !== undefined
        ).length;
    }, [users, userDepartment]);

    // Count assigned and unassigned teachers by ID only
    const [assignedTeachersCount, unassignedTeachersCount] = useMemo(() => {
        const allTeachers = users.filter(user =>
            user.role === "teacher" &&
            user.department === userDepartment
        );
        const assigned = allTeachers.filter(teacher =>
            users.some(student =>
                student.role === "student" &&
                student.department === userDepartment &&
                String(student.mentor_id) === teacher.user_id // Convert mentor_id to string
            )
        ).length;

        return [assigned, allTeachers.length - assigned];
    }, [users, userDepartment]);

    // Update the stats object
    const stats = {
        assigned: statsStudents.length,
        mentoring: statsStudents.filter(s => s.mentor_id).length,
        completed: statsStudents.filter(s => s.student_level === "Graduate").length,
        assignedTeachersCount,
        unassignedTeachersCount
    };

    if (!userDepartment) {
        return (
            <div className="min-h-screen bg-gray-50 p-4 md:p-6 flex items-center justify-center">
                <div className="bg-white p-6 rounded-lg shadow-md text-center max-w-md">
                    <h2 className="text-xl font-semibold text-red-600 mb-2">Department Not Assigned</h2>
                    <p className="text-gray-600">
                        Your account is not associated with any category. Please update your profile. If the problem remains unresolved, please get in touch with the administration.
                    </p>
                </div>
            </div>
        );
    }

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
        <div className='pt-16 pb-8 min-h-screen'>
            <Helmet>
                <title>{roleTitle} | Smart Mentoring System</title>
            </Helmet>

            <h2 className="text-xl lg:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Department&apos;s <span>{roleTitle}</span>
            </h2>

            {isLoading ? (
                <div className="flex flex-col justify-center items-center py-64 lg:py-80">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 px-3 lg:px-4">
                    {/* Teachers Table */}
                    <div className="flex-1 bg-white p-4 rounded-xl customized-shadow">
                        <div className="flex flex-1">
                            <div className="hidden md:block bg-blue-100 text-blue-800 px-4 py-1 rounded-full text-center text-sm font-medium mb-4 border border-blue-300">
                                <span className="font-semibold">Department:</span> {userDepartment}
                            </div>
                        </div>

                        <div className="flex flex-col md:flex-row justify-center items-center gap-5">
                            <button
                                onClick={assignMentors}
                                disabled={
                                    selectedTeachers.length === 0 ||
                                    selectedStudents.length === 0
                                }
                                className={`w-full md:w-auto btn btn-md rounded-lg ${selectedTeachers.length > 0 && selectedStudents.length > 0
                                    ? 'bg-blue-800 hover:bg-blue-700 hover:shadow-md'
                                    : 'bg-gray-400 cursor-not-allowed'
                                    } text-white flex items-center transition-colors`}
                            >
                                Assign Selected Mentors
                                <IoArrowRedoCircle className="text-xl" />
                            </button>

                            {/* Clear Selections Button */}
                            {(selectedTeachers.length > 0 || selectedStudents.length > 0) && (
                                <button
                                    onClick={clearSelections}
                                    className="w-full md:w-auto btn btn-md rounded-lg bg-red-600 hover:bg-red-500 text-white flex items-center transition-colors shadow-md hover:shadow-lg"
                                >
                                    <FaTimes className="text-lg" />
                                    Clear Selections
                                </button>
                            )}
                            {/* <button className="w-full md:w-auto btn btn-md bg-teal-800 text-white hover:bg-teal-700 flex items-center transition-colors">
                                    Head Target and KPI <IoArrowRedoCircle className="text-xl" />
                                </button> */}
                        </div>

                        <div className="flex justify-center gap-4 font-medium capitalize mt-5">
                            {selectedTeachers.length > 0 && (
                                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm border border-blue-300">
                                    <span className="font-bold">{selectedTeachers.length}</span> teacher selected
                                </span>
                            )}
                            {selectedStudents.length > 0 && (
                                <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm border border-green-300">
                                    <span className="font-bold">{selectedStudents.length}</span> students selected
                                </span>
                            )}
                        </div>

                        <div className="flex flex-col md:flex-row justify-between items-center my-4 gap-3">
                            <div className="flex items-center gap-2 text-lg font-medium">
                                <h3 className="flex items-center gap-2">
                                    <FaChalkboardTeacher /> Teachers List
                                </h3>
                            </div>
                            <div className="flex items-center gap-2 text-lg font-medium">
                                <h3>Total Available Teachers:</h3>
                                <span className="font-bold">{unassignedTeachersCount}</span>
                            </div>

                            {/* Search Bar */}
                            <SearchBar
                                value={teacherSearch}
                                onChange={(e) => setTeacherSearch(e.target.value)}
                                disabled={totalAvailableTeachers === 0}
                                placeholder="Search by id or name"
                                width="w-full md:w-56"
                                focusWidth="w-full md:w-[17rem] lg:w-[18rem]"
                            />

                            {/* <div className="relative w-full md:w-auto">
                                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600" />
                                <input
                                    type="text"
                                    placeholder="Search by ID or name..."
                                    className="pl-10 py-2 border border-gray-500 rounded-lg w-full md:w-64 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                                    value={teacherSearch}
                                    onChange={(e) => setTeacherSearch(e.target.value)}
                                    disabled={totalAvailableTeachers === 0}
                                />
                            </div> */}
                        </div>

                        <div className="overflow-x-auto">
                            <div className="max-h-[550px] overflow-y-auto relative">
                                <table className="min-w-full divide-y divide-gray-200 border whitespace-nowrap">
                                    <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-left text-white font-medium uppercase tracking-wider sticky top-0 z-10">
                                        <tr>
                                            <th className="px-3 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={filteredTeachers.length > 0 && selectedTeachers.length === filteredTeachers.length}
                                                    onChange={() => toggleAll('teacher')}
                                                    className="h-4 w-4 flex items-center text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                                                    disabled={totalAvailableTeachers === 0}
                                                />
                                            </th>
                                            <th className="px-2 py-3">SL</th>
                                            <th className="px-6 py-3">Teacher ID</th>
                                            <th className="px-6 py-3">Name</th>
                                            <th className="px-6 py-3">Role</th>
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
                                                    <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedTeachers.includes(teacher.id)}
                                                            onChange={() => toggleSelection('teacher', teacher.id, { target: {} })}
                                                            className="h-4 w-4 flex items-center text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                                                        />
                                                    </td>
                                                    <td className="px-2 py-2.5 text-sm">{index + 1}</td>
                                                    <td className="px-6 py-2.5 text-sm font-semibold text-teal-700">{teacher.user_id}</td>
                                                    <td className="px-6 py-2.5 text-sm">
                                                        {teacher.first_name} {teacher.last_name}
                                                    </td>
                                                    <td className="px-6 py-2.5">
                                                        <span className="px-2 py-1 text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800 capitalize border border-blue-300">
                                                            {teacher.role}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="6" className="px-6 py-4 text-center">
                                                    {totalAvailableTeachers === 0 ?
                                                        "All teachers are currently assigned as mentors or not available" :
                                                        "No teachers match your search criteria"}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* Students Table */}
                    <div className="flex-1 bg-white p-4 rounded-xl customized-shadow">
                        <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
                            <FaUserGraduate /> Available Students:
                            <span className="font-bold">{totalAvailableStudents}</span>
                        </h3>

                        {/* Stats Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-7">
                            <div className="flex items-center gap-2 bg-blue-100 text-blue-800 p-2 rounded-md shadow-md border border-blue-300">
                                <div className="flex items-center gap-1.5">
                                    <FaUsers />
                                    <h4 className="text-sm font-medium">Total Assigned Teachers:</h4>
                                </div>
                                <p className="font-bold">{stats.assignedTeachersCount || "N/A"}</p>
                            </div>
                            <div className="flex items-center gap-2 bg-green-100 text-green-800 p-2 rounded-md shadow-md border border-green-300">
                                <div className="flex items-center gap-1.5">
                                    <FaUserCheck />
                                    <h4 className="text-sm font-medium">Total Mentoring Students:</h4>
                                </div>
                                <p className="font-bold">{totalMentorsAssigned || "N/A"}</p>
                            </div>
                            <div className="flex items-center gap-2 bg-purple-100 text-purple-800 p-2 rounded-md shadow-md border border-purple-300">
                                <div className="flex items-center gap-1.5">
                                    <GiGraduateCap />
                                    <h3 className="text-sm hidden md:block font-medium">Total Pass Out/Completed:</h3>
                                    <h3 className="text-sm block md:hidden font-medium">Total Pass Out:</h3>
                                </div>
                                <p className="font-bold">{stats.completed || "N/A"}</p>
                            </div>
                        </div>

                        <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-3">
                            <div className="flex items-center gap-2">
                                <h3 className="text-lg font-medium flex items-center gap-2">
                                    <FaChalkboardTeacher /> Mentoring Student List
                                </h3>
                            </div>
                            <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
                                {/* Semester Selector Button */}
                                <button
                                    onClick={() => setShowSemesterModal(true)}
                                    className="w-full md:w-40 p-2 border border-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-600 rounded-xl flex items-center justify-between bg-white hover:bg-gray-50 transition-colors"
                                    disabled={totalAvailableStudents === 0}
                                >
                                    <span className="truncate font-medium">{selectedSemester}</span>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {/* Search Bar */}
                                <SearchBar
                                    value={studentSearch}
                                    onChange={(e) => setStudentSearch(e.target.value)}
                                    disabled={totalAvailableStudents === 0}
                                    placeholder="Search by id, name, semester"
                                    width="w-full md:w-56"
                                    focusWidth="w-full md:w-[17rem]"
                                />

                                {/* <div className="relative w-full md:w-72">
                                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600" />
                                    <input
                                        type="text"
                                        placeholder="Search by ID, name, semester..."
                                        className="pl-10 py-2 border border-gray-500 rounded-lg w-full placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                                        value={studentSearch}
                                        onChange={(e) => setStudentSearch(e.target.value)}
                                        disabled={totalAvailableStudents === 0}
                                    />
                                </div> */}
                            </div>
                        </div>

                        {/* Semester Selection Modal */}
                        <AnimatePresence>
                            {showSemesterModal && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ type: "spring", damping: 20, stiffness: 300 }}
                                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
                                    onClick={() => setShowSemesterModal(false)}
                                >
                                    <motion.div
                                        className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[40vh] flex flex-col border border-white/20"
                                        onClick={(e) => e.stopPropagation()}
                                        initial={{ y: 20 }}
                                        animate={{ y: 0 }}
                                        exit={{ y: 20 }}
                                    >
                                        <div className="sticky top-0 p-3 border-b flex justify-between items-center z-10">
                                            <h3 className="font-medium text-gray-800">Select Semester</h3>
                                            <button
                                                onClick={() => setShowSemesterModal(false)}
                                                className="text-gray-600 p-1 rounded-full hover:bg-gray-200"
                                            >
                                                <FaTimes className="h-5 w-5" />
                                            </button>
                                        </div>
                                        <div className="overflow-y-auto flex-1">
                                            <div className="p-2">
                                                {availableSemesters.map((semester, index) => (
                                                    <motion.div
                                                        key={semester}
                                                        onClick={() => {
                                                            setSelectedSemester(semester);
                                                            setShowSemesterModal(false);
                                                        }}
                                                        className={`px-6 py-3 cursor-pointer transition-all duration-200 flex items-center rounded-lg mx-2 my-1 ${selectedSemester === semester
                                                            ? "bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-800 font-semibold"
                                                            : "hover:bg-teal-50/80 hover:font-medium text-gray-800"
                                                            }`}
                                                        whileHover={{ scale: 1.02 }}
                                                        whileTap={{ scale: 0.98 }}
                                                        initial={{ opacity: 0, x: -10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        transition={{ delay: index * 0.05 }}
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
                                        </div>

                                        <div className="sticky bottom-0 p-2 border-t text-center">
                                            <p className="text-xs text-gray-600">
                                                {availableSemesters.length} {availableSemesters.length === 1 ? "option" : "options"} available
                                            </p>
                                        </div>
                                    </motion.div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Students Table */}
                        <div className="overflow-x-auto">
                            <div className="max-h-[550px] overflow-y-auto relative">
                                <table className="min-w-full divide-y divide-gray-200 border whitespace-nowrap">
                                    <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-medium uppercase tracking-wider sticky top-0 z-10">
                                        <tr>
                                            <th className="px-3 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={filteredStudents.length > 0 && selectedStudents.length === filteredStudents.length}
                                                    onChange={() => toggleAll('student')}
                                                    className="h-4 w-4 flex items-center text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                                                    disabled={totalAvailableStudents === 0}
                                                />
                                            </th>
                                            <th className="px-2 py-3">SL</th>
                                            <th className="px-6 py-3">Student ID</th>
                                            <th className="px-6 py-3">Name</th>
                                            <th className="px-6 py-3">Semester</th>
                                            <th className="px-6 py-3">Role</th>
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
                                                    <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedStudents.includes(student.id)}
                                                            onChange={() => toggleSelection('student', student.id, { target: {} })}
                                                            className="h-4 w-4 flex items-center text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                                                        />
                                                    </td>
                                                    <td className="px-2 py-2.5 text-sm">{index + 1}</td>
                                                    <td className="px-6 py-2.5 text-sm font-semibold text-teal-800">{student.user_id}</td>
                                                    <td className="px-6 py-2.5 text-sm">
                                                        {student.first_name} {student.last_name}
                                                    </td>
                                                    <td className="px-6 py-2.5 text-sm">
                                                        {student.semester || "N/A"}
                                                    </td>
                                                    <td className="px-6 py-2.5">
                                                        <span className="px-2 py-1 text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 capitalize border border-green-300">
                                                            {student.role}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="8" className="px-6 py-4 text-center">
                                                    {totalAvailableStudents === 0 ?
                                                        "All students are currently assigned to mentors or not available" :
                                                        "No students match your search criteria"}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HeadAccess;








// import { Helmet } from "react-helmet-async";
// import useAxiosSecure from "../../../Hooks/useAxiosSecure";
// import { useContext, useMemo, useState } from "react";
// import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
// import { FaSearch, FaChalkboardTeacher, FaUserGraduate, FaUsers, FaUserCheck, FaTimes } from "react-icons/fa";
// import { GiGraduateCap } from "react-icons/gi";
// import { IoArrowRedoCircle } from "react-icons/io5";
// import { GiCheckMark } from "react-icons/gi";
// import { motion, AnimatePresence } from "framer-motion";
// import Swal from 'sweetalert2';
// import { AuthContext } from "../../../Providers/AuthProviders";

// const HeadAccess = () => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const [teacherSearch, setTeacherSearch] = useState("");
//     const [studentSearch, setStudentSearch] = useState("");
//     const [selectedTeachers, setSelectedTeachers] = useState([]);
//     const [selectedStudents, setSelectedStudents] = useState([]);
//     const [selectedSemester, setSelectedSemester] = useState("All Semesters");
//     const [showSemesterModal, setShowSemesterModal] = useState(false);
//     const [isAssigning, setIsAssigning] = useState(false);

//     // Get the logged-in user's department
//     const userDepartment = user?.department || null;

//     // Fetch all users data
//     const { data: users = [], isLoading, isError } = useQuery({
//         queryKey: ['users'],
//         queryFn: async () => {
//             const res = await axiosSecure.get("/users");
//             return res.data;
//         }
//     });

//     // Process teachers data - only show unassigned teachers from the same department
//     const sortedTeachers = useMemo(() => {
//         return users
//             .filter(user => {
//                 // Filter by department first
//                 if (userDepartment && user.department !== userDepartment) return false;

//                 if (user.role !== "teacher") return false;

//                 // Check if any student has this teacher as mentor (by ID only)
//                 const hasMentee = users.some(s =>
//                     s.role === "student" &&
//                     String(s.mentor_id) === user.user_id // Convert mentor_id to string for comparison
//                 );

//                 // Only include teachers who don't have any mentees
//                 return !hasMentee;
//             })
//             .sort((a, b) => a.user_id.localeCompare(b.user_id));
//     }, [users, userDepartment]);

//     // Process students data - only show unmentored students from the same department
//     const sortedStudents = useMemo(() => {
//         return users
//             .filter(user => {
//                 // Filter by department first
//                 if (userDepartment && user.department !== userDepartment) return false;

//                 if (user.role !== "student") return false;

//                 // Only include students who don't have a mentor
//                 return user.mentor_id === null ||
//                     user.mentor_id === undefined ||
//                     user.mentor_id === "";
//             })
//             .sort((a, b) => a.user_id.localeCompare(b.user_id));
//     }, [users, userDepartment]);

//     // Get available semesters
//     const availableSemesters = useMemo(() => {
//         const semesters = new Set(sortedStudents.map(s => s.semester).filter(Boolean));
//         return ["All Semesters", ...Array.from(semesters).sort()];
//     }, [sortedStudents]);

//     // Filter teachers
//     const filteredTeachers = useMemo(() => {
//         const search = teacherSearch.toLowerCase();
//         return sortedTeachers.filter(teacher =>
//             teacher.user_id?.toLowerCase().includes(search) ||
//             `${teacher.first_name} ${teacher.last_name}`.toLowerCase().includes(search)
//         );
//     }, [sortedTeachers, teacherSearch]);

//     // Filter students
//     const filteredStudents = useMemo(() => {
//         const search = studentSearch.toLowerCase();
//         let result = sortedStudents.filter(student =>
//             student.user_id?.toLowerCase().includes(search) ||
//             `${student.first_name} ${student.last_name}`.toLowerCase().includes(search) ||
//             student.semester?.toLowerCase().includes(search)
//         );

//         if (selectedSemester !== "All Semesters") {
//             result = result.filter(s => s.semester === selectedSemester);
//         }

//         return result;
//     }, [sortedStudents, studentSearch, selectedSemester]);

//     // Selection handlers
//     const toggleSelection = (type, id, e) => {
//         if (e.target.tagName !== 'INPUT') {
//             const [selected, setSelected] = type === 'teacher'
//                 ? [selectedTeachers, setSelectedTeachers]
//                 : [selectedStudents, setSelectedStudents];

//             setSelected(selected.includes(id)
//                 ? selected.filter(i => i !== id)
//                 : [...selected, id]
//             );
//         }
//     };

//     const toggleAll = (type) => {
//         const [items, selected, setSelected] = type === 'teacher'
//             ? [filteredTeachers, selectedTeachers, setSelectedTeachers]
//             : [filteredStudents, selectedStudents, setSelectedStudents];

//         setSelected(selected.length === items.length
//             ? []
//             : items.map(i => i.id)
//         );
//     };

//     // Mutation to update mentor_id for students
//     const updateMentorMutation = useMutation({
//         mutationFn: async ({ studentId, mentorId }) => {
//             const teacher = users.find(t => t.user_id === mentorId);
//             const mentorName = teacher ? `${teacher.first_name} ${teacher.last_name}` : null;
//             const mentorEmail = teacher ? `${teacher.email}` : null;
//             const mentorPhone = teacher ? `${teacher.phone_number}` : null;
//             const mentorDesignation = teacher ? `${teacher.designation}` : null;
//             const mentorDepartment = teacher ? `${teacher.department}` : null;

//             const res = await axiosSecure.patch(`/users/${studentId}`, {
//                 mentor_id: mentorId,
//                 mentor_name: mentorName,
//                 mentor_email: mentorEmail,
//                 mentor_phone: mentorPhone,
//                 mentor_designation: mentorDesignation,
//                 mentor_department: mentorDepartment,
//             });
//             return res.data;
//         },
//         onSuccess: () => {
//             queryClient.invalidateQueries(['users']);
//         },
//         onError: (error) => {
//             Swal.fire({
//                 title: 'Update Failed',
//                 text: `Failed to update mentor: ${error.message}`,
//                 icon: 'error',
//                 background: '#fef2f2',
//                 color: '#7f1d1d',
//                 iconColor: '#dc2626',
//                 confirmButtonText: 'Try again',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-red-500 to-red-600
//                         text-white font-medium py-2.5 px-6 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-700',
//                 },
//                 backdrop: `
//                     rgba(226, 55, 68, 0.1)
//                     center top
//                     no-repeat
//                     `,
//                 buttonsStyling: false
//             });
//         }
//     });

//     const assignMentors = async () => {
//         if (selectedTeachers.length === 0 || selectedStudents.length === 0) {
//             Swal.fire({
//                 title: 'Selection Required',
//                 text: 'Please select at least one teacher and one student',
//                 icon: 'warning',
//                 background: '#fffbeb',
//                 color: '#78350f',
//                 iconColor: '#d97706',
//                 confirmButtonText: 'Got it!',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-amber-500 to-amber-600
//                         text-white font-medium py-2.5 px-6 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-700',
//                 },
//                 backdrop: `
//                     rgba(251,191,36,0.1)
//                     center top
//                     no-repeat
//                     `,
//                 buttonsStyling: false
//             });
//             return;
//         }

//         setIsAssigning(true);

//         try {
//             // Get teacher info (user_id only)
//             const teacherInfo = selectedTeachers.map(teacherId => {
//                 const teacher = users.find(t => t.id === teacherId);
//                 return teacher ? {
//                     id: teacher.user_id,
//                     name: `${teacher.first_name} ${teacher.last_name}` // Only for display
//                 } : null;
//             }).filter(info => info);

//             if (teacherInfo.length === 0) {
//                 throw new Error("No valid teachers selected");
//             }

//             // For simplicity, assign all selected students to the first selected teacher
//             const mentorId = teacherInfo[0].id;
//             const mentorName = teacherInfo[0].name; // Only for display

//             const result = await Swal.fire({
//                 title: 'Confirm Assignment',
//                 text: `Are you sure you want to assign ${selectedStudents.length} student(s) to teacher ${mentorName}?`,
//                 icon: 'question',
//                 iconColor: '#0d9488',
//                 showCancelButton: true,
//                 confirmButtonColor: '#0d9488',
//                 cancelButtonColor: '#d33',
//                 confirmButtonText: 'Yes, assign them!',
//                 backdrop: `
//                     rgba(16,185,129,0.1)
//                     url("/images/confetti-teal.svg")
//                     center top
//                     no-repeat
//                     `,
//                 customClass: {
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-teal-700',
//                     htmlContainer: 'text-base text-gray-700',
//                     confirmButton: `
//                         bg-gradient-to-r from-teal-600 to-teal-500
//                         text-white font-medium py-2.5 px-6 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                         focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-opacity-50
//                     `,
//                     cancelButton: `
//                         py-2.5 px-6 rounded-lg p-1 transition-colors
//                     `
//                 },
//             });

//             if (!result.isConfirmed) {
//                 setIsAssigning(false);
//                 return;
//             }

//             // Show loading modal after confirmation
//             const loadingSwal = Swal.fire({
//                 title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-700">Assigning<span class="dot-animate inline-block w-[2ch] text-teal-800 text-left">.</span></span>',
//                 html: 'Please wait until the selected mentors and students are assigned.',
//                 icon: 'info',
//                 iconColor: '#0d9488',
//                 allowOutsideClick: false,
//                 showConfirmButton: false,
//                 backdrop: `
//                 url("/images/confetti-teal.svg")
//                 rgba(16,185,129,0.1)
//                 no-repeat
//                 center top
//             `,
//                 customClass: {
//                     popup: 'rounded-xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     htmlContainer: 'text-base text-gray-700',
//                 },
//                 didOpen: () => {
//                     const dotSpan = document.querySelector('.dot-animate');
//                     if (!dotSpan) return;
//                     let dots = 1;
//                     setInterval(() => {
//                         dots = (dots % 3) + 1;
//                         dotSpan.textContent = '.'.repeat(dots);
//                     }, 400);
//                 }
//             });

//             // Update each selected student with the mentor's ID
//             const updatePromises = selectedStudents.map(studentId => {
//                 const student = users.find(s => s.id === studentId);
//                 if (!student) return Promise.resolve();

//                 return updateMentorMutation.mutateAsync({
//                     studentId: student.user_id,
//                     mentorId
//                 });
//             });

//             await Promise.all(updatePromises);

//             // Close loading modal
//             await loadingSwal.close();

//             Swal.fire({
//                 icon: 'success',
//                 iconColor: '#0d9488',
//                 title: 'Assigned Successfully',
//                 text: `Students assigned to teacher ${mentorName}`,
//                 showConfirmButton: false,
//                 timer: 1500,
//                 backdrop: `
//                     rgba(16,185,129,0.1)
//                     url("/images/confetti-teal.svg")
//                     center top
//                     no-repeat
//                     `,
//                 customClass: {
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-teal-700',
//                     htmlContainer: 'text-gray-700',
//                     confirmButton: `
//                         bg-gradient-to-r from-teal-600 to-teal-500
//                         text-white font-medium py-2.5 px-6 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                         focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-opacity-50
//                     `,
//                 },
//             });

//             setSelectedTeachers([]);
//             setSelectedStudents([]);
//         } catch (error) {
//             Swal.fire({
//                 title: 'Assignment Error',
//                 text: `Error during assignment: ${error.message}`,
//                 icon: 'error',
//                 background: '#fef2f2',
//                 color: '#7f1d1d',
//                 iconColor: '#dc2626',
//                 confirmButtonText: 'Try again',
//                 width: '32rem',
//                 padding: '2rem',
//                 customClass: {
//                     confirmButton: `
//                         bg-gradient-to-r from-red-500 to-red-600
//                         text-white font-medium py-2.5 px-6 rounded-lg
//                         shadow-md hover:shadow-lg transition-all duration-300
//                     `,
//                     popup: 'rounded-2xl shadow-xl border border-white/30',
//                     icon: 'scale-90 md:scale-100',
//                     title: 'text-xl md:text-2xl font-bold text-red-700',
//                 },
//                 backdrop: `
//                     rgba(226, 55, 68, 0.1)
//                     center top
//                     no-repeat
//                     `,
//                 buttonsStyling: false
//             });
//         } finally {
//             setIsAssigning(false);
//         }
//     };

//     // Stats calculation
//     const statsStudents = selectedSemester === "All Semesters"
//         ? sortedStudents
//         : sortedStudents.filter(s => s.semester === selectedSemester);

//     // Calculate counts for the dashboard
//     const totalAvailableTeachers = sortedTeachers.length;
//     const totalAvailableStudents = sortedStudents.length;

//     // Count total mentor assignments by ID only
//     const totalMentorsAssigned = useMemo(() => {
//         return users.filter(user =>
//             user.role === "student" &&
//             user.department === userDepartment &&
//             user.mentor_id !== null &&
//             user.mentor_id !== undefined
//         ).length;
//     }, [users, userDepartment]);

//     // Count assigned and unassigned teachers by ID only
//     const [assignedTeachersCount, unassignedTeachersCount] = useMemo(() => {
//         const allTeachers = users.filter(user =>
//             user.role === "teacher" &&
//             user.department === userDepartment
//         );
//         const assigned = allTeachers.filter(teacher =>
//             users.some(student =>
//                 student.role === "student" &&
//                 student.department === userDepartment &&
//                 String(student.mentor_id) === teacher.user_id // Convert mentor_id to string
//             )
//         ).length;

//         return [assigned, allTeachers.length - assigned];
//     }, [users, userDepartment]);

//     // Update the stats object
//     const stats = {
//         assigned: statsStudents.length,
//         mentoring: statsStudents.filter(s => s.mentor_id).length,
//         completed: statsStudents.filter(s => s.student_level === "Graduate").length,
//         assignedTeachersCount,
//         unassignedTeachersCount
//     };

//     if (!userDepartment) {
//         return (
//             <div className="min-h-screen bg-gray-50 p-4 md:p-6 flex items-center justify-center">
//                 <div className="bg-white p-6 rounded-lg shadow-md text-center max-w-md">
//                     <h2 className="text-xl font-semibold text-red-600 mb-2">Department Not Assigned</h2>
//                     <p className="text-gray-600">
//                         Your account is not associated with any category. Please update your profile. If the problem remains unresolved, please get in touch with the administration.
//                     </p>
//                 </div>
//             </div>
//         );
//     }

//     if (isError) {
//         return (
//             <div className="min-h-screen bg-gray-50 p-4 md:p-6 flex items-center justify-center">
//                 <div className="bg-white p-6 rounded-lg shadow-md text-center">
//                     <h2 className="text-xl font-semibold text-red-600 mb-2">Error Loading Data</h2>
//                     <p className="text-gray-600">Failed to fetch user data. Please try again later.</p>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div className='pt-16 pb-8 min-h-screen'>
//             <Helmet>
//                 <title>Head Access | Smart Mentoring System</title>
//             </Helmet>

//             <h2 className="text-xl lg:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
//                 Department's Head Access
//             </h2>

//             {isLoading ? (
//                 <div className="flex flex-col justify-center items-center py-64 lg:py-80">
//                     <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
//                 </div>
//             ) : (
//                 <div className="flex flex-col">
//                     <div className="flex flex-col lg:flex-row gap-6 px-3 lg:px-4">
//                         {/* Teachers Table */}
//                         <div className="flex-1 bg-white p-4 rounded-xl customized-shadow">
//                             <div className="flex flex-1">
//                                 <div className="hidden md:block bg-blue-100 text-blue-800 px-4 py-1 rounded-full text-center text-sm font-medium mb-4 border border-blue-300">
//                                     <span className="font-semibold">Department:</span> {userDepartment}
//                                 </div>
//                             </div>

//                             <div className="flex flex-col-reverse md:flex-row-reverse justify-center items-center gap-5">
//                                 <button
//                                     onClick={assignMentors}
//                                     disabled={
//                                         selectedTeachers.length === 0 ||
//                                         selectedStudents.length === 0
//                                     }
//                                     className={`w-full md:w-auto btn btn-md rounded-lg ${selectedTeachers.length > 0 && selectedStudents.length > 0
//                                         ? 'bg-blue-800 hover:bg-blue-700 hover:shadow-md'
//                                         : 'bg-gray-400 cursor-not-allowed'
//                                         } text-white flex items-center transition-colors`}
//                                 >
//                                     Assign Selected Mentors
//                                     <IoArrowRedoCircle className="text-xl ml-1" />
//                                 </button>
//                                 {/* <button className="w-full md:w-auto btn btn-md bg-teal-800 text-white hover:bg-teal-700 flex items-center transition-colors">
//                                     Head Target and KPI <IoArrowRedoCircle className="text-xl" />
//                                 </button> */}
//                             </div>

//                             <div className="flex justify-center gap-4 font-medium capitalize my-3">
//                                 {selectedTeachers.length > 0 && (
//                                     <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm border border-blue-300">
//                                         <span className="font-bold">{selectedTeachers.length}</span> teacher selected
//                                     </span>
//                                 )}
//                                 {selectedStudents.length > 0 && (
//                                     <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm border border-green-300">
//                                         <span className="font-bold">{selectedStudents.length}</span> students selected
//                                     </span>
//                                 )}
//                             </div>

//                             <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-3">
//                                 <div className="flex items-center gap-2 text-lg font-medium">
//                                     <h3 className="flex items-center gap-2">
//                                         <FaChalkboardTeacher /> Teachers List
//                                     </h3>
//                                 </div>
//                                 <div className="flex items-center gap-2 text-lg font-medium">
//                                     <h3>Total Available Teachers:</h3>
//                                     <span className="font-bold">{unassignedTeachersCount}</span>
//                                 </div>
//                                 <div className="relative w-full md:w-auto">
//                                     <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600" />
//                                     <input
//                                         type="text"
//                                         placeholder="Search by ID or name..."
//                                         className="pl-10 py-2 border border-gray-500 rounded-lg w-full md:w-64 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
//                                         value={teacherSearch}
//                                         onChange={(e) => setTeacherSearch(e.target.value)}
//                                         disabled={totalAvailableTeachers === 0}
//                                     />
//                                 </div>
//                             </div>

//                             <div className="overflow-x-auto">
//                                 <div className="max-h-[550px] overflow-y-auto relative">
//                                     <table className="min-w-full divide-y divide-gray-200 border whitespace-nowrap">
//                                         <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-left text-white font-medium uppercase tracking-wider sticky top-0 z-10">
//                                             <tr>
//                                                 <th className="px-3 py-3">
//                                                     <input
//                                                         type="checkbox"
//                                                         checked={filteredTeachers.length > 0 && selectedTeachers.length === filteredTeachers.length}
//                                                         onChange={() => toggleAll('teacher')}
//                                                         className="h-4 w-4 flex items-center text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
//                                                         disabled={totalAvailableTeachers === 0}
//                                                     />
//                                                 </th>
//                                                 <th className="px-2 py-3">SL</th>
//                                                 <th className="px-6 py-3">Teacher ID</th>
//                                                 <th className="px-6 py-3">Name</th>
//                                                 <th className="px-6 py-3">Role</th>
//                                             </tr>
//                                         </thead>
//                                         <tbody className="bg-white divide-y divide-gray-200">
//                                             {filteredTeachers.length > 0 ? (
//                                                 filteredTeachers.map((teacher, index) => (
//                                                     <tr
//                                                         key={teacher.id}
//                                                         className={`hover:bg-teal-50 cursor-pointer ${selectedTeachers.includes(teacher.id) ? 'bg-teal-50' : ''}`}
//                                                         onClick={(e) => toggleSelection('teacher', teacher.id, e)}
//                                                     >
//                                                         <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
//                                                             <input
//                                                                 type="checkbox"
//                                                                 checked={selectedTeachers.includes(teacher.id)}
//                                                                 onChange={() => toggleSelection('teacher', teacher.id, { target: {} })}
//                                                                 className="h-4 w-4 flex items-center text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
//                                                             />
//                                                         </td>
//                                                         <td className="px-2 py-2.5 text-sm">{index + 1}</td>
//                                                         <td className="px-6 py-2.5 text-sm font-semibold text-teal-700">{teacher.user_id}</td>
//                                                         <td className="px-6 py-2.5 text-sm">
//                                                             {teacher.first_name} {teacher.last_name}
//                                                         </td>
//                                                         <td className="px-6 py-2.5">
//                                                             <span className="px-2 py-1 text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800 capitalize border border-blue-300">
//                                                                 {teacher.role}
//                                                             </span>
//                                                         </td>
//                                                     </tr>
//                                                 ))
//                                             ) : (
//                                                 <tr>
//                                                     <td colSpan="6" className="px-6 py-4 text-center">
//                                                         {totalAvailableTeachers === 0 ?
//                                                             "All teachers are currently assigned as mentors or not available" :
//                                                             "No teachers match your search criteria"}
//                                                     </td>
//                                                 </tr>
//                                             )}
//                                         </tbody>
//                                     </table>
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Students Table */}
//                         <div className="flex-1 bg-white p-4 rounded-xl customized-shadow">
//                             <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
//                                 <FaUserGraduate /> Available Students:
//                                 <span className="font-bold">{totalAvailableStudents}</span>
//                             </h3>

//                             {/* Stats Cards */}
//                             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-7">
//                                 <div className="flex items-center gap-2 bg-blue-100 text-blue-800 p-2 rounded-md shadow-md border border-blue-300">
//                                     <div className="flex items-center gap-1.5">
//                                         <FaUsers />
//                                         <h4 className="font-medium">Total Assigned Teachers:</h4>
//                                     </div>
//                                     <p className="font-bold">{stats.assignedTeachersCount || "N/A"}</p>
//                                 </div>
//                                 <div className="flex items-center gap-2 bg-green-100 text-green-800 p-2 rounded-md shadow-md border border-green-300">
//                                     <div className="flex items-center gap-1.5">
//                                         <FaUserCheck />
//                                         <h4 className="font-medium">Total Mentoring Students:</h4>
//                                     </div>
//                                     <p className="font-bold">{totalMentorsAssigned || "N/A"}</p>
//                                 </div>
//                                 <div className="flex items-center gap-2 bg-purple-100 text-purple-800 p-2 rounded-md shadow-md border border-purple-300">
//                                     <div className="flex items-center gap-1.5">
//                                         <GiGraduateCap />
//                                         <h3 className="hidden md:block font-medium">Total Pass Out/Completed:</h3>
//                                         <h3 className="block md:hidden font-medium">Total Pass Out:</h3>
//                                     </div>
//                                     <p className="font-bold">{stats.completed || "N/A"}</p>
//                                 </div>
//                             </div>

//                             <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-3">
//                                 <div className="flex items-center gap-2">
//                                     <h3 className="text-lg font-medium flex items-center gap-2">
//                                         <FaChalkboardTeacher /> Mentoring Student List
//                                     </h3>
//                                 </div>
//                                 <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
//                                     {/* Semester Selector Button */}
//                                     <button
//                                         onClick={() => setShowSemesterModal(true)}
//                                         className="w-full md:w-40 p-2 border border-gray-500 focus:outline-none focus:ring-1 focus:ring-teal-600 rounded-lg flex items-center justify-between bg-white hover:bg-gray-50 transition-colors"
//                                         disabled={totalAvailableStudents === 0}
//                                     >
//                                         <span className="truncate font-medium">{selectedSemester}</span>
//                                         <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
//                                         </svg>
//                                     </button>

//                                     {/* Search Input */}
//                                     <div className="relative w-full md:w-80">
//                                         <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600" />
//                                         <input
//                                             type="text"
//                                             placeholder="Search by ID, name or semester..."
//                                             className="pl-10 py-2 border border-gray-500 rounded-lg w-full placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
//                                             value={studentSearch}
//                                             onChange={(e) => setStudentSearch(e.target.value)}
//                                             disabled={totalAvailableStudents === 0}
//                                         />
//                                     </div>
//                                 </div>
//                             </div>

//                             {/* Semester Selection Modal */}
//                             <AnimatePresence>
//                                 {showSemesterModal && (
//                                     <motion.div
//                                         initial={{ opacity: 0 }}
//                                         animate={{ opacity: 1 }}
//                                         exit={{ opacity: 0 }}
//                                         transition={{ type: "spring", damping: 20, stiffness: 300 }}
//                                         className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
//                                         onClick={() => setShowSemesterModal(false)}
//                                     >
//                                         <motion.div
//                                             className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[40vh] flex flex-col border border-white/20"
//                                             onClick={(e) => e.stopPropagation()}
//                                             initial={{ y: 20 }}
//                                             animate={{ y: 0 }}
//                                             exit={{ y: 20 }}
//                                         >
//                                             <div className="sticky top-0 p-3 border-b flex justify-between items-center z-10">
//                                                 <h3 className="font-medium text-gray-800">Select Semester</h3>
//                                                 <button
//                                                     onClick={() => setShowSemesterModal(false)}
//                                                     className="text-gray-600 p-1 rounded-full hover:bg-gray-200"
//                                                 >
//                                                     <FaTimes className="h-5 w-5" />
//                                                 </button>
//                                             </div>
//                                             <div className="overflow-y-auto flex-1">
//                                                 <div className="p-2">
//                                                     {availableSemesters.map((semester, index) => (
//                                                         <motion.div
//                                                             key={semester}
//                                                             onClick={() => {
//                                                                 setSelectedSemester(semester);
//                                                                 setShowSemesterModal(false);
//                                                             }}
//                                                             className={`px-6 py-3 cursor-pointer transition-all duration-200 flex items-center rounded-lg mx-2 my-1 ${selectedSemester === semester
//                                                                 ? "bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-800 font-semibold"
//                                                                 : "hover:bg-teal-50/80 hover:font-medium text-gray-800"
//                                                                 }`}
//                                                             whileHover={{ scale: 1.02 }}
//                                                             whileTap={{ scale: 0.98 }}
//                                                             initial={{ opacity: 0, x: -10 }}
//                                                             animate={{ opacity: 1, x: 0 }}
//                                                             transition={{ delay: index * 0.05 }}
//                                                         >
//                                                             <span className="flex-grow">{semester}</span>
//                                                             {selectedSemester === semester && (
//                                                                 <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                                                                     <GiCheckMark className="h-4 w-4 text-teal-600" />
//                                                                 </span>
//                                                             )}
//                                                         </motion.div>
//                                                     ))}
//                                                 </div>
//                                             </div>

//                                             <div className="sticky bottom-0 p-2 border-t text-center">
//                                                 <p className="text-xs text-gray-600">
//                                                     {availableSemesters.length} {availableSemesters.length === 1 ? "option" : "options"} available
//                                                 </p>
//                                             </div>
//                                         </motion.div>
//                                     </motion.div>
//                                 )}
//                             </AnimatePresence>

//                             {/* Students Table */}
//                             <div className="overflow-x-auto">
//                                 <div className="max-h-[550px] overflow-y-auto relative">
//                                     <table className="min-w-full divide-y divide-gray-200 border whitespace-nowrap">
//                                         <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-medium uppercase tracking-wider sticky top-0 z-10">
//                                             <tr>
//                                                 <th className="px-3 py-3">
//                                                     <input
//                                                         type="checkbox"
//                                                         checked={filteredStudents.length > 0 && selectedStudents.length === filteredStudents.length}
//                                                         onChange={() => toggleAll('student')}
//                                                         className="h-4 w-4 flex items-center text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
//                                                         disabled={totalAvailableStudents === 0}
//                                                     />
//                                                 </th>
//                                                 <th className="px-2 py-3">SL</th>
//                                                 <th className="px-6 py-3">Student ID</th>
//                                                 <th className="px-6 py-3">Name</th>
//                                                 <th className="px-6 py-3">Semester</th>
//                                                 <th className="px-6 py-3">Role</th>
//                                             </tr>
//                                         </thead>
//                                         <tbody className="bg-white divide-y divide-gray-200">
//                                             {filteredStudents.length > 0 ? (
//                                                 filteredStudents.map((student, index) => (
//                                                     <tr
//                                                         key={student.id}
//                                                         className={`hover:bg-teal-50 cursor-pointer ${selectedStudents.includes(student.id) ? 'bg-teal-50' : ''}`}
//                                                         onClick={(e) => toggleSelection('student', student.id, e)}
//                                                     >
//                                                         <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
//                                                             <input
//                                                                 type="checkbox"
//                                                                 checked={selectedStudents.includes(student.id)}
//                                                                 onChange={() => toggleSelection('student', student.id, { target: {} })}
//                                                                 className="h-4 w-4 flex items-center text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
//                                                             />
//                                                         </td>
//                                                         <td className="px-2 py-2.5 text-sm">{index + 1}</td>
//                                                         <td className="px-6 py-2.5 text-sm font-semibold text-teal-800">{student.user_id}</td>
//                                                         <td className="px-6 py-2.5 text-sm">
//                                                             {student.first_name} {student.last_name}
//                                                         </td>
//                                                         <td className="px-6 py-2.5 text-sm">
//                                                             {student.semester || "N/A"}
//                                                         </td>
//                                                         <td className="px-6 py-2.5">
//                                                             <span className="px-2 py-1 text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 capitalize border border-green-300">
//                                                                 {student.role}
//                                                             </span>
//                                                         </td>
//                                                     </tr>
//                                                 ))
//                                             ) : (
//                                                 <tr>
//                                                     <td colSpan="8" className="px-6 py-4 text-center">
//                                                         {totalAvailableStudents === 0 ?
//                                                             "All students are currently assigned to mentors or not available" :
//                                                             "No students match your search criteria"}
//                                                     </td>
//                                                 </tr>
//                                             )}
//                                         </tbody>
//                                     </table>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// };

// export default HeadAccess;