import { NavLink } from "react-router-dom";
// import useDataFetch from "../Hooks/useDataFetch";
import { FaSignInAlt, FaUserEdit, FaUserGraduate, FaChalkboardTeacher, FaTachometerAlt, FaHeadset, FaFileAlt, FaUsers, FaComments, FaUserShield, FaUserTie, FaSignOutAlt, FaUserFriends, FaSchool } from "react-icons/fa";
import { MdAnnouncement, MdEditDocument } from "react-icons/md";
import { LuBrain } from "react-icons/lu";
import { SiCoursera } from "react-icons/si";
import useHiddenFeatures from "../Hooks/useHiddenFeatures";

const UsersLayout = ({ user, handleLogout, closeMenu }) => {
    // const { totalUnreadMessagesCount, unreadMessageCount } = useDataFetch();
    const { isTeacher, isStudent, isMentor, isHead, isAssociateHead, isProfileIncomplete } = useHiddenFeatures();

    return (
        <>
            {/* Login */}
            {!user && (
                <li>
                    <NavLink
                        to="/login"
                        onClick={closeMenu}
                        className={({ isActive }) =>
                            `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive || location.pathname === "/" ? "text-teal-300 font-bold" : "text-white"}`
                        }
                    >
                        <FaSignInAlt /> Login
                    </NavLink>
                </li>
            )}

            {/* After Login */}
            {user && (
                <>
                    <>
                        <li>
                            <NavLink
                                to="/dashboard"
                                onClick={closeMenu}
                                className={({ isActive }) =>
                                    `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                }
                            >
                                <FaTachometerAlt /> Dashboard
                            </NavLink>
                        </li>
                    </>

                    {/* Show teacher layout items if user role is "teacher" */}
                    {(isTeacher || isStudent) && (
                        <li>
                            <NavLink
                                to="/"
                                onClick={closeMenu}
                                className={({ isActive }) =>
                                    `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                }
                            >
                                {isStudent ? <><FaUserGraduate /> Student Profile</> : isTeacher ? <><FaChalkboardTeacher /> Teacher Profile</> : ''}
                            </NavLink>
                        </li>
                    )}
                    {isStudent &&
                        <li>
                            {isProfileIncomplete ? (
                                <NavLink
                                    to="/userInfoForm"
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                    }
                                >
                                    <FaUserEdit /> Profile Update
                                </NavLink>
                            ) : (
                                <NavLink
                                    to="/userProfileEdit"
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                    }
                                >
                                    <FaUserEdit /> Profile Edit
                                </NavLink>
                            )}
                        </li>
                    }

                    {/* Show student layout items if user role is "student" */}
                    {user?.role === "student" && (
                        <>
                            <li className="relative">
                                <NavLink
                                    to="/counsellingReports"
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                    }
                                >
                                    <FaFileAlt /> Counselling Reports
                                    {/* {unreadMessageCount > 0 && (
                                    <span className="absolute -top-0 left-[12.5rem] bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                                        {unreadMessageCount}
                                    </span>
                                )} */}
                                </NavLink>
                            </li>
                            <li>
                                <NavLink
                                    to={isTeacher ? "/advisorAccess/my-mentoring-group" : "/mentorGroup"}
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                        }`
                                    }
                                >
                                    <FaUserFriends /> Mentor Group
                                </NavLink>
                            </li>
                        </>
                    )}

                    {/* Show teacher layout items if user role is "teacher" */}
                    {user?.role === "teacher" && (
                        <>
                            {isTeacher && isHead &&
                                <li>
                                    <NavLink
                                        to="/headAccess"
                                        onClick={closeMenu}
                                        className={({ isActive }) =>
                                            `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                        }
                                    >
                                        <FaUserShield /> Head Access
                                    </NavLink>
                                </li>
                            }
                            {isTeacher && isAssociateHead &&
                                <li>
                                    <NavLink
                                        to="/associateHeadAccess"
                                        onClick={closeMenu}
                                        className={({ isActive }) =>
                                            `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                        }
                                    >
                                        <FaUserTie /> Associate Head Access
                                    </NavLink>
                                </li>
                            }
                            {isTeacher && isHead &&
                                <li>
                                    <NavLink
                                        to="/allStudents"
                                        onClick={closeMenu}
                                        className={({ isActive }) =>
                                            `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                        }
                                    >
                                        <FaSchool /> All Students
                                    </NavLink>
                                </li>
                            }
                            {isMentor &&
                                <li>
                                    <NavLink
                                        to="/advisorAccess"
                                        onClick={closeMenu}
                                        className={({ isActive }) =>
                                            `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                        }
                                    >
                                        <FaUsers /> Advisor Access
                                    </NavLink>
                                </li>
                            }
                            <li className="relative">
                                <NavLink
                                    to="/courseCounselling"
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                    }
                                >
                                    <FaHeadset /> Course Counselling
                                    {/* {unreadMessageCount > 0 && (
                                        <span className="absolute -top-0 left-[12rem] bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center animate-pulse">
                                            {unreadMessageCount > 9 ? "9+" : unreadMessageCount}
                                        </span>
                                    )} */}
                                </NavLink>
                            </li>
                            <li>
                                <NavLink
                                    to="/announcement"
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                    }
                                >
                                    <MdAnnouncement /> Announcement
                                </NavLink>
                            </li>
                            <li>
                                <NavLink
                                    to="/announcements-list"
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                    }
                                >
                                    <MdEditDocument /> Announcement List
                                </NavLink>
                            </li>
                        </>
                    )}

                    {/* Common links for all roles */}
                    <li className="relative">
                        <NavLink
                            to="/courses-group"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                            }
                        >
                            <SiCoursera /> Courses Group
                            {/* {totalUnreadMessagesCount > 0 && (
                                <span className="absolute -top-0 left-[10.5rem] bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center animate-pulse">
                                    {totalUnreadMessagesCount > 9 ? "9+" : totalUnreadMessagesCount}
                                </span>
                            )} */}
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            to="/thought-share"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                            }
                        >
                            <LuBrain /> Thought Share
                        </NavLink>
                    </li>
                    <li className="relative">
                        <NavLink
                            to="/open-discussion"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `flex items-center gap-2 text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                            }
                        >
                            <FaComments /> Open Discussion
                            {/* {totalUnreadMessagesCount > 0 && (
                                <span className="absolute -top-0 left-[10.5rem] bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center animate-pulse">
                                    {totalUnreadMessagesCount > 9 ? "9+" : totalUnreadMessagesCount}
                                </span>
                            )} */}
                        </NavLink>
                    </li>

                    {/* Logout */}
                    <li>
                        <button
                            onClick={handleLogout}
                            className="md:hidden flex items-center gap-2 text-lg hover:text-red-500 font-medium w-full text-left"
                        >
                            <FaSignOutAlt /> Logout
                        </button>
                    </li>
                </>
            )}
        </>
    );
};

export default UsersLayout;
