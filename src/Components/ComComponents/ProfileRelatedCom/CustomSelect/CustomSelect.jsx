import { useEffect, useRef, useState } from "react";
import { FiChevronDown } from "react-icons/fi";

const CustomSelect = ({ options, value, onChange, icon: Icon, className = '', error }) => {
    const [isOpen, setIsOpen] = useState(false);
    const selectRef = useRef(null);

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

    return (
        <div ref={selectRef} className={`relative ${className}`}>
            <button
                type="button"
                className={`w-full py-1 border-b-2 flex items-center justify-between ${error ? 'border-red-500' : 'border-gray-400'} focus:border-teal-500 focus:outline-none`}
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className="flex items-center">
                    {Icon && <Icon className="text-gray-400 mr-2" />}
                    {value}
                </div>
                <FiChevronDown className={`transition-transform ${isOpen ? 'transform rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg">
                    <ul className="max-h-60 overflow-auto rounded-md">
                        {options.map((option) => (
                            <li
                                key={option.value}
                                className={`px-3 py-2 cursor-pointer hover:bg-teal-50 ${value === option.value ? 'bg-teal-100 text-teal-800' : 'text-gray-700'}`}
                                onClick={() => handleSelect(option.value)}
                            >
                                {option.label}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default CustomSelect;