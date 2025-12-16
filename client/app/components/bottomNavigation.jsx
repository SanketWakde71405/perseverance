import React from "react";
import { Home, Package, Truck, CreditCard } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

const BottomNavigation = ({ activeTab }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // Determine active tab based on current route if not explicitly passed
  const getCurrentActiveTab = () => {
    if (activeTab) return activeTab;

    const path = location.pathname;
    if (path === "/" || path === "/dashboard") return "home";
    if (path === "/products" || path === "/product-management")
      return "products";
    if (path === "/suppliers") return "suppliers";
    if (path === "/transactions") return "transactions";
    return "home";
  };

  const currentActiveTab = getCurrentActiveTab();

  const handleNavigation = (tab) => {
    switch (tab) {
      case "home":
        navigate("/dashboard");
        break;
      case "products":
        navigate("/products");
        break;
      case "suppliers":
        navigate("/suppliers");
        break;
      case "transactions":
        navigate("/transactions");
        break;
      default:
        navigate("/");
    }
  };

  return (
    <div className="fixed bottom-4 z-500 left-1/2 transform -translate-x-1/2">
      <div className="bg-teal-800 rounded-full px-8 py-4 flex items-center space-x-8">
        <button
          onClick={() => handleNavigation("home")}
          className="p-1 rounded-full hover:bg-teal-700 transition-colors"
        >
          <Home
            className={`w-6 h-6 text-white ${
              currentActiveTab === "home" ? "" : "opacity-60"
            }`}
          />
        </button>
        <button
          onClick={() => handleNavigation("products")}
          className="p-1 rounded-full hover:bg-teal-700 transition-colors"
        >
          <Package
            className={`w-6 h-6 text-white ${
              currentActiveTab === "products" ? "" : "opacity-60"
            }`}
          />
        </button>
        <button
          onClick={() => handleNavigation("suppliers")}
          className="p-1 rounded-full hover:bg-teal-700 transition-colors"
        >
          <Truck
            className={`w-6 h-6 text-white ${
              currentActiveTab === "suppliers" ? "" : "opacity-60"
            }`}
          />
        </button>
        <button
          onClick={() => handleNavigation("transactions")}
          className="p-1 rounded-full hover:bg-teal-700 transition-colors"
        >
          <CreditCard
            className={`w-6 h-6 text-white ${
              currentActiveTab === "transactions" ? "" : "opacity-60"
            }`}
          />
        </button>
      </div>
    </div>
  );
};

export default BottomNavigation;
