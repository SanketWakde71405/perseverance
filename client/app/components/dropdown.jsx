import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Package, Check } from "lucide-react";

const CustomDropdown = ({
  value,
  onChange,
  options,
  placeholder = "Select an option",
  className = "",
  searchable = true,
  searchPlaceholder = "Search options...",
  showCount = true,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  // Handle both array of strings and array of objects
  const normalizedOptions = options.map((option) => {
    if (typeof option === "string") {
      return { value: option, label: option };
    }
    return option;
  });

  const filteredOptions = normalizedOptions.filter((option) =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (option) => {
    onChange(option.value);
    setIsOpen(false);
    setSearchTerm("");
  };

  const handleInputClick = () => {
    if (disabled) return;
    setIsOpen(!isOpen);
    if (!isOpen && searchable) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  // Find the selected option for display
  const selectedOption = normalizedOptions.find(
    (option) => option.value === value
  );
  const displayValue = selectedOption ? selectedOption.label : "";

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <div
        className={`w-full px-3 py-2 border rounded-lg bg-white cursor-pointer transition-all duration-200 ${
          disabled
            ? "bg-gray-50 cursor-not-allowed border-gray-200"
            : isOpen
              ? "border-teal-500 ring-2 ring-teal-500 ring-opacity-20 shadow-md"
              : "border-gray-300 hover:border-gray-400"
        }`}
        onClick={handleInputClick}
      >
        <div className="flex items-center justify-between">
          <span
            className={`${displayValue ? "text-gray-900" : "text-gray-500"} ${disabled ? "text-gray-400" : ""}`}
          >
            {displayValue || placeholder}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>

      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden animate-in fade-in-0 zoom-in-95 duration-100">
          {searchable && (
            <div className="p-2 border-b border-gray-100">
              <input
                ref={inputRef}
                type="text"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
              />
            </div>
          )}
          <div className="max-h-60 overflow-y-auto">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, index) => (
                <div
                  key={option.value || index}
                  className={`px-3 py-2 text-sm cursor-pointer transition-colors duration-150 flex items-center justify-between hover:bg-teal-50 hover:text-teal-700 ${
                    value === option.value
                      ? "bg-teal-50 text-teal-700"
                      : "text-gray-700"
                  }`}
                  onClick={() => handleSelect(option)}
                >
                  <span>{option.label}</span>
                  {value === option.value && (
                    <Check className="w-4 h-4 text-teal-600" />
                  )}
                </div>
              ))
            ) : (
              <div className="px-3 py-8 text-center text-gray-500 text-sm">
                <Package className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                No options found
              </div>
            )}
          </div>
          {filteredOptions.length > 0 && showCount && (
            <div className="px-3 py-2 bg-gray-50 border-t border-gray-100">
              <p className="text-xs text-gray-500 text-center">
                {filteredOptions.length} option
                {filteredOptions.length !== 1 ? "s" : ""} available
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CustomDropdown;
