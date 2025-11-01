import { useState, useContext, useRef } from "react";
import { X, Menu } from "react-feather";
import { FiLogOut } from "react-icons/fi";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../../Providers/AuthProviders";
import UsersLayout from "../../Layouts/UsersLayout";
import useDataFetch from "../../Hooks/useDataFetch";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import avatar from "../../assets/Users/default-avatar.jpg";
import Notification from "../Notification/Notification";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const { user, logOut } = useContext(AuthContext);
  const { isProfileLoading, profileImage, profileName, profileInitials } = useDataFetch();
  const navigate = useNavigate();
  const menuHoverTimeoutRef = useRef(null);

  const closeMenu = () => {
    setIsOpen(false);
    setIsHovered(false);
  };

  const handleMenuHover = () => {
    if (menuHoverTimeoutRef.current) {
      clearTimeout(menuHoverTimeoutRef.current);
    }
    setIsHovered(true);
    setIsOpen(true);
  };

  const handleMenuLeave = () => {
    menuHoverTimeoutRef.current = setTimeout(() => {
      setIsHovered(false);
      if (!isOpen) {
        setIsOpen(false);
      }
    }, 300);
  };

  const toggleMenuClick = () => {
    if (isOpen) {
      closeMenu();
    } else {
      setIsOpen(true);
      setIsHovered(false);
    }
  };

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
    <nav className="navbar fixed top-0 left-0 w-full bg-gradient-to-br from-teal-900 to-gray-950 md:px-2 lg:px-3 text-white z-50">
      <div className="flex justify-between items-center w-full mx-auto">
        {/* Left Contents */}
        <div className="flex items-center gap-1.5 md:gap-3">
          {user && (
            <div
              className="relative"
              onMouseEnter={handleMenuHover}
              onMouseLeave={handleMenuLeave}
            >
              <button
                onClick={toggleMenuClick}
                className="text-white p-1.5"
                aria-label="Open menu"
                aria-expanded={isOpen}
                title='Open menu'
              >
                <Menu className="h-6 w-6" />
              </button>
            </div>
          )}

          {!user ? (
            <>
              <span className="hidden md:block text-xl font-semibold">Smart Mentoring System</span>
              <span className="md:hidden block text-lg font-semibold">SMS</span>
            </>
          ) : (
            <>
              <Link
                to={"/dashboard"}
                className="text-xl font-semibold hover:text-teal-300 transition-colors"
              >
                <span className="hidden md:inline">Smart Mentoring System</span>
              </Link>
              <span className="block md:hidden text-lg font-semibold">SMS</span>
            </>
          )}
        </div>

        {/* Right Contents */}
        <div className="flex items-center gap-5">
          {user ? (
            <div className="flex flex-row-reverse items-center gap-3">
              {/* Notification */}
              <Notification />

              {/* User Profile */}
              {isProfileLoading ? (
                <div className="w-[2.2rem] h-[2.2rem] rounded-full bg-gray-200 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="rounded-full h-6 w-6 border-t-2 border-b-2 border-teal-600"
                  />
                </div>
              ) : (
                <img
                  src={profileImage}
                  alt={profileInitials}
                  className="w-[2.2rem] h-[2.2rem] rounded-full object-cover border-2 border-white"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = avatar;
                  }}
                  title={`${user?.first_name}`}
                />
              )}
              <span className="hidden lg:block text-lg font-medium">
                {profileName}
              </span>
            </div>
          ) : (
            <>
              <NavLink
                to="/login"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `block hover:text-teal-300 text-lg ${isActive ? "text-teal-300 font-semibold" : "font-medium"}`
                }
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `block hover:text-teal-300 text-lg ${isActive ? "text-teal-300 font-semibold" : "font-medium"}`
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

      {/* Only shown when user is logged in */}
      {user && (
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: isOpen ? 0 : '-100%' }}
          transition={{
            type: 'tween',
            ease: isHovered ? 'easeOut' : 'easeInOut',
            duration: isHovered ? 0.2 : 0.3,
          }}
          className="fixed top-0 left-0 h-screen max-w-xs w-full bg-gradient-to-br from-teal-900 to-gray-950 text-white shadow-lg z-50 flex flex-col"
          onMouseEnter={handleMenuHover}
          onMouseLeave={handleMenuLeave}
          aria-modal="true"
          role="dialog"
        >
          <div className="p-4 flex justify-between items-center border-b border-teal-300">
            <p className="text-lg font-semibold">Smart Mentoring System</p>
            <button
              onClick={closeMenu}
              className="text-white hover:bg-teal-900 transition-colors rounded p-0.5 md:p-1"
              aria-label="Close menu"
              title='Collapse menu'
            >
              <X size={24} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <ul className="space-y-5 p-4 pt-2.5">
              <UsersLayout
                user={user}
                handleLogout={handleLogout}
                closeMenu={closeMenu}
              />
            </ul>
          </div>

          {/* Logout button */}
          <div className="hidden md:block mt-auto p-4 border-t border-teal-700">
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 w-full p-2 bg-gradient-to-b from-teal-900 to-gray-950 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-colors"
            >
              <FiLogOut /> Logout
            </button>
          </div>
        </motion.div>
      )}
    </nav>
  );
};

export default Navbar;










// // Reserve Code
// import { useState, useContext, useRef } from "react";
// import { X, Menu } from "react-feather";
// import { FiLogOut } from "react-icons/fi";
// import { Link, NavLink, useNavigate } from "react-router-dom";
// import { AuthContext } from "../../Providers/AuthProviders";
// import UsersLayout from "../../Layouts/UsersLayout";
// import useDataFetch from "../../Hooks/useDataFetch";
// import { motion } from "framer-motion";
// import toast from "react-hot-toast";
// import avatar from "../../assets/Users/default-avatar.jpg";
// import Notification from "../Notification/Notification";

// const Navbar = () => {
//   const [isOpen, setIsOpen] = useState(false);
//   const [isHovered, setIsHovered] = useState(false);
//   const { user, logOut } = useContext(AuthContext);
//   const { isProfileLoading, profileImage, profileName, profileInitials } = useDataFetch();
//   const navigate = useNavigate();
//   const menuHoverTimeoutRef = useRef(null);

//   const closeMenu = () => {
//     setIsOpen(false);
//     setIsHovered(false);
//   };

//   const handleMenuHover = () => {
//     if (menuHoverTimeoutRef.current) {
//       clearTimeout(menuHoverTimeoutRef.current);
//     }
//     setIsHovered(true);
//     setIsOpen(true);
//   };

//   const handleMenuLeave = () => {
//     menuHoverTimeoutRef.current = setTimeout(() => {
//       setIsHovered(false);
//       if (!isOpen) {
//         setIsOpen(false);
//       }
//     }, 300);
//   };

//   const toggleMenuClick = () => {
//     if (isOpen) {
//       closeMenu();
//     } else {
//       setIsOpen(true);
//       setIsHovered(false);
//     }
//   };

//   const handleLogout = async () => {
//     closeMenu();
//     try {
//       const result = await logOut();
//       if (result?.success) {
//         toast.success("Logout Successful!");
//         navigate("/login");
//         window.location.reload();
//       } else {
//         toast.error(result?.error || "Logout Failed. Please try again.");
//       }
//     } catch (error) {
//       console.error("Logout Error:", error);
//       toast.error("Logout Failed. Please try again.");
//       localStorage.removeItem("token");
//       navigate("/login");
//       window.location.reload();
//     }
//   };

//   return (
//     <nav className="navbar fixed top-0 left-0 w-full bg-gradient-to-br from-teal-900 to-gray-950 md:px-2 lg:px-3 text-white z-50">
//       <div className="flex justify-between items-center w-full mx-auto">
//         {/* Left Contents */}
//         <div className="flex items-center gap-1.5 md:gap-3">
//           {user && (
//             <div
//               className="relative"
//               onMouseEnter={handleMenuHover}
//               onMouseLeave={handleMenuLeave}
//             >
//               <button
//                 onClick={toggleMenuClick}
//                 className="text-white p-1.5"
//                 aria-label="Open menu"
//                 aria-expanded={isOpen}
//                 title='Open menu'
//               >
//                 <Menu className="h-6 w-6" />
//               </button>
//             </div>
//           )}

//           {!user ? (
//             <>
//               <span className="hidden md:block text-xl font-semibold">Smart Mentoring System</span>
//               <span className="md:hidden block text-lg font-semibold">SMS</span>
//             </>
//           ) : (
//             <>
//               <Link
//                 to={"/dashboard"}
//                 className="text-xl font-semibold hover:text-teal-300 transition-colors"
//               >
//                 <span className="hidden md:inline">Smart Mentoring System</span>
//               </Link>
//               <span className="block md:hidden text-lg font-semibold">SMS</span>
//             </>
//           )}
//         </div>

//         {/* Right Contents */}
//         <div className="flex items-center gap-5">
//           {user ? (
//             <div className="flex flex-row-reverse items-center gap-3">
//               {/* Notification */}
//               <Notification />

//               {/* User Profile */}
//               {isProfileLoading ? (
//                 <div className="w-[2.2rem] h-[2.2rem] rounded-full bg-gray-200 flex items-center justify-center">
//                   <motion.div
//                     animate={{ rotate: 360 }}
//                     transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
//                     className="rounded-full h-6 w-6 border-t-2 border-b-2 border-teal-600"
//                   />
//                 </div>
//               ) : (
//                 <img
//                   src={profileImage}
//                   alt={profileInitials}
//                   className="w-[2.2rem] h-[2.2rem] rounded-full object-cover border-2 border-white"
//                   onError={(e) => {
//                     e.target.onerror = null;
//                     e.target.src = avatar;
//                   }}
//                   title={`${user?.first_name}`}
//                 />
//               )}
//               <span className="hidden lg:block text-lg font-medium">
//                 {profileName}
//               </span>
//             </div>
//           ) : (
//             <>
//               <NavLink
//                 to="/login"
//                 onClick={closeMenu}
//                 className={({ isActive }) =>
//                   `block hover:text-teal-300 text-lg ${isActive ? "text-teal-300 font-semibold" : "font-medium"}`
//                 }
//               >
//                 Login
//               </NavLink>
//               <NavLink
//                 to="/register"
//                 onClick={closeMenu}
//                 className={({ isActive }) =>
//                   `block hover:text-teal-300 text-lg ${isActive ? "text-teal-300 font-semibold" : "font-medium"}`
//                 }
//               >
//                 Register
//               </NavLink>
//             </>
//           )}
//         </div>
//       </div>

//       {/* Mobile Menu Backdrop */}
//       {isOpen && (
//         <div
//           className="fixed inset-0 bg-black bg-opacity-50 z-40"
//           onClick={closeMenu}
//           aria-hidden="true"
//         />
//       )}

//       {/* Mobile Menu - Only shown when user is logged in */}
//       {user && (
//         <motion.div
//           initial={{ x: '-100%' }}
//           animate={{ x: isOpen ? 0 : '-100%' }}
//           transition={{
//             type: 'tween',
//             ease: isHovered ? 'easeOut' : 'easeInOut',
//             duration: isHovered ? 0.2 : 0.3,
//           }}
//           className="fixed top-0 left-0 h-screen w-[18.5rem] bg-gradient-to-br from-teal-900 to-gray-950 text-white shadow-lg z-50 flex flex-col"
//           onMouseEnter={handleMenuHover}
//           onMouseLeave={handleMenuLeave}
//           aria-modal="true"
//           role="dialog"
//         >
//           <div className="p-4 flex justify-between items-center border-b border-teal-300">
//             <p className="text-lg font-semibold">Smart Mentoring System</p>
//             <button
//               onClick={closeMenu}
//               className="text-white hover:bg-teal-900 transition-colors rounded p-0.5 md:p-1"
//               aria-label="Close menu"
//               title='Collapse menu'
//             >
//               <X size={24} />
//             </button>
//           </div>

//           <div className="flex-1 overflow-y-auto">
//             <ul className="space-y-5 p-4">
//               <UsersLayout
//                 user={user}
//                 handleLogout={handleLogout}
//                 closeMenu={closeMenu}
//               />
//             </ul>
//           </div>

//           {/* Logout button */}
//           <div className="hidden md:block mt-auto p-4 border-t border-teal-700">
//             <button
//               onClick={handleLogout}
//               className="flex items-center justify-center gap-2 w-full p-2 bg-gradient-to-b from-teal-900 to-gray-950 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-colors"
//             >
//               <FiLogOut /> Logout
//             </button>
//           </div>
//         </motion.div>
//       )}
//     </nav>
//   );
// };

// export default Navbar;