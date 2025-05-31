import { NavLink } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../Providers/AuthProviders";
import useDataFetch from "../Hooks/useDataFetch";

const StudentLayout = () => {
    const { user } = useContext(AuthContext);
    const { totalUnreadMessagesCount, unreadMessageCount } = useDataFetch();

    // Function to close the menu
    const closeMenu = () => setIsOpen(false);

    return (
        <>
            {/* Show student layout items if user role is "student" */}
            {user?.role === "student" && (
                <>
                    <li>
                        <NavLink
                            to="/"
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
                            to="/headAccess"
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
                            to="/advisorAccess"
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

            {/* Common links for all roles */}
            <li className="relative">
                <NavLink
                    to="/open-discussion"
                    onClick={closeMenu}
                    className={({ isActive }) =>
                        `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                        }`
                    }
                >
                    Open Discussion
                    {totalUnreadMessagesCount > 0 && (
                        <span className="absolute -top-0 left-[8.5rem] bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                            {totalUnreadMessagesCount > 9 ? "9+" : totalUnreadMessagesCount}
                        </span>
                    )}
                </NavLink>
            </li>
        </>
    );
};

export default StudentLayout;



// // ⚠️⚠️ Reserve code
// <li className="relative">
//     <NavLink
//         to="/counsellingReports"
//         onClick={closeMenu}
//         className={({ isActive }) =>
//             `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//         }
//     >
//         Counselling Reports
//         {unreadMessageCount > 0 && (
//             <span className="absolute -top-2.5 right-16 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
//                 {unreadMessageCount}
//             </span>
//         )}
//     </NavLink>
// </li>

// <li className="relative">
//                         <NavLink
//                             to="/courseCounselling"
//                             onClick={closeMenu}
//                             className={({ isActive }) =>
//                                 `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"}`
//                             }
//                         >
//                             Course Counselling
//                             {unreadMessageCount > 0 && (
//                                 <span className="absolute -top-2.5 right-20 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
//                                     {unreadMessageCount}
//                                 </span>
//                             )}
//                         </NavLink>
//                     </li>