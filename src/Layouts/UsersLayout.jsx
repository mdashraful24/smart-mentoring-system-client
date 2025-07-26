import { NavLink } from "react-router-dom";
import useDataFetch from "../Hooks/useDataFetch";

const UsersLayout = ({ user, handleLogout, closeMenu }) => {
    const { totalUnreadMessagesCount, unreadMessageCount } = useDataFetch();

    const isTeacher = user?.role === 'teacher';
    const isStudent = user?.role === 'student';

    // Check if any of the required profile fields are missing
    const isProfileIncomplete = !user?.date_of_birth && !user?.fathers_number && !user?.mothers_number && !user?.local_guardian_number && !user?.department && !user?.semester;

    return (
        <>
            {/* Login */}
            {!user && (
                <li>
                    <NavLink
                        to="/login"
                        onClick={closeMenu}
                        className={({ isActive }) =>
                            `block text-lg hover:text-teal-300 ${isActive || location.pathname === "/" ? "text-teal-300 font-bold" : "text-white"}`
                        }
                    >
                        Login
                    </NavLink>
                </li>
            )}

            {/* After Login */}
            {user && (
                <>
                    {/* Show teacher layout items if user role is "teacher" */}
                    {user?.role === "teacher" && (
                        <>
                            <li>
                                <NavLink
                                    to="/dashboard"
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                    }
                                >
                                    Dashboard
                                </NavLink>
                            </li>
                        </>
                    )}

                    {(isTeacher || isStudent) && (
                        <li>
                            <NavLink
                                to="/"
                                onClick={closeMenu}
                                className={({ isActive }) =>
                                    `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                }
                            >
                                {isStudent ? 'Student Profile' : isTeacher ? 'Teacher Profile' : ''}
                            </NavLink>
                        </li>
                    )}
                    <li>
                        {isProfileIncomplete ? (
                            <NavLink
                                to="/userInfoForm"
                                onClick={closeMenu}
                                className={({ isActive }) =>
                                    `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                }
                            >
                                Profile Update
                            </NavLink>
                        ) : (
                            <NavLink
                                to="/userProfileEdit"
                                onClick={closeMenu}
                                className={({ isActive }) =>
                                    `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                }
                            >
                                Profile Edit
                            </NavLink>
                        )}
                    </li>

                    {/* Show student layout items if user role is "student" */}
                    {user?.role === "student" && (
                        <li className="relative">
                            <NavLink
                                to="/counsellingReports"
                                onClick={closeMenu}
                                className={({ isActive }) =>
                                    `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                }
                            >
                                Counselling Reports
                                {unreadMessageCount > 0 && (
                                    <span className="absolute -top-0 left-[10.5rem] bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                                        {unreadMessageCount}
                                    </span>
                                )}
                            </NavLink>
                        </li>
                    )}

                    {/* Show teacher layout items if user role is "teacher" */}
                    {user?.role === "teacher" && (
                        <>
                            <li>
                                <NavLink
                                    to="/headAccess"
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                    }
                                >
                                    Head Access
                                </NavLink>
                            </li>
                            <li>
                                <NavLink
                                    to="/associateHeadAccess"
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                    }
                                >
                                    Associate Head Access
                                </NavLink>
                            </li>
                            <li>
                                <NavLink
                                    to="/advisorAccess"
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                    }
                                >
                                    Advisor Access
                                </NavLink>
                            </li>
                            <li className="relative">
                                <NavLink
                                    to="/courseCounselling"
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                                    }
                                >
                                    Course Counselling
                                    {unreadMessageCount > 0 && (
                                        <span className="absolute -top-0 left-[9.8rem] bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center animate-pulse">
                                            {unreadMessageCount > 9 ? "9+" : unreadMessageCount}
                                        </span>
                                    )}
                                </NavLink>
                            </li>
                        </>
                    )}

                    {/* Common links for all roles */}
                    <li className="relative">
                        <NavLink
                            to="/open-discussion"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
                            }
                        >
                            Open Discussion
                            {totalUnreadMessagesCount > 0 && (
                                <span className="absolute -top-0 left-[8.5rem] bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center animate-pulse">
                                    {totalUnreadMessagesCount > 9 ? "9+" : totalUnreadMessagesCount}
                                </span>
                            )}
                        </NavLink>
                    </li>

                    {/* Logout */}
                    <li>
                        <button
                            onClick={handleLogout}
                            className="block text-lg hover:text-red-500 font-medium w-full text-left"
                        >
                            Logout
                        </button>
                    </li>
                </>
            )}
        </>
    );
};

export default UsersLayout;