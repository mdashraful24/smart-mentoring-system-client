import { useState, useRef, useEffect } from "react";
import useAuth from "./useAuth";
import useDataFetch from "./useDataFetch";
import useHiddenFeatures from "./useHiddenFeatures";
import { FaCalendarAlt, FaChalkboardTeacher, FaClipboardList, FaComments, FaFileAlt, FaHandshake, FaUsersCog, FaUserTie } from "react-icons/fa";
import { FaPersonDotsFromLine, FaUserGroup } from "react-icons/fa6";
import { SiCoursera } from "react-icons/si";
import { Bot } from "lucide-react";

// Constants for better maintainability
const NOTIFICATION_HOVER_DELAY = 300;
const MAX_NOTIFICATION_COUNT = 9;

const useNotifications = () => {
    // Hooks
    const { user } = useAuth();
    const { isMentor } = useHiddenFeatures();

    // State
    const [notificationOpen, setNotificationOpen] = useState(false);
    const [notificationHovered, setNotificationHovered] = useState(false);

    // Refs
    const notificationRef = useRef(null);
    const notificationHoverTimeoutRef = useRef(null);

    // Data fetching
    const {
        totalUnreadMessagesCount,
        unreadMessageCount,
        totalPendingCounsellingReportsCount,
        pendingRequest,
        totalUnreadRequestFromMentorCount,
        unreadGroupMessagesCount,
        unreadCoursesGroupMessagesCount,
        totalPendingMeetingsCount,
        totalPendingNextMeetingsCount,
        totalUnreadAnnouncementsCount,
        totalPendingCourseTeacherRequestsCount,
        totalAcceptedCourseTeacherRequestsCount,
        totalRejectedCourseTeacherRequestsCount,
        totalPendingMeetingsWithCourseTeacherCount,
        pendingAiRecommendationsCount,
    } = useDataFetch();

    // Utility functions
    const formatNotificationCount = (count) => {
        return count > MAX_NOTIFICATION_COUNT ? `${MAX_NOTIFICATION_COUNT}+` : count;
    };

    // Quick links configuration
    const getQuickLinksConfig = () => {
        const teacherMentorLinks = isMentor ? [
            {
                title: "AI Recommendations",
                icon: <Bot className="w-4 h-4 animate-bounce" />,
                path: "/advisorAccess/ai-recommendations",
                color: "bg-gray-200",
                count: pendingAiRecommendationsCount,
                showForRoles: ["teacher"],
            },
            {
                title: "Mentor Group",
                icon: <FaUserGroup className="w-4 h-4" />,
                path: "/advisorAccess/my-mentoring-group",
                color: "bg-indigo-100 border-indigo-100 text-indigo-600",
                count: unreadGroupMessagesCount,
                showForRoles: ["teacher"],
            },
            {
                title: "Req. to Mentor",
                icon: <FaHandshake className="w-4 h-4" />,
                path: "/courseCounselling/requestToMentor/historyToMentor",
                color: "bg-amber-100 border-amber-100 text-amber-600",
                count: totalUnreadRequestFromMentorCount,
                showForRoles: ["teacher"],
            },
            {
                title: "Req. from Mentor",
                icon: <FaPersonDotsFromLine className="w-4 h-4" />,
                path: "/courseCounselling/requestFromMentor",
                color: "bg-orange-100 border-orange-100 text-orange-700",
                count: pendingRequest,
                showForRoles: ["teacher"],
            },
            {
                title: "Req. from Proctor",
                icon: <FaUsersCog className="w-4 h-4" />,
                path: "/advisorAccess/proctor-office",
                color: "bg-rose-100 border-rose-100 text-rose-600",
                count: "",
                showForRoles: ["teacher"],
            },
            {
                title: "Req. from Course Teacher",
                icon: <FaChalkboardTeacher className="w-4 h-4" />,
                path: "/advisorAccess/course-teacher",
                color: "bg-teal-100 border-teal-100 text-teal-600",
                count: totalPendingCourseTeacherRequestsCount,
                showForRoles: ["teacher"],
            },
        ] : [];

        const teacherSpecificLinks = [
            {
                title: "Req. to Course Teacher",
                icon: <FaChalkboardTeacher className="w-4 h-4" />,
                path: "/course-teacher/request-to-mentor/all-requests-list",
                color: "bg-teal-100 border-teal-100 text-teal-600",
                count: (totalAcceptedCourseTeacherRequestsCount || 0) + (totalRejectedCourseTeacherRequestsCount || 0),
                showForRoles: ["teacher"],
            },
            {
                title: "Course Teachers Meeting",
                icon: <FaCalendarAlt className="w-4 h-4" />,
                path: "/meetings-with-course-teachers",
                color: "bg-emerald-100 border-emerald-100 text-emerald-600",
                count: totalPendingMeetingsWithCourseTeacherCount,
                showForRoles: ["teacher"],
            },
            {
                title: "Course Counselling",
                icon: <FaClipboardList className="w-4 h-4" />,
                path: "/courseCounselling/counselingHistory",
                color: "bg-purple-100 border-purple-100 text-purple-600",
                count: unreadMessageCount,
                showForRoles: ["teacher"],
            },
        ];

        const studentSpecificLinks = [
            {
                title: "Counselling Reports",
                icon: <FaFileAlt className="w-4 h-4" />,
                path: "/counsellingReports",
                color: "bg-orange-100 border-orange-100 text-orange-600",
                count: (unreadMessageCount || 0) + (totalPendingCounsellingReportsCount || 0),
                showForRoles: ["student"],
            },
            {
                title: "Mentor Group",
                icon: <FaUserGroup className="w-4 h-4" />,
                path: "/mentorGroup",
                color: "bg-indigo-100 border-indigo-100 text-indigo-600",
                count: unreadGroupMessagesCount,
                showForRoles: ["student"],
            },
            {
                title: "Mentor Meetings",
                icon: <FaUserTie className="w-4 h-4" />,
                path: "/with-mentor",
                color: "bg-amber-100 border-amber-100 text-amber-600",
                count: totalPendingMeetingsCount,
                showForRoles: ["student"],
            },
            {
                title: "Next Meeting",
                icon: <FaCalendarAlt className="w-4 h-4" />,
                path: "/next",
                color: "bg-emerald-100 border-emerald-100 text-emerald-600",
                count: totalPendingNextMeetingsCount,
                showForRoles: ["student"],
            },
        ];

        const commonLinks = [
            {
                title: "Courses Group",
                icon: <SiCoursera className="w-4 h-4" />,
                path: "/courses-group",
                color: "bg-slate-200 border-slate-100",
                count: unreadCoursesGroupMessagesCount,
                showForRoles: ["teacher", "student"],
            },
            {
                title: "Open Discussions",
                icon: <FaComments className="w-4 h-4" />,
                path: "/open-discussion",
                color: "bg-blue-100 border-blue-100 text-blue-600",
                count: totalUnreadMessagesCount,
                showForRoles: ["teacher", "student"],
            },
            {
                title: "Announcements",
                icon: <FaComments className="w-4 h-4" />,
                path: "/dashboard",
                color: "bg-red-100 border-red-100 text-red-600",
                count: totalUnreadAnnouncementsCount,
                showForRoles: ["teacher", "student"],
            },
        ];

        return [
            ...teacherMentorLinks,
            ...teacherSpecificLinks,
            ...studentSpecificLinks,
            ...commonLinks,
        ];
    };

    const baseQuickLinks = getQuickLinksConfig();

    // Filter quick links based on user role
    const filteredQuickLinks = user
        ? baseQuickLinks.filter((link) =>
            link.showForRoles.includes(user.role?.toLowerCase())
        )
        : [];

    // Calculate total notifications
    const totalNotifications = filteredQuickLinks.reduce(
        (total, link) => total + (link.count || 0),
        0
    );

    // Event handlers
    const toggleNotificationsClick = () => {
        setNotificationOpen((prev) => !prev);
        setNotificationHovered(false);
    };

    const handleNotificationHover = () => {
        if (notificationHoverTimeoutRef.current) {
            clearTimeout(notificationHoverTimeoutRef.current);
        }
        setNotificationHovered(true);
        setNotificationOpen(true);
    };

    const handleNotificationLeave = () => {
        notificationHoverTimeoutRef.current = setTimeout(() => {
            setNotificationHovered(false);
            if (!notificationOpen) {
                setNotificationOpen(false);
            }
        }, NOTIFICATION_HOVER_DELAY);
    };

    // Effects
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (notificationRef.current && !notificationRef.current.contains(event.target)) {
                setNotificationOpen(false);
                setNotificationHovered(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    // Cleanup effect
    useEffect(() => {
        return () => {
            if (notificationHoverTimeoutRef.current) {
                clearTimeout(notificationHoverTimeoutRef.current);
            }
        };
    }, []);

    return {
        // State
        notificationOpen,
        notificationHovered,

        // Refs
        notificationRef,

        // Data
        user,
        filteredQuickLinks,
        totalNotifications,

        // Functions
        formatNotificationCount,
        toggleNotificationsClick,
        handleNotificationHover,
        handleNotificationLeave,
    };
};

export default useNotifications;






// import { useState, useRef, useEffect } from "react";
// import useAuth from "./useAuth";
// import useDataFetch from "./useDataFetch";
// import { FaCalendarAlt, FaCalendarCheck, FaChalkboardTeacher, FaClipboardList, FaComments, FaFileAlt, FaHandshake, FaUsersCog, FaUserTie } from "react-icons/fa";
// import { FaPersonDotsFromLine, FaUserGroup } from "react-icons/fa6";
// import { SiCoursera } from "react-icons/si";
// import useHiddenFeatures from "./useHiddenFeatures";
// import { Bot } from "lucide-react";

// const useNotifications = () => {
//     const { user } = useAuth();
//     const { isMentor } = useHiddenFeatures();
//     const [notificationOpen, setNotificationOpen] = useState(false);
//     const [notificationHovered, setNotificationHovered] = useState(false);
//     const notificationRef = useRef(null);
//     const notificationHoverTimeoutRef = useRef(null);

//     const {
//         totalUnreadMessagesCount,
//         unreadMessageCount,
//         totalPendingCounsellingReportsCount,
//         pendingRequest,
//         totalUnreadRequestFromMentorCount,
//         unreadGroupMessagesCount,
//         unreadCoursesGroupMessagesCount,
//         totalPendingMeetingsCount,
//         totalPendingNextMeetingsCount,
//         totalUnreadAnnouncementsCount,
//         totalPendingCourseTeacherRequestsCount,
//         totalAcceptedCourseTeacherRequestsCount,
//         totalRejectedCourseTeacherRequestsCount,
//         totalPendingMeetingsWithCourseTeacherCount,
//     } = useDataFetch();

//     const formatNotificationCount = (count) => {
//         return count > 9 ? "9+" : count;
//     };

//     // Base quick links configuration
//     const baseQuickLinks = [
//         // Only show for teachers
//         ...(isMentor
//             ? [
//                 {
//                     title: "AI Recommendations",
//                     icon: <Bot className="w-4 h-4 animate-bounce" />,
//                     path: "/advisorAccess/ai-recommendations",
//                     color: "bg-gray-200",
//                     count: "",
//                     showForRoles: ["teacher"],
//                 },
//                 {
//                     title: "Mentor Group",
//                     icon: <FaUserGroup className="w-4 h-4" />,
//                     path: "/advisorAccess/my-mentoring-group",
//                     color: "bg-indigo-100 border-indigo-100 text-indigo-600",
//                     count: unreadGroupMessagesCount,
//                     showForRoles: ["teacher"],
//                 },
//                 {
//                     title: "Req. to Mentor",
//                     icon: <FaHandshake className="w-4 h-4" />,
//                     path: "/courseCounselling/requestToMentor/historyToMentor",
//                     color: "bg-amber-100 border-amber-100 text-amber-600",
//                     count: totalUnreadRequestFromMentorCount,
//                     showForRoles: ["teacher"],
//                 },
//                 {
//                     title: "Req. from Mentor",
//                     icon: <FaPersonDotsFromLine className="w-4 h-4" />,
//                     path: "/courseCounselling/requestFromMentor",
//                     color: "bg-orange-100 border-orange-100 text-orange-700",
//                     count: pendingRequest,
//                     showForRoles: ["teacher"],
//                 },
//                 {
//                     title: "Req. from Proctor",
//                     icon: <FaUsersCog className="w-4 h-4" />,
//                     path: "/advisorAccess/proctor-office",
//                     color: "bg-rose-100 border-rose-100 text-rose-600",
//                     count: "",
//                     showForRoles: ["teacher"],
//                 },
//                 {
//                     title: "Req. from Course Teacher",
//                     icon: <FaChalkboardTeacher className="w-4 h-4" />,
//                     path: "/advisorAccess/course-teacher",
//                     color: "bg-teal-100 border-teal-100 text-teal-600",
//                     count: totalPendingCourseTeacherRequestsCount,
//                     showForRoles: ["teacher"],
//                 },
//             ]
//             : []),
//         {
//             title: "Req. to Course Teacher",
//             icon: <FaChalkboardTeacher className="w-4 h-4" />,
//             path: "/request-to-course-teacher",
//             color: "bg-teal-100 border-teal-100 text-teal-600",
//             count: (totalAcceptedCourseTeacherRequestsCount || 0) + (totalRejectedCourseTeacherRequestsCount || 0),
//             showForRoles: ["teacher"],
//         },
//         {
//             title: "Course Teachers Meeting",
//             icon: <FaCalendarAlt className="w-4 h-4" />,
//             path: "/meetings-with-course-teachers",
//             color: "bg-emerald-100 border-emerald-100 text-emerald-600",
//             count: totalPendingMeetingsWithCourseTeacherCount,
//             showForRoles: ["teacher"],
//         },
//         {
//             title: "Course Counselling",
//             icon: <FaClipboardList className="w-4 h-4" />,
//             path: "/courseCounselling/counselingHistory",
//             color: "bg-purple-100 border-purple-100 text-purple-600",
//             count: unreadMessageCount,
//             showForRoles: ["teacher"],
//         },

//         // Only show for students
//         {
//             title: "Counselling Reports",
//             icon: <FaFileAlt className="w-4 h-4" />,
//             path: "/counsellingReports",
//             color: "bg-orange-100 border-orange-100 text-orange-600",
//             count: (unreadMessageCount || 0) + (totalPendingCounsellingReportsCount || 0),
//             showForRoles: ["student"],
//         },
//         {
//             title: "Mentor Group",
//             icon: <FaUserGroup className="w-4 h-4" />,
//             path: "/mentorGroup",
//             color: "bg-indigo-100 border-indigo-100 text-indigo-600",
//             count: unreadGroupMessagesCount,
//             showForRoles: ["student"],
//         },
//         {
//             title: "Mentor Meetings",
//             icon: <FaUserTie className="w-4 h-4" />,
//             path: "/with-mentor",
//             color: "bg-amber-100 border-amber-100 text-amber-600",
//             count: totalPendingMeetingsCount,
//             showForRoles: ["student"],
//         },
//         {
//             title: "Next Meeting",
//             icon: <FaCalendarAlt className="w-4 h-4" />,
//             path: "/next",
//             color: "bg-emerald-100 border-emerald-100 text-emerald-600",
//             count: totalPendingNextMeetingsCount,
//             showForRoles: ["student"],
//         },

//         // Show for all users
//         {
//             title: "Courses Group",
//             icon: <SiCoursera className="w-4 h-4" />,
//             path: "/courses-group",
//             color: "bg-slate-200 border-slate-100",
//             count: unreadCoursesGroupMessagesCount,
//             showForRoles: ["teacher", "student"],
//         },
//         {
//             title: "Open Discussions",
//             icon: <FaComments className="w-4 h-4" />,
//             path: "/open-discussion",
//             color: "bg-blue-100 border-blue-100 text-blue-600",
//             count: totalUnreadMessagesCount,
//             showForRoles: ["teacher", "student"],
//         },
//         {
//             title: "Announcements",
//             icon: <FaComments className="w-4 h-4" />,
//             path: "/dashboard",
//             color: "bg-red-100 border-red-100 text-red-600",
//             count: totalUnreadAnnouncementsCount,
//             showForRoles: ["teacher", "student"],
//         },
//     ];

//     const filteredQuickLinks = user
//         ? baseQuickLinks.filter((link) =>
//             link.showForRoles.includes(user.role?.toLowerCase())
//         )
//         : [];

//     const totalNotifications = filteredQuickLinks.reduce(
//         (total, link) => total + (link.count || 0),
//         0
//     );

//     useEffect(() => {
//         const handleClickOutside = (event) => {
//             if (notificationRef.current && !notificationRef.current.contains(event.target)) {
//                 setNotificationOpen(false);
//                 setNotificationHovered(false);
//             }
//         };
//         document.addEventListener("mousedown", handleClickOutside);
//         return () => {
//             document.removeEventListener("mousedown", handleClickOutside);
//         };
//     }, []);

//     const toggleNotificationsClick = () => {
//         setNotificationOpen((prev) => !prev);
//         setNotificationHovered(false);
//     };

//     const handleNotificationHover = () => {
//         if (notificationHoverTimeoutRef.current) {
//             clearTimeout(notificationHoverTimeoutRef.current);
//         }
//         setNotificationHovered(true);
//         setNotificationOpen(true);
//     };

//     const handleNotificationLeave = () => {
//         notificationHoverTimeoutRef.current = setTimeout(() => {
//             setNotificationHovered(false);
//             if (!notificationOpen) {
//                 setNotificationOpen(false);
//             }
//         }, 300);
//     };

//     return {
//         user,
//         notificationRef,
//         notificationOpen,
//         notificationHovered,
//         filteredQuickLinks,
//         totalNotifications,
//         formatNotificationCount,
//         toggleNotificationsClick,
//         handleNotificationHover,
//         handleNotificationLeave,
//     };
// };

// export default useNotifications;