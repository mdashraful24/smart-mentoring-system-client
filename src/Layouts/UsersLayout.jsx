import { NavLink } from "react-router-dom";
import { FaSignInAlt, FaUserEdit, FaUserGraduate, FaChalkboardTeacher, FaTachometerAlt, FaHeadset, FaFileAlt, FaUsers, FaComments, FaUserShield, FaUserTie, FaSignOutAlt, FaUserFriends } from "react-icons/fa";
import { MdAnnouncement, MdEditDocument } from "react-icons/md";
import { LuBrain } from "react-icons/lu";
import { SiCoursera } from "react-icons/si";
import useHiddenFeatures from "../Hooks/useHiddenFeatures";

const UsersLayout = ({ user, handleLogout, closeMenu }) => {
    const { isTeacher, isStudent, isMentor, isHead, isAssociateHead, isProfileIncomplete } = useHiddenFeatures();

    const navItemClass = ({ isActive }) =>
        `flex items-center gap-3 px-4 py-3 text-lg rounded-lg transition-all duration-100 ${isActive
            ? "text-teal-300 font-semibold bg-teal-900/20 border-l-2 border-teal-400"
            : "font-medium hover:text-teal-300 hover:bg-teal-900/10"
        }`;

    const logoutButtonClass = "md:hidden flex items-center gap-3 px-4 py-3 text-lg font-medium text-gray-300 hover:text-red-400 hover:bg-red-900/10 rounded-lg transition-all duration-100 w-full text-left";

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

    const renderProfileUpdateSection = () => (
        <li>
            <NavLink
                to={isProfileIncomplete ? "/userInfoForm" : "/userProfileEdit"}
                onClick={closeMenu}
                className={navItemClass}
            >
                <FaUserEdit className="text-lg" />
                <span>{isProfileIncomplete ? "Profile Update" : "Profile Edit"}</span>
            </NavLink>
        </li>
    );

    const renderStudentSpecificItems = () => (
        <>
            <li>
                <NavLink to="/counsellingReports" onClick={closeMenu} className={navItemClass}>
                    <FaFileAlt className="text-lg" />
                    <span>Counselling Reports</span>
                </NavLink>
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
                <li>
                    <NavLink to="/advisorAccess" onClick={closeMenu} className={navItemClass}>
                        <FaUsers className="text-lg" />
                        <span>Advisor Access</span>
                    </NavLink>
                </li>
            )}

            <li>
                <NavLink to="/courseCounselling" onClick={closeMenu} className={navItemClass}>
                    <FaHeadset className="text-lg" />
                    <span>Course Counselling</span>
                </NavLink>
            </li>

            <li>
                <NavLink to="/announcement" onClick={closeMenu} className={navItemClass}>
                    <MdAnnouncement className="text-lg" />
                    <span>Announcement</span>
                </NavLink>
            </li>

            <li>
                <NavLink to="/announcements-list" onClick={closeMenu} className={navItemClass}>
                    <MdEditDocument className="text-lg" />
                    <span>Announcement List</span>
                </NavLink>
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
                    {isStudent && renderProfileUpdateSection()}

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
