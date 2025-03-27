import { NavLink } from "react-router-dom";

const StudentLayout = () => {
    // Function to close the menu
    const closeMenu = () => setIsOpen(false);

    return (
        <div>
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
        </div>
    );
};

export default StudentLayout;