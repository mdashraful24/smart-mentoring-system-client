import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { GiCheckMark } from "react-icons/gi";

// Modal Dropdown List
// After Modify
const DropdownList = ({ items, isVisible, onSelect, selectedValue, onClose, title, highlightItem }) => {
    // Function to determine if an item should be highlighted
    const isHighlighted = (item) => highlightItem && item === highlightItem;

    // Sort items to show selected value first when dropdown is visible
    const sortedItems = isVisible && selectedValue
        ? [selectedValue, ...items.filter(item => item !== selectedValue)]
        : items;

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ type: "spring", damping: 20, stiffness: 300 }}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/30 backdrop-blur-sm rounded-2xl"
                    onClick={onClose}
                >
                    <motion.div
                        className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full max-h-[40vh] flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ y: 20 }}
                        animate={{ y: 0 }}
                        exit={{ y: 20 }}
                    >
                        <div className="sticky top-0 bg-white px-4 py-2 border-b flex justify-between items-center z-10 rounded-t-lg">
                            <h3 className="font-medium">{title}</h3>
                            <button
                                onClick={onClose}
                                className="p-1 rounded-full hover:bg-gray-100"
                            >
                                <FiX className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="overflow-y-auto flex-1">
                            <div className="p-2">
                                {sortedItems.map((item, index) => (
                                    <motion.div
                                        key={item}
                                        onClick={() => {
                                            onSelect(item);
                                            onClose();
                                        }}
                                        className={`px-6 py-2 cursor-pointer transition-all duration-200 flex items-center rounded-lg mx-2 my-1
                                        ${selectedValue === item
                                                ? "bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-800 font-bold"
                                                : isHighlighted(item)
                                                    ? "bg-amber-50/80 text-amber-800 font-medium"
                                                    : "hover:bg-teal-50/80 hover:font-semibold"
                                            }`}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                    >
                                        <span className="flex-grow">{item}</span>
                                        {selectedValue === item && (
                                            <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                <GiCheckMark className="h-4 w-4 text-teal-600" />
                                            </span>
                                        )}
                                        {isHighlighted(item) && !(selectedValue === item) && (
                                            <span className="bg-amber-100/80 px-2 py-1 rounded-full text-xs text-amber-800">
                                                Current
                                            </span>
                                        )}
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                        <div className="sticky bottom-0 bg-gradient-to-t from-white to-white/80 p-2 border-t text-center rounded-b-lg">
                            <p className="text-xs">{items.length} options available</p>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default DropdownList;