import { NavLink, useLocation } from "react-router-dom";
import { FaSignInAlt, FaUserEdit, FaUserGraduate, FaChalkboardTeacher, FaTachometerAlt, FaHeadset, FaFileAlt, FaUsers, FaComments, FaUserShield, FaUserTie, FaSignOutAlt, FaUserFriends, FaChevronUp, FaChevronDown, FaRegCalendarAlt } from "react-icons/fa";
import { FiUserCheck } from "react-icons/fi";
import { MdAnnouncement, MdEditDocument } from "react-icons/md";
import { LuBrain } from "react-icons/lu";
import { SiCoursera } from "react-icons/si";
import { RiFileList3Fill } from "react-icons/ri";
import useHiddenFeatures from "../Hooks/useHiddenFeatures";
import { useState, useEffect } from "react";

const UsersLayout = ({ user, handleLogout, closeMenu }) => {
    const { isTeacher, isStudent, isMentor, isHead, isAssociateHead, isProfileIncomplete } = useHiddenFeatures();
    const [isMeetingOpen, setIsMeetingOpen] = useState(false);
    const [isTeacherRequestsOpen, setIsTeacherRequestsOpen] = useState(false);
    const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
    const location = useLocation();

    // Define dropdown route groups
    const meetingRoutes = ["/with-mentor", "/next"];
    const teacherRequestRoutes = ["/course-teacher/request-to-mentor", "/course-teacher/request-to-mentor/all-requests-list", "/meetings-with-course-teachers"];
    const announcementRoutes = ["/announcement", "/announcements-list"];

    // Automatically open/close dropdowns based on current route
    useEffect(() => {
        setIsMeetingOpen(meetingRoutes.some(route => location.pathname.includes(route)));
        setIsTeacherRequestsOpen(teacherRequestRoutes.some(route => location.pathname.includes(route)));
        setIsAnnouncementOpen(announcementRoutes.some(route => location.pathname.includes(route)));
    }, [location.pathname]);

    const navItemClass = ({ isActive }) =>
        `flex items-center gap-3 px-4 py-2 text-lg rounded-lg transition-all duration-100 ${isActive
            ? "text-teal-300 font-semibold bg-teal-900/20 border-l-2 border-r-2 border-teal-400"
            : "font-medium hover:text-teal-300 hover:bg-teal-900/10"
        }`;

    const logoutButtonClass = "md:hidden flex items-center gap-3 px-4 py-3 text-lg font-medium text-gray-300 hover:text-red-400 hover:bg-red-900/20 hover:border-l-2 hover:border-r-2 border-red-400 rounded-lg w-full text-left";

    const renderProfileSection = () => (
        <li>
            <NavLink to="/" onClick={closeMenu} className={navItemClass}>
                {isStudent ? (
                    <>
                        <FaUserGraduate className="text-lg" />
                        <span>Student Profile</span>
                    </>
                ) : isTeacher ? (
                    <>
                        <FaChalkboardTeacher className="text-lg" />
                        <span>Teacher Profile</span>
                    </>
                ) : null}
            </NavLink>
        </li>
    );

    const renderProfileUpdateSection = () => {
        // For teachers, always show "Edit Profile" regardless of profile completion status
        if (isTeacher) {
            return (
                <li>
                    <NavLink to="/userProfileEdit" onClick={closeMenu} className={navItemClass}>
                        <FaUserEdit className="text-lg" />
                        <span>Edit Profile</span>
                    </NavLink>
                </li>
            );
        }

        // For students, show both route
        return (
            <li>
                <NavLink
                    to={isProfileIncomplete ? "/userInfoForm" : "/userProfileEdit"}
                    onClick={closeMenu}
                    className={navItemClass}
                >
                    <FaUserEdit className="text-lg" />
                    <span>{isProfileIncomplete ? "Profile Update" : "Edit Profile"}</span>
                </NavLink>
            </li>
        );
    };

    const renderStudentSpecificItems = () => (
        <>
            <li>
                <NavLink to="/counsellingReports" onClick={closeMenu} className={navItemClass}>
                    <FaFileAlt className="text-lg" />
                    <span>Counselling Reports</span>
                </NavLink>
            </li>
            <li>
                <button
                    onClick={() => setIsMeetingOpen(!isMeetingOpen)}
                    className="flex items-center justify-between gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-100 font-medium hover:text-teal-300 hover:bg-teal-900/10"
                >
                    <div className="flex items-center gap-3">
                        <RiFileList3Fill className="text-lg" />
                        <span>Meetings</span>
                    </div>
                    <span>
                        {isMeetingOpen ? <FaChevronUp /> : <FaChevronDown />}
                    </span>
                </button>

                {/* Dropdown items */}
                {isMeetingOpen && (
                    <ul className="ml-6 mt-2 space-y-2">
                        <li>
                            <NavLink
                                to="/with-mentor"
                                onClick={closeMenu}
                                className={navItemClass}
                            >
                                <FaUserTie className="text-lg" />
                                <span>With Mentor</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/next"
                                onClick={closeMenu}
                                className={navItemClass}
                            >
                                <FaRegCalendarAlt className="text-lg" />
                                <span>Next Meetings</span>
                            </NavLink>
                        </li>
                    </ul>
                )}
            </li>
            <li>
                <NavLink
                    to={"/mentorGroup"}
                    onClick={closeMenu}
                    className={navItemClass}
                >
                    <FaUserFriends className="text-lg" />
                    <span>Mentor Group</span>
                </NavLink>
            </li>
        </>
    );

    const renderTeacherSpecificItems = () => (
        <>
            {isHead && (
                <>
                    <li>
                        <NavLink to="/allStudents" onClick={closeMenu} className={navItemClass}>
                            <FaUsers className="text-lg" />
                            <span>All Students</span>
                        </NavLink>
                    </li>
                    <li>
                        <NavLink to="/headAccess" onClick={closeMenu} className={navItemClass}>
                            <FaUserShield className="text-lg" />
                            <span>Head Access</span>
                        </NavLink>
                    </li>
                </>
            )}

            {isAssociateHead && (
                <li>
                    <NavLink to="/associateHeadAccess" onClick={closeMenu} className={navItemClass}>
                        <FaUserTie className="text-lg" />
                        <span>Associate Head Access</span>
                    </NavLink>
                </li>
            )}

            {isMentor && (
                <>
                    <li>
                        <NavLink to="/advisorAccess" onClick={closeMenu} className={navItemClass}>
                            <FaUsers className="text-lg" />
                            <span>Advisor Access</span>
                        </NavLink>
                    </li>
                    <li>
                        <NavLink to="/courseCounselling" onClick={closeMenu} className={navItemClass}>
                            <FaHeadset className="text-lg" />
                            <span>Course Counselling</span>
                        </NavLink>
                    </li>
                </>
            )}

            {/* Teacher Requests & Meetings Dropdown */}
            <li>
                <button
                    onClick={() => setIsTeacherRequestsOpen(!isTeacherRequestsOpen)}
                    className="flex items-center justify-between gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-100 font-medium hover:text-teal-300 hover:bg-teal-900/10"
                >
                    <div className="flex items-center gap-3">
                        <FiUserCheck className="text-lg" />
                        <span>Appointments</span>
                    </div>
                    <span>
                        {isTeacherRequestsOpen ? <FaChevronUp /> : <FaChevronDown />}
                    </span>
                </button>

                {/* Teacher Requests & Meetings Dropdown items */}
                {isTeacherRequestsOpen && (
                    <ul className="ml-6 mt-2 space-y-2">
                        <li>
                            <NavLink
                                to="/course-teacher/request-to-mentor"
                                onClick={closeMenu}
                                className={navItemClass}
                            >
                                <FiUserCheck className="text-lg" />
                                <span>Teacher Requests</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/meetings-with-course-teachers"
                                onClick={closeMenu}
                                className={navItemClass}
                            >
                                <FaRegCalendarAlt className="text-lg" />
                                <span>Teacher Meetings</span>
                            </NavLink>
                        </li>
                    </ul>
                )}
            </li>

            {/* Announcement Dropdown */}
            <li>
                <button
                    onClick={() => setIsAnnouncementOpen(!isAnnouncementOpen)}
                    className="flex items-center justify-between gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-100 font-medium hover:text-teal-300 hover:bg-teal-900/10"
                >
                    <div className="flex items-center gap-3">
                        <MdAnnouncement className="text-lg" />
                        <span>Announcement</span>
                    </div>
                    <span>
                        {isAnnouncementOpen ? <FaChevronUp /> : <FaChevronDown />}
                    </span>
                </button>

                {/* Announcement Dropdown items */}
                {isAnnouncementOpen && (
                    <ul className="ml-6 mt-2 space-y-2">
                        <li>
                            <NavLink
                                to="/announcement"
                                onClick={closeMenu}
                                className={navItemClass}
                            >
                                <MdAnnouncement className="text-lg" />
                                <span>Write & Post</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/announcements-list"
                                onClick={closeMenu}
                                className={navItemClass}
                            >
                                <MdEditDocument className="text-lg" />
                                <span>Manage</span>
                            </NavLink>
                        </li>
                    </ul>
                )}
            </li>
        </>
    );

    const renderCommonItems = () => (
        <>
            <li>
                <NavLink to="/courses-group" onClick={closeMenu} className={navItemClass}>
                    <SiCoursera className="text-lg" />
                    <span>Courses Group</span>
                </NavLink>
            </li>

            <li>
                <NavLink to="/thought-share" onClick={closeMenu} className={navItemClass}>
                    <LuBrain className="text-lg" />
                    <span>Thought Share</span>
                </NavLink>
            </li>

            <li>
                <NavLink to="/open-discussion" onClick={closeMenu} className={navItemClass}>
                    <FaComments className="text-lg" />
                    <span>Open Discussion</span>
                </NavLink>
            </li>
        </>
    );

    return (
        <ul className="space-y-2">
            {/* Login Section */}
            {!user && (
                <li>
                    <NavLink to="/login" onClick={closeMenu} className={navItemClass}>
                        <FaSignInAlt className="text-lg" />
                        <span>Login</span>
                    </NavLink>
                </li>
            )}

            {/* Authenticated User Section */}
            {user && (
                <>
                    {/* Dashboard */}
                    <li>
                        <NavLink to="/dashboard" onClick={closeMenu} className={navItemClass}>
                            <FaTachometerAlt className="text-lg" />
                            <span>Dashboard</span>
                        </NavLink>
                    </li>

                    {/* Profile Section */}
                    {(isTeacher || isStudent) && renderProfileSection()}

                    {/* Profile Update Section */}
                    {(isStudent || isTeacher) && renderProfileUpdateSection()}

                    {/* Role-specific Sections */}
                    {user.role === "student" && renderStudentSpecificItems()}
                    {user.role === "teacher" && renderTeacherSpecificItems()}

                    {/* Common Features */}
                    {renderCommonItems()}

                    {/* Logout */}
                    <span className="block md:hidden">
                        <li className="border-t md:border-0 border-teal-500/50 pt-2 mt-2">
                            <button onClick={handleLogout} className={logoutButtonClass}>
                                <FaSignOutAlt className="text-lg" />
                                <span>Logout</span>
                            </button>
                        </li>
                    </span>
                </>
            )}
        </ul>
    );
};

export default UsersLayout;









// // Reserve Code
// import { NavLink } from "react-router-dom";
// import { FaSignInAlt, FaUserEdit, FaUserGraduate, FaChalkboardTeacher, FaTachometerAlt, FaHeadset, FaFileAlt, FaUsers, FaComments, FaUserShield, FaUserTie, FaSignOutAlt, FaUserFriends, FaChevronUp, FaChevronDown, FaRegCalendarAlt } from "react-icons/fa";
// import { FiUserCheck } from "react-icons/fi";
// import { MdAnnouncement, MdEditDocument } from "react-icons/md";
// import { LuBrain } from "react-icons/lu";
// import { SiCoursera } from "react-icons/si";
// import { RiFileList3Fill } from "react-icons/ri";
// import useHiddenFeatures from "../Hooks/useHiddenFeatures";
// import { useState } from "react";

// const UsersLayout = ({ user, handleLogout, closeMenu }) => {
//     const { isTeacher, isStudent, isMentor, isHead, isAssociateHead, isProfileIncomplete } = useHiddenFeatures();
//     const [isMeetingOpen, setIsMeetingOpen] = useState(false);

//     const navItemClass = ({ isActive }) =>
//         `flex items-center gap-3 px-4 py-2 text-lg rounded-lg transition-all duration-100 ${isActive
//             ? "text-teal-300 font-semibold bg-teal-900/20 border-l-2 border-teal-400"
//             : "font-medium hover:text-teal-300 hover:bg-teal-900/10"
//         }`;

//     const logoutButtonClass = "md:hidden flex items-center gap-3 px-4 py-3 text-lg font-medium text-gray-300 hover:text-red-400 hover:bg-red-900/10 rounded-lg transition-all duration-100 w-full text-left";

//     const renderProfileSection = () => (
//         <li>
//             <NavLink to="/" onClick={closeMenu} className={navItemClass}>
//                 {isStudent ? (
//                     <>
//                         <FaUserGraduate className="text-lg" />
//                         <span>Student Profile</span>
//                     </>
//                 ) : isTeacher ? (
//                     <>
//                         <FaChalkboardTeacher className="text-lg" />
//                         <span>Teacher Profile</span>
//                     </>
//                 ) : null}
//             </NavLink>
//         </li>
//     );

//     const renderProfileUpdateSection = () => {
//         // For teachers, always show "Edit Profile" regardless of profile completion status
//         if (isTeacher) {
//             return (
//                 <li>
//                     <NavLink to="/userProfileEdit" onClick={closeMenu} className={navItemClass}>
//                         <FaUserEdit className="text-lg" />
//                         <span>Edit Profile</span>
//                     </NavLink>
//                 </li>
//             );
//         }

//         // For students, show both route
//         return (
//             <li>
//                 <NavLink
//                     to={isProfileIncomplete ? "/userInfoForm" : "/userProfileEdit"}
//                     onClick={closeMenu}
//                     className={navItemClass}
//                 >
//                     <FaUserEdit className="text-lg" />
//                     <span>{isProfileIncomplete ? "Profile Update" : "Edit Profile"}</span>
//                 </NavLink>
//             </li>
//         );
//     };

//     const renderStudentSpecificItems = () => (
//         <>
//             <li>
//                 <NavLink to="/counsellingReports" onClick={closeMenu} className={navItemClass}>
//                     <FaFileAlt className="text-lg" />
//                     <span>Counselling Reports</span>
//                 </NavLink>
//             </li>
//             <li>
//                 <button
//                     onClick={() => setIsMeetingOpen(!isMeetingOpen)}
//                     className="flex items-center gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-100"
//                 >
//                     <RiFileList3Fill className="text-lg" />
//                     <div className="flex-1 flex justify-center items-center gap-1">
//                         <span>Meetings</span>
//                         <span className="ml-auto">
//                             {isMeetingOpen ? <FaChevronUp /> : <FaChevronDown />}
//                         </span>
//                     </div>
//                 </button>

//                 {/* Dropdown items */}
//                 {isMeetingOpen && (
//                     <ul className="ml-6 mt-2 space-y-2">
//                         <li>
//                             <NavLink
//                                 to="/with-mentor"
//                                 onClick={closeMenu}
//                                 className={navItemClass}
//                             >
//                                 <FaUserTie className="text-lg" />
//                                 <span>With Mentor</span>
//                             </NavLink>
//                         </li>
//                         <li>
//                             <NavLink
//                                 to="/next"
//                                 onClick={closeMenu}
//                                 className={navItemClass}
//                             >
//                                 <FaRegCalendarAlt className="text-lg" />
//                                 <span>Next Meetings</span>
//                             </NavLink>
//                         </li>
//                     </ul>
//                 )}
//             </li>
//             <li>
//                 <NavLink
//                     to={"/mentorGroup"}
//                     onClick={closeMenu}
//                     className={navItemClass}
//                 >
//                     <FaUserFriends className="text-lg" />
//                     <span>Mentor Group</span>
//                 </NavLink>
//             </li>
//         </>
//     );

//     const renderTeacherSpecificItems = () => (
//         <>
//             {isHead && (
//                 <>
//                     <li>
//                         <NavLink to="/allStudents" onClick={closeMenu} className={navItemClass}>
//                             <FaUsers className="text-lg" />
//                             <span>All Students</span>
//                         </NavLink>
//                     </li>
//                     <li>
//                         <NavLink to="/headAccess" onClick={closeMenu} className={navItemClass}>
//                             <FaUserShield className="text-lg" />
//                             <span>Head Access</span>
//                         </NavLink>
//                     </li>
//                 </>
//             )}

//             {isAssociateHead && (
//                 <li>
//                     <NavLink to="/associateHeadAccess" onClick={closeMenu} className={navItemClass}>
//                         <FaUserTie className="text-lg" />
//                         <span>Associate Head Access</span>
//                     </NavLink>
//                 </li>
//             )}

//             {isMentor && (
//                 <>
//                     <li>
//                         <NavLink to="/advisorAccess" onClick={closeMenu} className={navItemClass}>
//                             <FaUsers className="text-lg" />
//                             <span>Advisor Access</span>
//                         </NavLink>
//                     </li>
//                     <li>
//                         <NavLink to="/courseCounselling" onClick={closeMenu} className={navItemClass}>
//                             <FaHeadset className="text-lg" />
//                             <span>Course Counselling</span>
//                         </NavLink>
//                     </li>
//                 </>
//             )}

//             <li>
//                 <NavLink to="/request-to-course-teacher" onClick={closeMenu} className={navItemClass}>
//                     <FiUserCheck className="text-lg" />
//                     <span>Teacher Requests</span>
//                 </NavLink>
//             </li>

//             <li>
//                 <NavLink
//                     to="/meetings-with-course-teachers"
//                     onClick={closeMenu}
//                     className={navItemClass}
//                 >
//                     <FaRegCalendarAlt className="text-lg" />
//                     <span>Teachers Meeting</span>
//                 </NavLink>
//             </li>

//             <li>
//                 <NavLink to="/announcement" onClick={closeMenu} className={navItemClass}>
//                     <MdAnnouncement className="text-lg" />
//                     <span>Announcement</span>
//                 </NavLink>
//             </li>

//             <li>
//                 <NavLink to="/announcements-list" onClick={closeMenu} className={navItemClass}>
//                     <MdEditDocument className="text-lg" />
//                     <span>Announcement List</span>
//                 </NavLink>
//             </li>
//         </>
//     );

//     const renderCommonItems = () => (
//         <>
//             <li>
//                 <NavLink to="/courses-group" onClick={closeMenu} className={navItemClass}>
//                     <SiCoursera className="text-lg" />
//                     <span>Courses Group</span>
//                 </NavLink>
//             </li>

//             <li>
//                 <NavLink to="/thought-share" onClick={closeMenu} className={navItemClass}>
//                     <LuBrain className="text-lg" />
//                     <span>Thought Share</span>
//                 </NavLink>
//             </li>

//             <li>
//                 <NavLink to="/open-discussion" onClick={closeMenu} className={navItemClass}>
//                     <FaComments className="text-lg" />
//                     <span>Open Discussion</span>
//                 </NavLink>
//             </li>
//         </>
//     );

//     return (
//         <ul className="space-y-2">
//             {/* Login Section */}
//             {!user && (
//                 <li>
//                     <NavLink to="/login" onClick={closeMenu} className={navItemClass}>
//                         <FaSignInAlt className="text-lg" />
//                         <span>Login</span>
//                     </NavLink>
//                 </li>
//             )}

//             {/* Authenticated User Section */}
//             {user && (
//                 <>
//                     {/* Dashboard */}
//                     <li>
//                         <NavLink to="/dashboard" onClick={closeMenu} className={navItemClass}>
//                             <FaTachometerAlt className="text-lg" />
//                             <span>Dashboard</span>
//                         </NavLink>
//                     </li>

//                     {/* Profile Section */}
//                     {(isTeacher || isStudent) && renderProfileSection()}

//                     {/* Profile Update Section */}
//                     {(isStudent || isTeacher) && renderProfileUpdateSection()}

//                     {/* Role-specific Sections */}
//                     {user.role === "student" && renderStudentSpecificItems()}
//                     {user.role === "teacher" && renderTeacherSpecificItems()}

//                     {/* Common Features */}
//                     {renderCommonItems()}

//                     {/* Logout */}
//                     <span className="block md:hidden">
//                         <li className="border-t md:border-0 border-teal-500/50 pt-2 mt-2">
//                             <button onClick={handleLogout} className={logoutButtonClass}>
//                                 <FaSignOutAlt className="text-lg" />
//                                 <span>Logout</span>
//                             </button>
//                         </li>
//                     </span>
//                 </>
//             )}
//         </ul>
//     );
// };

// export default UsersLayout;





// import { NavLink } from "react-router-dom";
// // import useDataFetch from "../Hooks/useDataFetch";
// import { FaSignInAlt, FaUserEdit, FaUserGraduate, FaChalkboardTeacher, FaTachometerAlt, FaHeadset, FaFileAlt, FaUsers, FaComments, FaUserShield, FaUserTie, FaSignOutAlt, FaUserFriends } from "react-icons/fa";
// import { MdAnnouncement, MdEditDocument } from "react-icons/md";
// import { LuBrain } from "react-icons/lu";
// import { SiCoursera } from "react-icons/si";
// import useHiddenFeatures from "../Hooks/useHiddenFeatures";

// const UsersLayout = ({ user, handleLogout, closeMenu }) => {
//     // const { totalUnreadMessagesCount, unreadMessageCount } = useDataFetch();
//     const { isTeacher, isStudent, isMentor, isHead, isAssociateHead, isProfileIncomplete } = useHiddenFeatures();

//     return (
//         <>
//             {/* Login */}
//             {!user && (
//                 <li>
//                     <NavLink
//                         to="/login"
//                         onClick={closeMenu}
//                         className={({ isActive }) =>
//                             `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive || location.pathname === "/" ? "text-teal-300 font-bold" : "text-white"}`
//                         }
//                     >
//                         <FaSignInAlt /> Login
//                     </NavLink>
//                 </li>
//             )}

//             {/* After Login */}
//             {user && (
//                 <>
//                     <>
//                         <li>
//                             <NavLink
//                                 to="/dashboard"
//                                 onClick={closeMenu}
//                                 className={({ isActive }) =>
//                                     `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                 }
//                             >
//                                 <FaTachometerAlt /> Dashboard
//                             </NavLink>
//                         </li>
//                     </>

//                     {/* Show teacher layout items if user role is "teacher" */}
//                     {(isTeacher || isStudent) && (
//                         <li>
//                             <NavLink
//                                 to="/"
//                                 onClick={closeMenu}
//                                 className={({ isActive }) =>
//                                     `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                 }
//                             >
//                                 {isStudent ? <><FaUserGraduate /> Student Profile</> : isTeacher ? <><FaChalkboardTeacher /> Teacher Profile</> : ''}
//                             </NavLink>
//                         </li>
//                     )}
//                     {isStudent &&
//                         <li>
//                             {isProfileIncomplete ? (
//                                 <NavLink
//                                     to="/userInfoForm"
//                                     onClick={closeMenu}
//                                     className={({ isActive }) =>
//                                         `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                     }
//                                 >
//                                     <FaUserEdit /> Profile Update
//                                 </NavLink>
//                             ) : (
//                                 <NavLink
//                                     to="/userProfileEdit"
//                                     onClick={closeMenu}
//                                     className={({ isActive }) =>
//                                         `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                     }
//                                 >
//                                     <FaUserEdit /> Profile Edit
//                                 </NavLink>
//                             )}
//                         </li>
//                     }

//                     {/* Show student layout items if user role is "student" */}
//                     {user?.role === "student" && (
//                         <>
//                             <li className="relative">
//                                 <NavLink
//                                     to="/counsellingReports"
//                                     onClick={closeMenu}
//                                     className={({ isActive }) =>
//                                         `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                     }
//                                 >
//                                     <FaFileAlt /> Counselling Reports
//                                     {/* {unreadMessageCount > 0 && (
//                                     <span className="absolute -top-0 left-[12.5rem] bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
//                                         {unreadMessageCount}
//                                     </span>
//                                 )} */}
//                                 </NavLink>
//                             </li>
//                             <li>
//                                 <NavLink
//                                     to={isTeacher ? "/advisorAccess/my-mentoring-group" : "/mentorGroup"}
//                                     onClick={closeMenu}
//                                     className={({ isActive }) =>
//                                         `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
//                                         }`
//                                     }
//                                 >
//                                     <FaUserFriends /> Mentor Group
//                                 </NavLink>
//                             </li>
//                         </>
//                     )}

//                     {/* Show teacher layout items if user role is "teacher" */}
//                     {user?.role === "teacher" && (
//                         <>
//                             {isTeacher && isHead &&
//                                 <li>
//                                     <NavLink
//                                         to="/allStudents"
//                                         onClick={closeMenu}
//                                         className={({ isActive }) =>
//                                             `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                         }
//                                     >
//                                         <FaUsers /> All Students
//                                     </NavLink>
//                                 </li>
//                             }
//                             {isTeacher && isHead &&
//                                 <li>
//                                     <NavLink
//                                         to="/headAccess"
//                                         onClick={closeMenu}
//                                         className={({ isActive }) =>
//                                             `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                         }
//                                     >
//                                         <FaUserShield /> Head Access
//                                     </NavLink>
//                                 </li>
//                             }
//                             {isTeacher && isAssociateHead &&
//                                 <li>
//                                     <NavLink
//                                         to="/associateHeadAccess"
//                                         onClick={closeMenu}
//                                         className={({ isActive }) =>
//                                             `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                         }
//                                     >
//                                         <FaUserTie /> Associate Head Access
//                                     </NavLink>
//                                 </li>
//                             }
//                             {isMentor &&
//                                 <li>
//                                     <NavLink
//                                         to="/advisorAccess"
//                                         onClick={closeMenu}
//                                         className={({ isActive }) =>
//                                             `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                         }
//                                     >
//                                         <FaUsers /> Advisor Access
//                                     </NavLink>
//                                 </li>
//                             }
//                             <li className="relative">
//                                 <NavLink
//                                     to="/courseCounselling"
//                                     onClick={closeMenu}
//                                     className={({ isActive }) =>
//                                         `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                     }
//                                 >
//                                     <FaHeadset /> Course Counselling
//                                     {/* {unreadMessageCount > 0 && (
//                                         <span className="absolute -top-0 left-[12rem] bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center animate-pulse">
//                                             {unreadMessageCount > 9 ? "9+" : unreadMessageCount}
//                                         </span>
//                                     )} */}
//                                 </NavLink>
//                             </li>
//                             <li>
//                                 <NavLink
//                                     to="/announcement"
//                                     onClick={closeMenu}
//                                     className={({ isActive }) =>
//                                         `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                     }
//                                 >
//                                     <MdAnnouncement /> Announcement
//                                 </NavLink>
//                             </li>
//                             <li>
//                                 <NavLink
//                                     to="/announcements-list"
//                                     onClick={closeMenu}
//                                     className={({ isActive }) =>
//                                         `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                                     }
//                                 >
//                                     <MdEditDocument /> Announcement List
//                                 </NavLink>
//                             </li>
//                         </>
//                     )}

//                     {/* Common links for all roles */}
//                     <li className="relative">
//                         <NavLink
//                             to="/courses-group"
//                             onClick={closeMenu}
//                             className={({ isActive }) =>
//                                 `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                             }
//                         >
//                             <SiCoursera /> Courses Group
//                             {/* {totalUnreadMessagesCount > 0 && (
//                                 <span className="absolute -top-0 left-[10.5rem] bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center animate-pulse">
//                                     {totalUnreadMessagesCount > 9 ? "9+" : totalUnreadMessagesCount}
//                                 </span>
//                             )} */}
//                         </NavLink>
//                     </li>
//                     <li>
//                         <NavLink
//                             to="/thought-share"
//                             onClick={closeMenu}
//                             className={({ isActive }) =>
//                                 `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                             }
//                         >
//                             <LuBrain /> Thought Share
//                         </NavLink>
//                     </li>
//                     <li className="relative">
//                         <NavLink
//                             to="/open-discussion"
//                             onClick={closeMenu}
//                             className={({ isActive }) =>
//                                 `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                             }
//                         >
//                             <FaComments /> Open Discussion
//                             {/* {totalUnreadMessagesCount > 0 && (
//                                 <span className="absolute -top-0 left-[10.5rem] bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center animate-pulse">
//                                     {totalUnreadMessagesCount > 9 ? "9+" : totalUnreadMessagesCount}
//                                 </span>
//                             )} */}
//                         </NavLink>
//                     </li>

//                     {/* Logout */}
//                     <li>
//                         <button
//                             onClick={handleLogout}
//                             className="md:hidden flex items-center gap-2 text-lg hover:text-red-500 font-medium w-full text-left"
//                         >
//                             <FaSignOutAlt /> Logout
//                         </button>
//                     </li>
//                 </>
//             )}
//         </>
//     );
// };

// export default UsersLayout;