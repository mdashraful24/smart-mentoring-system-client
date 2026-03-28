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
    const announcementRoutes = ["/announcements-form", "/announcements-list"];

    // Automatically open/close dropdowns based on current route
    useEffect(() => {
        setIsMeetingOpen(meetingRoutes.some(route => location.pathname.includes(route)));
        setIsTeacherRequestsOpen(teacherRequestRoutes.some(route => location.pathname.includes(route)));
        setIsAnnouncementOpen(announcementRoutes.some(route => location.pathname.includes(route)));
    }, [location.pathname]);

    const navItemClass = ({ isActive }) =>
        `flex items-center gap-3 px-4 py-2 text-lg rounded-lg transition-all duration-100 ${isActive
            ? "text-teal-300 font-medium bg-teal-600/20 border-x-2 border-teal-200"
            : "font-medium hover:text-teal-300 hover:bg-teal-400/10"
        }`;

    const logoutButtonClass = "md:hidden flex items-center gap-3 px-4 py-2 text-lg font-medium text-gray-300 hover:text-red-500 hover:bg-red-900/20 hover:border-x-2 border-red-500 rounded-lg w-full text-left";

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
                    className="flex items-center justify-between gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-100 font-medium hover:text-teal-300 hover:bg-teal-400/10"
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
                </>
            )}

            <li>
                <NavLink to="/courseCounselling" onClick={closeMenu} className={navItemClass}>
                    <FaHeadset className="text-lg" />
                    <span>Course Counselling</span>
                </NavLink>
            </li>

            {/* Teacher Requests & Meetings Dropdown */}
            <li>
                <button
                    onClick={() => setIsTeacherRequestsOpen(!isTeacherRequestsOpen)}
                    className="flex items-center justify-between gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-100 font-medium hover:text-teal-300 hover:bg-teal-400/10"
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
                    className="flex items-center justify-between gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-100 font-medium hover:text-teal-300 hover:bg-teal-400/10"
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
                                to="/announcements-form"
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
            {(isStudent || isMentor) && (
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
            )}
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
