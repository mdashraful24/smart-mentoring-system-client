import { useState, useEffect, useRef } from 'react';
import { FaChalkboardTeacher, FaChevronDown, FaChevronUp, FaUserGraduate, FaUserShield } from 'react-icons/fa';
import { IoStatsChart } from "react-icons/io5";
import { motion, AnimatePresence } from "framer-motion";

const SummaryDropdown = ({ allStudents, activeTab }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    const summaryItems = [
        {
            title: "Total Assigned Students:",
            count: allStudents.length,
            icon: <FaUserShield className="mr-3" />
        },
        // {
        //     title: "Total Mentoring Students:",
        //     count: allStudents.length,
        //     icon: <FaChalkboardTeacher className="mr-3" />
        // },
        {
            title: "Total Pass Out / Completed:",
            count: "N/A",
            icon: <FaUserGraduate className="mr-3" />
        }
    ];

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-center items-center p-2 bg-gradient-to-b from-teal-900 to-gray-950 text-white rounded-md shadow"
            >
                <span className="font-medium flex items-center gap-3">
                    {summaryItems.find(item => item.tab === activeTab)?.title || (
                        <>
                            <IoStatsChart className="text-lg" />
                            Summary Stats
                        </>
                    )}
                </span>
                {/* {isOpen ? <FaChevronUp /> : <FaChevronDown />} */}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="absolute z-10 w-full mt-1 bg-gradient-to-r from-teal-100 to-teal-50 rounded-md customized-shadow">
                        {summaryItems.map((item, index) => (
                            <button
                                key={index}
                                onClick={() => {
                                    if (item.action) item.action();
                                    setIsOpen(false);
                                }}
                                className="w-full text-left px-4 py-3 flex justify-between items-center transition-colors cursor-none"
                            >
                                <div className="flex items-center font-medium">
                                    {item.icon}
                                    {item.title}
                                </div>
                                <span className="font-bold">
                                    {item.count}
                                </span>
                            </button>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default SummaryDropdown;
