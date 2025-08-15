import { useState, useContext } from "react";
import { X, Menu } from "react-feather";
import { NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../../Providers/AuthProviders";
import UsersLayout from "../../Layouts/UsersLayout";
import useDataFetch from "../../Hooks/useDataFetch";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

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

  return (
    <nav className="navbar fixed top-0 left-0 w-full bg-gradient-to-br from-teal-900 to-gray-950 lg:px-3 text-white z-50">
      <div className="flex justify-between items-center w-full mx-auto">
        {/* Left Contents */}
        <div className="flex items-center md:gap-3">
          {/* Only show menu button when user is logged in */}
          {user && (
            <button
              onClick={() => setIsOpen(true)}
              className="text-white focus:outline-none focus:text-teal-300 focus:ring-2 focus:ring-teal-300 rounded p-0.5"
              aria-label="Open menu"
              aria-expanded={isOpen}
            >
              <Menu className="h-5 w-5 md:h-6 md:w-6" />
            </button>
          )}

          {!user ? (
            <span className="hidden md:block text-xl font-semibold">Smart Monitoring System</span>
          ) : (
              <a
                href={user.role !== "teacher" ? "/dashboard" : "/"}
                className="text-xl font-semibold hover:text-teal-300 transition-colors"
              >
                <span className="hidden md:inline">Smart Monitoring System</span> 
              </a>
          )}
          {/* <p className="block md:hidden md:text-xl font-semibold">SMS</p> */}
        </div>

        {/* Right Contents */}
        <div className="flex items-center gap-5">
          {user ? (
            <div className="flex flex-row-reverse items-center gap-2">
              {isLoading ? (
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="rounded-full h-6 w-6 border-t-2 border-b-2 border-teal-600"
                  />
                </div>
              ) : (
                <img
                  src={user?.image_url || "/default-avatar.png"}
                  alt={`${user?.first_name}'s profile`}
                  className="w-8 h-8 rounded-full object-cover border-2 border-white"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "/default-avatar.png";
                  }}
                />
              )}
              <span className="flex gap-1 md:text-lg">
                {user?.first_name} {user?.last_name}
              </span>
            </div>
          ) : (
            <>
              <NavLink
                to="/login"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "font-medium"}`
                }
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `block text-lg hover:text-teal-300 ${isActive ? "text-teal-300 font-bold" : "font-medium"}`
                }
              >
                Register
              </NavLink>
            </>
          )}
        </div>
      </div>

      {/* Mobile Menu Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}

      {/* Mobile Menu - Only shown when user is logged in */}
      {user && (
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: isOpen ? 0 : '-100%' }}
          transition={{ type: 'tween', ease: 'easeInOut' }}
          className="fixed top-0 left-0 h-screen w-72 bg-gradient-to-br from-teal-900 to-gray-950 text-white shadow-lg z-50"
          aria-modal="true"
          role="dialog"
        >
          <div className="p-4 flex justify-between items-center border-b border-teal-300">
            {/* <a href="/" className="text-lg font-semibold hover:text-teal-300">Smart Mentoring System</a> */}
            <p className="text-lg font-semibold">Smart Mentoring System</p>
            <button
              onClick={closeMenu}
              className="text-white focus:outline-none focus:text-teal-300 focus:ring-2 focus:ring-teal-300 rounded p-1"
              aria-label="Close menu"
            >
              <X size={24} />
            </button>
          </div>

          <ul className="space-y-4 p-4">
            <UsersLayout
              user={user}
              handleLogout={handleLogout}
              closeMenu={closeMenu}
            />
          </ul>
        </motion.div>
      )}
    </nav>
  );
};

export default Navbar;