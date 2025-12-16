import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

// Enhanced Custom DatePicker Component
const CustomDatePicker = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(() => {
    if (value) {
      const parsed = new Date(value);
      return isNaN(parsed) ? new Date() : parsed;
    }
    return new Date();
  });
  const [showYearSelector, setShowYearSelector] = useState(false);
  const [showMonthSelector, setShowMonthSelector] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const datePickerRef = useRef(null);
  const monthButtonRef = useRef(null);
  const yearButtonRef = useRef(null);

  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        datePickerRef.current &&
        !datePickerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setShowYearSelector(false);
        setShowMonthSelector(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const calculateDropdownPosition = (buttonRef) => {
    if (!buttonRef.current) return { top: 0, left: 0 };

    const rect = buttonRef.current.getBoundingClientRect();
    return {
      top: rect.bottom + window.scrollY + 4,
      left: rect.left + window.scrollX,
    };
  };

  const formatDate = (date) => {
    const options = {
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    return date.toLocaleDateString("en-US", options);
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const handleDateSelect = (date) => {
    setSelectedDate(date);
    onChange(formatDate(date));
    setIsOpen(false);
    setShowYearSelector(false);
    setShowMonthSelector(false);
  };

  const navigateMonth = (direction) => {
    setCurrentMonth((prev) => {
      const newMonth = new Date(prev);
      newMonth.setMonth(prev.getMonth() + direction);
      return newMonth;
    });
  };

  const handleYearChange = (year) => {
    setCurrentMonth((prev) => {
      const newMonth = new Date(prev);
      newMonth.setFullYear(year);
      return newMonth;
    });
    setShowYearSelector(false);
  };

  const handleMonthChange = (monthIndex) => {
    setCurrentMonth((prev) => {
      const newMonth = new Date(prev);
      newMonth.setMonth(monthIndex);
      return newMonth;
    });
    setShowMonthSelector(false);
  };

  const handleMonthSelectorToggle = (e) => {
    e.stopPropagation();
    setShowYearSelector(false);
    if (!showMonthSelector) {
      setDropdownPosition(calculateDropdownPosition(monthButtonRef));
    }
    setShowMonthSelector(!showMonthSelector);
  };

  const handleYearSelectorToggle = (e) => {
    e.stopPropagation();
    setShowMonthSelector(false);
    if (!showYearSelector) {
      setDropdownPosition(calculateDropdownPosition(yearButtonRef));
    }
    setShowYearSelector(!showYearSelector);
  };

  const isToday = (date) => {
    const today = new Date();
    return date && date.toDateString() === today.toDateString();
  };

  const isSelected = (date) => {
    return (
      date &&
      selectedDate &&
      date.toDateString() === selectedDate.toDateString()
    );
  };

  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const startYear = currentYear - 50;
    const endYear = currentYear + 50;
    const years = [];

    for (let year = startYear; year <= endYear; year++) {
      years.push(year);
    }
    return years;
  };

  const days = getDaysInMonth(currentMonth);

  // Month selector dropdown rendered via portal
  const MonthSelector = () => {
    if (!showMonthSelector) return null;

    return createPortal(
      <div
        className="fixed bg-white border border-gray-200 rounded-lg shadow-lg w-40 max-h-60 overflow-y-auto"
        style={{
          top: dropdownPosition.top,
          left: dropdownPosition.left,
          zIndex: 9999,
        }}
      >
        {months.map((month, index) => (
          <button
            key={month}
            onClick={(e) => {
              e.stopPropagation();
              handleMonthChange(index);
            }}
            className={`w-full px-3 py-2 text-left hover:bg-gray-100 transition-colors border-b border-gray-100 last:border-b-0 ${
              currentMonth.getMonth() === index
                ? "bg-teal-50 text-teal-700"
                : "text-gray-700"
            }`}
          >
            {month}
          </button>
        ))}
      </div>,
      document.body
    );
  };

  // Year selector dropdown rendered via portal
  const YearSelector = () => {
    if (!showYearSelector) return null;

    return createPortal(
      <div
        className="fixed bg-white border border-gray-200 rounded-lg shadow-lg w-24 max-h-60 overflow-y-auto"
        style={{
          top: dropdownPosition.top,
          left: dropdownPosition.left,
          zIndex: 9999,
        }}
      >
        {generateYearOptions().map((year) => (
          <button
            key={year}
            onClick={(e) => {
              e.stopPropagation();
              handleYearChange(year);
            }}
            className={`w-full px-3 py-2 text-center hover:bg-gray-100 transition-colors border-b border-gray-100 last:border-b-0 ${
              currentMonth.getFullYear() === year
                ? "bg-teal-50 text-teal-700"
                : "text-gray-700"
            }`}
          >
            {year}
          </button>
        ))}
      </div>,
      document.body
    );
  };

  return (
    <div className="relative" ref={datePickerRef} style={{ zIndex: 1 }}>
      <div
        className={`w-full px-3 py-2 border rounded-lg bg-white cursor-pointer transition-all duration-200 ${
          isOpen
            ? "border-teal-500 ring-2 ring-teal-500 ring-opacity-20 shadow-md"
            : "border-gray-300 hover:border-gray-400"
        }`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center justify-between">
          <span className="text-gray-900">
            {value || formatDate(new Date())}
          </span>
          <Calendar className="w-4 h-4 text-gray-400" />
        </div>
      </div>

      {isOpen && (
        <div
          className="absolute mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden animate-in fade-in-0 zoom-in-95 duration-100 w-80"
          style={{ zIndex: 9998 }}
        >
          {/* Calendar Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <button
              onClick={() => navigateMonth(-1)}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors"
              disabled={showYearSelector || showMonthSelector}
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>

            <div className="flex items-center space-x-2">
              {/* Month Selector Button */}
              <button
                ref={monthButtonRef}
                onClick={handleMonthSelectorToggle}
                className="flex items-center space-x-1 px-2 py-1 hover:bg-gray-100 rounded transition-colors"
              >
                <span className="text-lg font-semibold text-gray-900">
                  {months[currentMonth.getMonth()]}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-gray-600 transition-transform ${showMonthSelector ? "rotate-180" : ""}`}
                />
              </button>

              {/* Year Selector Button */}
              <button
                ref={yearButtonRef}
                onClick={handleYearSelectorToggle}
                className="flex items-center space-x-1 px-2 py-1 hover:bg-gray-100 rounded transition-colors"
              >
                <span className="text-lg font-semibold text-gray-900">
                  {currentMonth.getFullYear()}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-gray-600 transition-transform ${showYearSelector ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            <button
              onClick={() => navigateMonth(1)}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors"
              disabled={showYearSelector || showMonthSelector}
            >
              <ChevronRight className="w-5 h-5 text-gray-600" />
            </button>
          </div>

          {/* Calendar Grid - Hidden when selectors are open */}
          {!showYearSelector && !showMonthSelector && (
            <div className="p-4">
              {/* Week day headers */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {weekDays.map((day) => (
                  <div
                    key={day}
                    className="text-center text-xs font-medium text-gray-500 py-2"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar days */}
              <div className="grid grid-cols-7 gap-1">
                {days.map((day, index) => (
                  <div key={index} className="text-center">
                    {day ? (
                      <button
                        onClick={() => handleDateSelect(day)}
                        className={`w-8 h-8 text-sm rounded-full transition-all duration-150 ${
                          isSelected(day)
                            ? "bg-teal-600 text-white"
                            : isToday(day)
                              ? "bg-teal-100 text-teal-700 font-medium"
                              : "hover:bg-gray-100 text-gray-700"
                        }`}
                      >
                        {day.getDate()}
                      </button>
                    ) : (
                      <div className="w-8 h-8"></div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick select options - Hidden when selectors are open */}
          {!showYearSelector && !showMonthSelector && (
            <div className="border-t border-gray-100 p-3 bg-gray-50">
              <div className="flex gap-2">
                <button
                  onClick={() => handleDateSelect(new Date())}
                  className="px-3 py-1 text-xs bg-teal-100 text-teal-700 rounded-full hover:bg-teal-200 transition-colors"
                >
                  Today
                </button>
                <button
                  onClick={() => {
                    const tomorrow = new Date();
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    handleDateSelect(tomorrow);
                  }}
                  className="px-3 py-1 text-xs bg-gray-200 text-gray-700 rounded-full hover:bg-gray-300 transition-colors"
                >
                  Tomorrow
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Month and Year Selectors rendered via Portal */}
      <MonthSelector />
      <YearSelector />
    </div>
  );
};

export default CustomDatePicker;
