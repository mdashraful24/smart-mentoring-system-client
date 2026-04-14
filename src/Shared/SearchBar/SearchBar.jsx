import { useState, forwardRef } from 'react';
import { Search } from 'lucide-react';

const SearchBar = forwardRef(({
    value,
    onChange,
    onFocus,
    onBlur,
    placeholder = "Search...",
    className = "",
    inputClassName = "",
    iconClassName = "",
    width = "w-64",
    focusWidth = "w-full md:w-80",
    isFocused: externalIsFocused,
    onFocusChange,
    autoComplete = "off",
    disabled = false
}, ref) => {
    const [internalIsFocused, setInternalIsFocused] = useState(false);
    const isFocused = externalIsFocused !== undefined ? externalIsFocused : internalIsFocused;

    const handleFocus = (e) => {
        if (!externalIsFocused) {
            setInternalIsFocused(true);
        }
        onFocus?.(e);
        onFocusChange?.(true);
    };

    const handleBlur = (e) => {
        if (!externalIsFocused) {
            setInternalIsFocused(false);
        }
        onBlur?.(e);
        onFocusChange?.(false);
    };

    return (
        <div className={`relative transition-all duration-300 ${isFocused ? focusWidth : width} ${className}`}>
            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600 ${iconClassName}`} />
            <input
                ref={ref}
                type="text"
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
                disabled={disabled}
                autoComplete={autoComplete}
                className={`w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-500 rounded-xl placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600 ${inputClassName}`}
            />
        </div>
    );
});

SearchBar.displayName = 'SearchBar';

export default SearchBar;
