import { motion } from "framer-motion";
import { FiChevronDown } from "react-icons/fi";

// Custom Dropdown Components with Modal Design
const DropdownButton = ({ isOpen, onClick, selectedValue, placeholder, icon }) => (
    <motion.button
        onClick={onClick}
        whileTap={{ scale: 0.98 }}
        className={`w-full px-4 py-2 md:py-3 text-left rounded-xl transition-all duration-300 flex items-center justify-between bg-white/80 backdrop-blur-sm border border-white/30
            ${isOpen ? "ring-2 ring-teal-400/20 shadow-xl" : "shadow-lg hover:shadow-xl"}`}
        style={{
            boxShadow: isOpen
                ? "0 10px 25px -5px rgba(16, 185, 129, 0.1)"
                : "0 4px 6px -1px rgba(0, 0, 0, 0.2)"
        }}
    >
        <div className="flex items-center">
            <span className="text-teal-600 mr-3 bg-teal-50/50 p-2 rounded-lg backdrop-blur-sm">
                {icon}
            </span>
            <span className={`${selectedValue ? "text-gray-800 font-medium" : "text-gray-500"}`}>
                {selectedValue || placeholder}
            </span>
        </div>
        <motion.span
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.3 }}
            className="text-gray-500"
        >
            <FiChevronDown className="h-6 w-6 text-black" />
        </motion.span>
    </motion.button>
);

export default DropdownButton;