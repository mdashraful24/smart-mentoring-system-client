import { NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import useNotifications from "../../Hooks/useNotifications";
import { Bell } from "react-feather";

const Notification = () => {
    const {
        user,
        notificationRef,
        notificationOpen,
        notificationHovered,
        filteredQuickLinks,
        totalNotifications,
        formatNotificationCount,
        toggleNotificationsClick,
        handleNotificationHover,
        handleNotificationLeave,
    } = useNotifications();

    // Filter links that have notifications (count > 0)
    const availableNotifications = filteredQuickLinks.filter(link => link.count > 0);
    const hasNotifications = availableNotifications.length > 0;

    if (!user || filteredQuickLinks.length === 0) return null;

    return (
        <div className="relative" ref={notificationRef}>
            {/* Bell Icon */}
            <button
                onClick={toggleNotificationsClick}
                className={`relative p-1.5 rounded-full transition-colors ${notificationOpen
                        ? 'bg-teal-800 text-white'
                        : 'hover:bg-teal-700'
                    }`}
                aria-label="Notifications"
                aria-expanded={notificationOpen}
                title="Notification Bell"
            >
                <Bell />

                {totalNotifications > 0 && (
                    <div className="absolute -top-1 -right-0.5 flex items-center justify-center">
                        {/* ping animation */}
                        <span className="absolute w-5 h-5 bg-red-600 rounded-full opacity-70 animate-ping"></span>

                        {/* badge count */}
                        <span className="relative bg-red-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                            {formatNotificationCount(totalNotifications)}
                        </span>
                    </div>
                )}
            </button>

            {/* Dropdown */}
            <AnimatePresence>
                {notificationOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{
                            duration: notificationHovered ? 0.2 : 0.3,
                            ease: notificationHovered ? "easeOut" : "easeInOut",
                        }}
                        className="absolute right-0 mt-2 w-72 bg-gradient-to-r from-teal-50 to-teal-100 text-black border border-teal-300 rounded-lg customized-shadow overflow-hidden z-50"
                        onMouseEnter={handleNotificationHover}
                        onMouseLeave={handleNotificationLeave}
                    >
                        <div>
                            {hasNotifications ? (
                                // Show only available notifications
                                availableNotifications.map((link, index) => (
                                    <NavLink
                                        key={index}
                                        to={link.path}
                                        onClick={toggleNotificationsClick}
                                        className="flex items-center justify-between p-2 hover:bg-teal-100 transition-colors"
                                    >
                                        <span className="flex items-center gap-2">
                                            <span className={`p-1 rounded ${link.color}`}>
                                                {link.icon}
                                            </span>
                                            <span className="font-medium italic">{link.title}</span>
                                        </span>
                                        <span className="bg-red-600 text-white text-sm rounded-full h-5 w-5 flex items-center justify-center">
                                            {formatNotificationCount(link.count)}
                                        </span>
                                    </NavLink>
                                ))
                            ) : (
                                // Show message
                                <div className="p-4 text-center">
                                    <p className="font-medium">No notifications</p>
                                    <p className="text-sm mt-1">You're all caught up!</p>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Notification;
