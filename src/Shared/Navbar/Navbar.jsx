import { useState, useContext, useEffect, useRef } from "react";
import { X, Menu, Bell } from "react-feather";
import { FaCalendarAlt, FaHandshake, FaComments, FaSignOutAlt } from "react-icons/fa";
import { NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../../Providers/AuthProviders";
import UsersLayout from "../../Layouts/UsersLayout";
import useDataFetch from "../../Hooks/useDataFetch";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import avatar from "../../assets/Users/default-avatar.jpg"
import { MdLogout } from "react-icons/md";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationHovered, setNotificationHovered] = useState(false);
  const { user, logOut } = useContext(AuthContext);
  const { isLoading, totalUnreadMessagesCount, unreadMessageCount, pendingRequest, profileImage, profileName, profileInitials } = useDataFetch();
  const navigate = useNavigate();
  const notificationRef = useRef(null);
  const menuHoverTimeoutRef = useRef(null);
  const notificationHoverTimeoutRef = useRef(null);

  const formatNotificationCount = (count) => {
    return count > 9 ? "9+" : count;
  };

  // Get image source based on image_data and image_mimetype
  const getImageSrc = () => {
    if (user?.image_data && user?.image_mimetype) {
      return `data:${user.image_mimetype};base64,${user.image_data}`;
    }
    return `https://ui-avatars.com/api/?name=${user.first_name}+${user.last_name}&background=0D8ABC&color=fff`;
  };

  // Base quick links configuration
  const baseQuickLinks = [
    // Only show for teachers
    {
      title: "Course Counselling Message",
      icon: <FaCalendarAlt className="w-4 h-4" />,
      path: "/courseCounselling/counselingHistory",
      color: "bg-purple-100 border-purple-100 text-purple-600",
      count: unreadMessageCount,
      showForRoles: ['teacher']
    },
    {
      title: "Request From Mentor",
      icon: <FaHandshake className="w-4 h-4" />,
      path: "/courseCounselling/requestFromMentor",
      color: "bg-amber-100 border-amber-100 text-amber-600",
      count: pendingRequest,
      showForRoles: ['teacher']
    },

    // Only show for students
    {
      title: "Counselling Reports",
      icon: <FaCalendarAlt className="w-4 h-4" />,
      path: "/counsellingReports",
      color: "bg-purple-100 border-purple-100 text-purple-600",
      count: unreadMessageCount,
      showForRoles: ['student']
    },

    // Show for all users
    {
      title: "Open Discussions",
      icon: <FaComments className="w-4 h-4" />,
      path: "/open-discussion",
      color: "bg-blue-100 border-blue-100 text-blue-600",
      count: totalUnreadMessagesCount,
      showForRoles: ['teacher', 'student']
    }
  ];

  // Filter quick links based on user role
  const filteredQuickLinks = user ? baseQuickLinks.filter(link =>
    link.showForRoles.includes(user.role?.toLowerCase())
  ) : [];

  // Calculate total notifications count based on filtered links
  const totalNotifications = filteredQuickLinks.reduce((total, link) => {
    return total + (link.count || 0);
  }, 0);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setNotificationOpen(false);
        setNotificationHovered(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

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
      // Only close the menu if it was opened by hover (not by click)
      if (!isOpen) {
        setIsOpen(false);
      }
    }, 300); // Small delay to prevent accidental closing
  };

  const handleNotificationHover = () => {
    if (notificationHoverTimeoutRef.current) {
      clearTimeout(notificationHoverTimeoutRef.current);
    }
    setNotificationHovered(true);
    setNotificationOpen(true);
  };

  const handleNotificationLeave = () => {
    notificationHoverTimeoutRef.current = setTimeout(() => {
      setNotificationHovered(false);
      // Only close the notification if it was opened by hover (not by click)
      if (!notificationOpen) {
        setNotificationOpen(false);
      }
    }, 300); // Small delay to prevent accidental closing
  };

  const toggleMenuClick = () => {
    if (isOpen) {
      closeMenu();
    } else {
      setIsOpen(true);
      setIsHovered(false); // Disable hover effect when manually opened
    }
  };

  const toggleNotificationsClick = () => {
    if (notificationOpen) {
      setNotificationOpen(false);
      setNotificationHovered(false);
    } else {
      setNotificationOpen(true);
      setNotificationHovered(false); // Disable hover effect when manually opened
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
                className="text-white hover:bg-teal-800 rounded p-0.5 md:p-1 transition-colors"
                aria-label="Open menu"
                aria-expanded={isOpen}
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
              <a
                href="/dashboard"
                className="text-xl font-medium hover:text-teal-300 transition-colors"
              >
                <span className="hidden md:inline">Smart Mentoring System</span>
              </a>
              <span className="block md:hidden text-lg font-medium">SMS</span>
            </>
          )}
        </div>

        {/* Right Contents */}
        <div className="flex items-center gap-5">
          {user ? (
            <div className="flex flex-row-reverse items-center gap-3">
              {/* Notification Dropdown - Only show if there are notifications to display */}
              {filteredQuickLinks.length > 0 && (
                <div
                  className="relative"
                  ref={notificationRef}
                  onMouseEnter={handleNotificationHover}
                  onMouseLeave={handleNotificationLeave}
                >
                  <button
                    onClick={toggleNotificationsClick}
                    className="relative p-1 rounded-full hover:bg-teal-900 transition-colors"
                    // className="relative p-1 rounded-full hover:bg-teal-800 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-300"
                    aria-label="Notifications"
                    aria-expanded={notificationOpen}
                  >
                    <Bell className="h-6 w-6" />
                    {totalNotifications > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                        {formatNotificationCount(totalNotifications)}
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {notificationOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{
                          duration: notificationHovered ? 0.2 : 0.3,
                          ease: notificationHovered ? "easeOut" : "easeInOut"
                        }}
                        className="absolute right-0 mt-2 w-72 bg-gradient-to-r from-teal-50 to-teal-100 text-gray-800 rounded-sm shadow-lg overflow-hidden z-50"
                        onMouseEnter={handleNotificationHover}
                        onMouseLeave={handleNotificationLeave}
                      >
                        <div>
                          {filteredQuickLinks.map((link, index) => (
                            <div
                              key={index}
                              className="p-2 hover:bg-teal-100 transition-colors"
                            >
                              <NavLink
                                to={link.path}
                                onClick={() => {
                                  setNotificationOpen(false);
                                  setNotificationHovered(false);
                                }}
                                className="flex items-center justify-between"
                              >
                                <span className="flex items-center gap-2">
                                  <span className={`p-1 rounded ${link.color}`}>
                                    {link.icon}
                                  </span>
                                  <span className="font-medium italic">
                                    {link.title}
                                  </span>
                                </span>
                                {link.count > 0 && (
                                  <span className="bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                                    {formatNotificationCount(link.count)}
                                  </span>
                                )}
                              </NavLink>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* User Profile */}
              {isLoading ? (
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="rounded-full h-6 w-6 border-t-2 border-b-2 border-teal-600"
                  />
                </div>
              ) : (
                <img
                  src={profileImage || getImageSrc()}
                  alt={profileInitials}
                  className="w-8 h-8 rounded-full object-cover border-2 border-white"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = avatar;
                  }}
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

      {/* Mobile Menu - Only shown when user is logged in */}
      {user && (
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: isOpen ? 0 : '-100%' }}
          transition={{
            type: 'tween',
            ease: isHovered ? 'easeOut' : 'easeInOut',
            duration: isHovered ? 0.3 : 0.4
          }}
          className="fixed top-0 left-0 h-screen w-[18.2rem] bg-gradient-to-br from-teal-900 to-gray-950 text-white shadow-lg z-50 flex flex-col"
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
            >
              <X size={24} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <ul className="space-y-5 p-4">
              <UsersLayout
                user={user}
                handleLogout={handleLogout}
                closeMenu={closeMenu}
              />
            </ul>
          </div>

          {/* Logout button at the bottom */}
          <div className="hidden md:block mt-auto p-4 border-t border-teal-700">
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 w-full p-2 bg-gradient-to-b from-teal-900 to-gray-950 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-colors"
            >
              <MdLogout className="text-lg" /> Logout
            </button>
          </div>
        </motion.div>
      )}
    </nav>
  );
};

export default Navbar;



















// import { useState, useContext, useEffect, useRef } from "react";
// import { X, Menu, Bell } from "react-feather";
// import { FaCalendarAlt, FaHandshake, FaComments, FaSignOutAlt } from "react-icons/fa";
// import { NavLink, useNavigate } from "react-router-dom";
// import { AuthContext } from "../../Providers/AuthProviders";
// import UsersLayout from "../../Layouts/UsersLayout";
// import useDataFetch from "../../Hooks/useDataFetch";
// import { motion, AnimatePresence } from "framer-motion";
// import toast from "react-hot-toast";
// import avatar from "../../assets/Users/default-avatar.jpg"
// import { MdLogout } from "react-icons/md";

// const Navbar = () => {
//   const [isOpen, setIsOpen] = useState(false);
//   const [notificationOpen, setNotificationOpen] = useState(false);
//   const { user, logOut } = useContext(AuthContext);
//   const { isLoading, totalUnreadMessagesCount, unreadMessageCount, pendingRequest, profileImage, profileName, profileInitials } = useDataFetch();
//   const navigate = useNavigate();
//   const notificationRef = useRef(null);

//   const formatNotificationCount = (count) => {
//     return count > 9 ? "9+" : count;
//   };

//   // Get image source based on image_data and image_mimetype
//   const getImageSrc = () => {
//     if (user?.image_data && user?.image_mimetype) {
//       return `data:${user.image_mimetype};base64,${user.image_data}`;
//     }
//     return `https://ui-avatars.com/api/?name=${user.first_name}+${user.last_name}&background=0D8ABC&color=fff`;
//   };

//   // Base quick links configuration
//   const baseQuickLinks = [
//     // Only show for teachers
//     {
//       title: "Course Counselling Message",
//       icon: <FaCalendarAlt className="w-4 h-4" />,
//       path: "/courseCounselling/counselingHistory",
//       color: "bg-purple-100 border-purple-100 text-purple-600",
//       count: unreadMessageCount,
//       showForRoles: ['teacher']
//     },
//     {
//       title: "Request From Mentor",
//       icon: <FaHandshake className="w-4 h-4" />,
//       path: "/courseCounselling/requestFromMentor",
//       color: "bg-amber-100 border-amber-100 text-amber-600",
//       count: pendingRequest,
//       showForRoles: ['teacher']
//     },

//     // Only show for students
//     {
//       title: "Counselling Reports",
//       icon: <FaCalendarAlt className="w-4 h-4" />,
//       path: "/counsellingReports",
//       color: "bg-purple-100 border-purple-100 text-purple-600",
//       count: unreadMessageCount,
//       showForRoles: ['student']
//     },

//     // Show for all users
//     {
//       title: "Open Discussions",
//       icon: <FaComments className="w-4 h-4" />,
//       path: "/open-discussion",
//       color: "bg-blue-100 border-blue-100 text-blue-600",
//       count: totalUnreadMessagesCount,
//       showForRoles: ['teacher', 'student']
//     }
//   ];

//   // Filter quick links based on user role
//   const filteredQuickLinks = user ? baseQuickLinks.filter(link =>
//     link.showForRoles.includes(user.role?.toLowerCase())
//   ) : [];

//   // Calculate total notifications count based on filtered links
//   const totalNotifications = filteredQuickLinks.reduce((total, link) => {
//     return total + (link.count || 0);
//   }, 0);

//   // Close dropdown when clicking outside
//   useEffect(() => {
//     const handleClickOutside = (event) => {
//       if (notificationRef.current && !notificationRef.current.contains(event.target)) {
//         setNotificationOpen(false);
//       }
//     };

//     document.addEventListener("mousedown", handleClickOutside);
//     return () => {
//       document.removeEventListener("mousedown", handleClickOutside);
//     };
//   }, []);

//   const closeMenu = () => setIsOpen(false);

//   const toggleNotifications = () => {
//     setNotificationOpen(!notificationOpen);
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
//             <button
//               onClick={() => setIsOpen(true)}
//               className="text-white hover:bg-teal-800 rounded p-0.5 md:p-1"
//               // className="text-white hover:bg-teal-800 focus:outline-none focus:text-teal-300 focus:ring-2 focus:ring-teal-300 rounded p-0.5 md:p-1"
//               aria-label="Open menu"
//               aria-expanded={isOpen}
//             >
//               <Menu className="h-6 w-6" />
//             </button>
//           )}

//           {!user ? (
//             <>
//               <span className="hidden md:block text-xl font-semibold">Smart Mentoring System</span>
//               <span className="md:hidden block text-lg font-semibold">SMS</span>
//             </>
//           ) : (
//             <>
//               <a
//                 href="/dashboard"
//                 className="text-xl font-medium hover:text-teal-300 transition-colors"
//               >
//                 <span className="hidden md:inline">Smart Mentoring System</span>
//               </a>
//               <span className="block md:hidden text-lg font-medium">SMS</span>
//             </>
//           )}
//         </div>

//         {/* Right Contents */}
//         <div className="flex items-center gap-5">
//           {user ? (
//             <div className="flex flex-row-reverse items-center gap-3">
//               {/* Notification Dropdown - Only show if there are notifications to display */}
//               {filteredQuickLinks.length > 0 && (
//                 <div className="relative" ref={notificationRef}>
//                   <button
//                     onClick={toggleNotifications}
//                     className="relative p-1 rounded-full hover:bg-teal-900 transition-colors"
//                     // className="relative p-1 rounded-full hover:bg-teal-800 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-300"
//                     aria-label="Notifications"
//                     aria-expanded={notificationOpen}
//                   >
//                     <Bell className="h-6 w-6" />
//                     {totalNotifications > 0 && (
//                       <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
//                         {formatNotificationCount(totalNotifications)}
//                       </span>
//                     )}
//                   </button>

//                   <AnimatePresence>
//                     {notificationOpen && (
//                       <motion.div
//                         initial={{ opacity: 0, x: 20 }}
//                         animate={{ opacity: 1, x: 0 }}
//                         exit={{ opacity: 0, x: 20 }}
//                         transition={{ duration: 0.2 }}
//                         className="absolute right-0 mt-2 w-72 bg-gradient-to-r from-teal-50 to-teal-100 text-gray-800 rounded-sm shadow-lg overflow-hidden z-50"
//                       >
//                         <div>
//                           {filteredQuickLinks.map((link, index) => (
//                             <div
//                               key={index}
//                               className="p-2 hover:bg-teal-100 transition-colors"
//                             >
//                               <NavLink
//                                 to={link.path}
//                                 onClick={() => setNotificationOpen(false)}
//                                 className="flex items-center justify-between"
//                               >
//                                 <span className="flex items-center gap-2">
//                                   <span className={`p-1 rounded ${link.color}`}>
//                                     {link.icon}
//                                   </span>
//                                   <span className="font-medium italic">
//                                     {link.title}
//                                   </span>
//                                 </span>
//                                 {link.count > 0 && (
//                                   <span className="bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
//                                     {formatNotificationCount(link.count)}
//                                   </span>
//                                 )}
//                               </NavLink>
//                             </div>
//                           ))}
//                         </div>
//                       </motion.div>
//                     )}
//                   </AnimatePresence>
//                 </div>
//               )}

//               {/* User Profile */}
//               {isLoading ? (
//                 <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
//                   <motion.div
//                     animate={{ rotate: 360 }}
//                     transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
//                     className="rounded-full h-6 w-6 border-t-2 border-b-2 border-teal-600"
//                   />
//                 </div>
//               ) : (
//                 <img
//                   src={profileImage || getImageSrc()}
//                   alt={profileInitials}
//                   // alt={`${user?.first_name}'s profile`}
//                   className="w-8 h-8 rounded-full object-cover border-2 border-white"
//                   onError={(e) => {
//                     e.target.onerror = null;
//                     e.target.src = avatar;
//                   }}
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
//           transition={{ type: 'tween', ease: 'easeInOut' }}
//           className="fixed top-0 left-0 h-screen w-[18.2rem] bg-gradient-to-br from-teal-900 to-gray-950 text-white shadow-lg z-50 flex flex-col"
//           aria-modal="true"
//           role="dialog"
//         >
//           <div className="p-4 flex justify-between items-center border-b border-teal-300">
//             <p className="text-lg font-semibold">Smart Mentoring System</p>
//             <button
//               onClick={closeMenu}
//               className="text-white hover:bg-teal-900 transition-colors rounded p-0.5 md:p-1"
//               aria-label="Close menu"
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

//           {/* Logout button at the bottom */}
//           <div className="hidden md:block mt-auto p-4 border-t border-teal-700">
//             <button
//               onClick={handleLogout}
//               className="flex items-center justify-center gap-2 w-full p-2 bg-gradient-to-b from-teal-900 to-gray-950 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-colors"
//             >
//               <MdLogout className="text-lg" /> Logout
//             </button>
//           </div>
//         </motion.div>
//       )}
//     </nav>
//   );
// };

// export default Navbar;
