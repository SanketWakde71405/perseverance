import React from "react";
import { LogOut } from "lucide-react";
import { useNavigate } from "react-router";
import Logo from "../assets/images/appLogo.svg";

const Header = () => {
  const navigate = useNavigate();

  const handleProfileClick = () => {
    navigate("/profile");
  };

  return (
    <header className="bg-white shadow-sm border-b border-neutral-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-6">
            <img src={Logo} alt="App Logo" className="w-full h-10" />
          </div>
          <div className="flex items-center space-x-4">
            <button className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium flex items-center space-x-2">
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
            <button
              onClick={handleProfileClick}
              className="w-8 h-8 bg-orange-400 rounded-full hover:ring-2 hover:ring-blue-500 transition-all cursor-pointer"
            >
              <img
                src="https://avatar.iran.liara.run/public/37"
                className="w-8 h-8 rounded-full"
                alt="Profile"
              />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
