import { useEffect, useRef, useState } from "react";
import { BiSolidSelectMultiple } from "react-icons/bi";
import { FiChevronDown } from "react-icons/fi";
import { GiCheckMark } from "react-icons/gi";
import { motion, AnimatePresence } from "framer-motion";

const CustomSelect = ({ options, value, onChange, icon: Icon, className = '', error, id, label }) => {
    const [isOpen, setIsOpen] = useState(false);
    const selectRef = useRef(null);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (selectRef.current && !selectRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleSelect = (option) => {
        onChange(option);
        setIsOpen(false);
    };

    const selectedOption = options.find(opt => opt.value === value);

    return (
        <div className="w-full">
            {label && (
                <label
                    htmlFor={id}
                    className="block font-medium mb-1"
                >
                    {label}
                </label>
            )}
            <div ref={selectRef} className={`relative ${className}`}>
                <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                    <BiSolidSelectMultiple className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                </div>

                {/* Hidden select for form submission and accessibility */}
                <select
                    id={id}
                    name={id}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                    autoComplete="off"
                >
                    <option value="">Select an option</option>
                    {options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>

                <button
                    type="button"
                    className={`w-full flex justify-between items-center pl-14 pr-2 py-3 bg-white rounded-lg focus:border-b focus:border-teal-500 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-shadow duration-300 text-left ${error ? 'border-red-500' : ''}`}
                    onClick={() => setIsOpen(!isOpen)}
                    aria-expanded={isOpen}
                    aria-haspopup="listbox"
                    aria-labelledby={label ? id : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                >
                    <div className="flex items-center">
                        {Icon && <Icon className="text-gray-400 mr-2" />}
                        <span className={!value ? 'text-gray-500' : ''}>
                            {selectedOption?.label || "Select an option"}
                        </span>
                    </div>
                    <FiChevronDown className={`h-6 w-6 transition-transform text-gray-600 ${isOpen ? 'transform rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2, ease: "easeOut" }}
                            className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-teal-400 max-h-52 overflow-auto ${isMobile ? 'mt-1 top-full' : 'bottom-full mb-2'
                                }`}
                            role="listbox"
                            aria-labelledby={label ? id : undefined}
                        >
                            {options.map((option) => (
                                <div
                                    key={option.value}
                                    className={`px-3 py-2 cursor-pointer hover:bg-teal-50 ${value === option.value ? 'bg-teal-100 text-teal-800' : 'text-gray-700'}`}
                                    onClick={() => handleSelect(option.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            handleSelect(option.value);
                                        }
                                    }}
                                    role="option"
                                    aria-selected={value === option.value}
                                    tabIndex={0}
                                >
                                    <div className="flex justify-between items-center">
                                        <span>
                                            {option.label}
                                        </span>
                                        {value === option.value && (
                                            <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                <GiCheckMark className="h-4 w-4 text-teal-600" />
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
            {error && (
                <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
                    {error}
                </p>
            )}
        </div>
    );
};

export default CustomSelect;
