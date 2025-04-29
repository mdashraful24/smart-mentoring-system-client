import { NavLink } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../Providers/AuthProviders";

const StudentLayout = () => {
    const { user } = useContext(AuthContext);

    // Function to close the menu
    const closeMenu = () => setIsOpen(false);

    return (
        <>
            {/* Show student layout items if user role is "student" */}
            {user?.role === "student" && (
                <>
                    <li>
                        <NavLink
                            to="/studentsProfile"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                }`
                            }>My Profile
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            to="/studentProfileEdit"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                }`
                            }> Profile Edit
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            to="/studentForm"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                }`
                            }> Profile Update
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            to="/counsellingReports"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                }`
                            }> Counselling Report
                        </NavLink>
                    </li>
                </>
            )}

            {/* Show teacher layout items if user role is "teacher" */}
            {user?.role === "teacher" && (
                <>
                    <li>
                        <NavLink
                            to="/"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                }`
                            }> Assign Student
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            to="/"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                }`
                            }> Reassign Student
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            to="/"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                }`
                            }> Dean Access
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            to="/"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                }`
                            }> Head Access
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            to="/"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                }`
                            }> Associate Head Access
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            to="/"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                }`
                            }> Advisor Access
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            to="/courseCounselling"
                            onClick={closeMenu}
                            className={({ isActive }) =>
                                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                                }`
                            }> Course Counselling
                        </NavLink>
                    </li>
                </>
            )}
        </>
    );
};

export default StudentLayout;