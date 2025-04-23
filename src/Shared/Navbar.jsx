import { useState, useContext } from "react";
import { X } from "react-feather";
import { NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../Providers/AuthProviders";
import { toast } from "react-toastify";
import StudentLayout from "../Layouts/StudentLayout";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logOut } = useContext(AuthContext);
  const navigate = useNavigate();

  // Function to close the menu
  const closeMenu = () => setIsOpen(false);

  // Handle logout
  const handleLogout = async () => {
    closeMenu();

    try {
      const result = await logOut();
      if (result?.success) {
        toast.success("Logout Successful!");
        navigate("/");
        // Force a full page reload to clear any residual state
        window.location.reload();
      } else {
        toast.error(result?.error || "Logout Failed. Please try again.");
      }
    } catch (error) {
      console.error("Logout Error:", error);
      toast.error("Logout Failed. Please try again.");
      localStorage.removeItem("token");
      navigate("/");
      window.location.reload();
    }
  };

  // Nav Links
  const links = (
    <>
      {/* Show Register ONLY when user is NOT logged in */}
      {!user && (
        <li>
          <NavLink
            to="/register"
            onClick={closeMenu}
            className={({ isActive }) =>
              `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
              }`
            }
          >
            Register
          </NavLink>
        </li>
      )}

      {/* Show Dashboard, StudentLayout, and Logout ONLY when user IS logged in */}
      {user && (
        <>
          <li>
            <NavLink
              to="/dashboard"
              onClick={closeMenu}
              className={({ isActive }) =>
                `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "text-white"
                }`
              }
            >
              Dashboard
            </NavLink>
          </li>

          <StudentLayout />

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

  return (
    <div className="navbar fixed top-0 left-0 w-full bg-teal-700 px-4 py-3 text-white z-50">
      <div className="flex justify-between items-center w-full">
        {/* Hamburger Icon */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsOpen(true)}
            className="text-white focus:outline-none"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h8m-8 6h16"
              />
            </svg>
          </button>

          {/* Logo */}
          <a className="text-xl font-semibold">
            <span className="hidden md:inline">Smart Mentoring System</span>
            <span className="md:hidden">SMS</span>
          </a>
        </div>

        {/* Auth */}
        <div className="flex items-center gap-5">
          {/* If user is logged in, show profile image and name */}
          {user ? (
            <div className="flex flex-row-reverse items-center gap-2">
              <img
                src={user.image_url || "photo"}
                alt="Profile"
                className="w-10 h-10 rounded-full"
              />
              {/* truncate,  line-clamp-2 */}
              <span className="md:text-lg truncate">{user.first_name} {user.last_name}</span>
            </div>
          ) : (
            // If user is not logged in, show Login and Register buttons
            <>
              <NavLink
                to="/"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `block text-lg hover:text-gray-300 ${isActive ? "text-teal-300 font-bold" : "font-medium"}`
                }
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `block text-lg hover:text-gray-300 ${isActive ? "text-teal-300 font-bold" : "font-medium"}`
                }
              >
                Register
              </NavLink>
            </>
          )}
        </div>
      </div>

      {/* Overlay to close menu when clicking outside */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50"
          onClick={closeMenu}
        ></div>
      )}

      {/* Side Drawer Menu */}
      <div
        className={`fixed top-0 left-0 h-screen w-72 bg-gradient-to-br from-teal-900 to-gray-950 text-white shadow-lg transform ${isOpen ? "translate-x-0" : "-translate-x-full"} transition-transform duration-300 ease-in-out`}
      >
        <div className="p-4 flex justify-between items-center border-b border-teal-300">
          <a className="text-lg font-semibold">Smart Mentoring System</a>
          {/* Close Button */}
          <button
            onClick={closeMenu}
            className="text-white hover:text-teal-300 focus:outline-none"
          >
            <X size={24} />
          </button>
        </div>

        {/* Menu Items */}
        <ul className="mt-4 space-y-3 p-4">
          {links}
        </ul>
      </div>
    </div>
  );
};

export default Navbar;