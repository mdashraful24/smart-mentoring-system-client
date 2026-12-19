import { NavLink, useLocation } from "react-router-dom";
import { FaSignInAlt, FaUserEdit, FaUserGraduate, FaChalkboardTeacher, FaTachometerAlt, FaHeadset, FaFileAlt, FaUsers, FaComments, FaUserShield, FaUserTie, FaSignOutAlt, FaUserFriends, FaChevronDown, FaRegCalendarAlt, FaUserCircle } from "react-icons/fa";
import { FiUserCheck } from "react-icons/fi";
import { MdAnnouncement, MdEditDocument, MdGroupAdd, MdMeetingRoom } from "react-icons/md";
import { LuBrain } from "react-icons/lu";
import { HiMiniUserGroup } from "react-icons/hi2";
import { TbUsersGroup } from "react-icons/tb";
import { SiCoursera } from "react-icons/si";
import { RiFileInfoFill, RiFileList3Fill } from "react-icons/ri";
import useHiddenFeatures from "../Hooks/useHiddenFeatures";
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";

const Dropdown = ({ isOpen, children }) => (
    <AnimatePresence initial={false}>
        {isOpen && (
            <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ height: { duration: 0.35, ease: [0.4, 0, 0.2, 1] }, opacity: { duration: 0.3, ease: "easeOut" } }}
                className="overflow-hidden"
            >
                {children}
            </motion.div>
        )}
    </AnimatePresence>
);

const UsersLayout = ({ user, handleLogout, closeMenu }) => {
    const { isTeacher, isStudent, isMentor, isHead, isAssociateHead, isProfileIncomplete } = useHiddenFeatures();
    const [isMeetingOpen, setIsMeetingOpen] = useState(false);
    const [isTeacherRequestsOpen, setIsTeacherRequestsOpen] = useState(false);
    const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
    const [isGroupsOpen, setIsGroupsOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const location = useLocation();

    // Define dropdown route groups
    const meetingRoutes = ["/with-mentor", "/next"];
    const teacherRequestRoutes = ["/course-teacher/request-to-mentor", "/course-teacher/request-to-mentor/all-requests-list", "/meetings-with-course-teachers"];
    const announcementRoutes = ["/announcements-form", "/announcements-list"];
    const groupRoutes = ["/mentorGroup", "/courses-group"];
    const profileRoutes = ["/userProfileEdit", "/userInfoForm"];

    // Automatically open/close dropdowns based on current route
    useEffect(() => {
        const path = location.pathname;
        setIsMeetingOpen(meetingRoutes.some(route => path.includes(route)));
        setIsTeacherRequestsOpen(teacherRequestRoutes.some(route => path.includes(route)));
        setIsAnnouncementOpen(announcementRoutes.some(route => path.includes(route)));
        setIsGroupsOpen(groupRoutes.some(route => path.includes(route)));
        setIsProfileOpen(path === "/" || profileRoutes.some(route => path.includes(route)));
    }, [location.pathname]);

    const navItemClass = ({ isActive }) =>
        `flex items-center gap-3 px-4 py-2 text-lg rounded-lg transition-all duration-200 ${isActive
            ? "text-teal-300 font-medium bg-teal-600/20 border-x-2 border-teal-200"
            : "font-medium hover:text-teal-300 hover:bg-teal-400/10"
        }`;

    const logoutButtonClass = "md:hidden flex items-center gap-3 px-4 py-2 text-lg font-medium text-gray-300 hover:text-red-500 hover:bg-red-900/20 hover:border-x-2 border-red-500 rounded-lg w-full text-left";

    const renderProfileMenu = () => {
        const profileLabel = isStudent ? "Student Profile" : "Teacher Profile";
        const ProfileIcon = isStudent ? FaUserGraduate : FaChalkboardTeacher;
        const editTo = isTeacher ? "/userProfileEdit" : (isProfileIncomplete ? "/userInfoForm" : "/userProfileEdit");
        const editLabel = isTeacher ? "Edit Profile" : (isProfileIncomplete ? "Profile Update" : "Edit Profile");

        return (
            <li>
                <button
                    onClick={() => setIsProfileOpen((prev) => !prev)}
                    className="flex items-center justify-between gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-200 font-medium hover:text-teal-300 hover:bg-teal-400/10"
                >
                    <div className="flex items-center gap-3">
                        <FaUserCircle className="text-lg" />
                        <span>Profile</span>
                    </div>
                    <motion.span animate={{ rotate: isProfileOpen ? 180 : 0 }} transition={{ duration: 0.3, ease: "easeInOut" }} className="inline-flex">
                        <FaChevronDown />
                    </motion.span>
                </button>
                <Dropdown isOpen={isProfileOpen}>
                    <ul className="ml-6 mt-2 space-y-2 pb-1">
                        <li>
                            <NavLink to="/" onClick={closeMenu} className={navItemClass}>
                                <ProfileIcon className="text-lg" />
                                <span>{profileLabel}</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to={editTo} onClick={closeMenu} className={navItemClass}>
                                <FaUserEdit className="text-lg" />
                                <span>{editLabel}</span>
                            </NavLink>
                        </li>
                    </ul>
                </Dropdown>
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
                    onClick={() => setIsMeetingOpen((prev) => !prev)}
                    className="flex items-center justify-between gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-200 font-medium hover:text-teal-300 hover:bg-teal-400/10"
                >
                    <div className="flex items-center gap-3">
                        <RiFileList3Fill className="text-lg" />
                        <span>Meetings</span>
                    </div>
                    <motion.span animate={{ rotate: isMeetingOpen ? 180 : 0 }} transition={{ duration: 0.3, ease: "easeInOut" }} className="inline-flex">
                        <FaChevronDown />
                    </motion.span>
                </button>

                <Dropdown isOpen={isMeetingOpen}>
                    <ul className="ml-6 mt-2 space-y-2">
                        <li>
                            <NavLink to="/with-mentor" onClick={closeMenu} className={navItemClass}>
                                <FaUserTie className="text-lg" />
                                <span>With Mentor</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/next" onClick={closeMenu} className={navItemClass}>
                                <FaRegCalendarAlt className="text-lg" />
                                <span>Next Meetings</span>
                            </NavLink>
                        </li>
                    </ul>
                </Dropdown>
            </li>
        </>
    );

    const renderTeacherSpecificItems = () => (
        <>
            {isHead && (
                <li>
                    <NavLink to="/allStudents" onClick={closeMenu} className={navItemClass}>
                        <FaUsers className="text-lg" />
                        <span>All Students</span>
                    </NavLink>
                </li>
            )}

            {(isHead || isAssociateHead) && (
                <li>
                    <NavLink
                        to="/management-access"
                        onClick={closeMenu}
                        className={navItemClass}
                    >
                        {isHead ? (
                            <FaUserShield className="text-lg" />
                        ) : (
                            <FaUserTie className="text-lg" />
                        )}
                        <span>
                            {isHead ? "Head Access" : "Associate Head Access"}
                        </span>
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
                    onClick={() => setIsTeacherRequestsOpen((prev) => !prev)}
                    className="flex items-center justify-between gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-200 font-medium hover:text-teal-300 hover:bg-teal-400/10"
                >
                    <div className="flex items-center gap-3">
                        <MdMeetingRoom className="text-lg" />
                        <span>Appointments</span>
                    </div>
                    <motion.span animate={{ rotate: isTeacherRequestsOpen ? 180 : 0 }} transition={{ duration: 0.3, ease: "easeInOut" }} className="inline-flex">
                        <FaChevronDown />
                    </motion.span>
                </button>

                <Dropdown isOpen={isTeacherRequestsOpen}>
                    <ul className="ml-6 mt-2 space-y-2">
                        <li>
                            <NavLink to="/course-teacher/request-to-mentor" onClick={closeMenu} className={navItemClass}>
                                <FiUserCheck className="text-lg" />
                                <span>Teacher Requests</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/meetings-with-course-teachers" onClick={closeMenu} className={navItemClass}>
                                <FaRegCalendarAlt className="text-lg" />
                                <span>Teacher Meetings</span>
                            </NavLink>
                        </li>
                    </ul>
                </Dropdown>
            </li>

            {/* Announcement Dropdown */}
            <li>
                <button
                    onClick={() => setIsAnnouncementOpen((prev) => !prev)}
                    className="flex items-center justify-between gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-200 font-medium hover:text-teal-300 hover:bg-teal-400/10"
                >
                    <div className="flex items-center gap-3">
                        <RiFileInfoFill className="text-lg" />
                        <span>Announcement</span>
                    </div>
                    <motion.span animate={{ rotate: isAnnouncementOpen ? 180 : 0 }} transition={{ duration: 0.3, ease: "easeInOut" }} className="inline-flex">
                        <FaChevronDown />
                    </motion.span>
                </button>

                <Dropdown isOpen={isAnnouncementOpen}>
                    <ul className="ml-6 mt-2 space-y-2">
                        <li>
                            <NavLink to="/announcements-form" onClick={closeMenu} className={navItemClass}>
                                <MdAnnouncement className="text-lg" />
                                <span>Write & Post</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/announcements-list" onClick={closeMenu} className={navItemClass}>
                                <MdEditDocument className="text-lg" />
                                <span>Manage</span>
                            </NavLink>
                        </li>
                    </ul>
                </Dropdown>
            </li>
        </>
    );

    const renderCommonItems = () => (
        <>
            <li>
                <button
                    onClick={() => setIsGroupsOpen((prev) => !prev)}
                    className="flex items-center justify-between gap-3 px-4 py-2 text-lg rounded-lg w-full text-left transition-all duration-200 font-medium hover:text-teal-300 hover:bg-teal-400/10"
                >
                    <div className="flex items-center gap-3">
                        <MdGroupAdd className="text-lg" />
                        <span>Groups</span>
                    </div>
                    <motion.span animate={{ rotate: isGroupsOpen ? 180 : 0 }} transition={{ duration: 0.3, ease: "easeInOut" }} className="inline-flex">
                        <FaChevronDown />
                    </motion.span>
                </button>
                <Dropdown isOpen={isGroupsOpen}>
                    <ul className="ml-6 mt-2 space-y-2 pb-1">
                        {(isStudent || isMentor) && (
                            <li>
                                <NavLink to="/mentorGroup" onClick={closeMenu} className={navItemClass}>
                                    <HiMiniUserGroup className="text-lg" />
                                    <span>Mentor Group</span>
                                </NavLink>
                            </li>
                        )}
                        <li>
                            <NavLink to="/courses-group" onClick={closeMenu} className={navItemClass}>
                                <TbUsersGroup className="text-lg" />
                                <span>Courses Group</span>
                            </NavLink>
                        </li>
                    </ul>
                </Dropdown>
            </li>

            <li>
                <NavLink to="/knowledge-hub" onClick={closeMenu} className={navItemClass}>
                    <LuBrain className="text-lg" />
                    <span>Knowledge Hub</span>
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
                    {(isTeacher || isStudent) && renderProfileMenu()}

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
