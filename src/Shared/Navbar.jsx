import { useState, useContext } from "react";
import { X } from "react-feather";
import { NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../Providers/AuthProviders";
import { toast } from "react-toastify";
import UsersLayout from "../Layouts/UsersLayout";
import useDataFetch from "../Hooks/useDataFetch";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logOut } = useContext(AuthContext);
  const { profileImage, isLoading } = useDataFetch();
  const navigate = useNavigate();

  const closeMenu = () => setIsOpen(false);

  const handleLogout = async () => {
    closeMenu();
    try {
      const result = await logOut();
      if (result?.success) {
        toast.success("Logout Successful!");
        navigate("/login");
        window.location.reload();
      } else {
        toast.error(result?.error || "Logout Failed. Please try again.");
      }
    } catch (error) {
      console.error("Logout Error:", error);
      toast.error("Logout Failed. Please try again.");
      localStorage.removeItem("token");
      navigate("/login");
      window.location.reload();
    }
  };

  const links = (
    <>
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

      {user && (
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

          {/* Users Layout */}
          <UsersLayout />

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
    <div className="navbar fixed top-0 left-0 w-full bg-gradient-to-br from-teal-900 to-gray-950 px-3 text-white z-50">
      <div className="flex justify-between items-center w-full">
        {/* Left Contents */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsOpen(true)}
            className="text-white focus:outline-none"
            aria-label="Open menu"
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

          <a className="text-xl font-semibold">
            <span className="hidden md:inline">Smart Mentoring System</span>
            <span className="md:hidden">SMS</span>
          </a>
        </div>

        {/* Right Contents */}
        <div className="flex items-center gap-5">
          {user ? (
            <div className="flex flex-row-reverse items-center gap-2">
              {isLoading ? (
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-teal-600"></div>
                </div>
              ) : (
                <img
                  src={profileImage || user.image_url}
                  alt={`${user.first_name}'s profile`}
                  className="w-8 h-8 rounded-full object-cover border-2 border-white"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "/default-avatar.png";
                  }}
                />
              )}
              <span className="md:text-lg">
                {user.first_name} {user.last_name}
              </span>
            </div>
          ) : (
            <>
              <NavLink
                to="/login"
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

      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50"
          onClick={closeMenu}
          aria-hidden="true"
        ></div>
      )}

      <div
        className={`fixed top-0 left-0 h-screen w-72 bg-gradient-to-br from-teal-900 to-gray-950 text-white shadow-lg transform ${isOpen ? "translate-x-0" : "-translate-x-full"} transition-transform duration-300 ease-in-out`}
      >
        <div className="p-4 flex justify-between items-center border-b border-teal-300">
          <a className="text-lg font-semibold">Smart Mentoring System</a>
          <button
            onClick={closeMenu}
            className="text-white hover:text-teal-300 focus:outline-none"
            aria-label="Close menu"
          >
            <X size={24} />
          </button>
        </div>

        <ul className="mt-4 space-y-3 p-4">
          {links}
        </ul>
      </div>
    </div>
  );
};

export default Navbar;