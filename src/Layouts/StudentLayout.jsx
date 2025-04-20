import { NavLink } from "react-router-dom";

const StudentLayout = () => {
    // Function to close the menu
    const closeMenu = () => setIsOpen(false);

    return (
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
                    to="/studentForm"
                    onClick={closeMenu}
                    className={({ isActive }) =>
                        `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                        }`
                    }> Student Form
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
        </>
    );
};

export default StudentLayout;