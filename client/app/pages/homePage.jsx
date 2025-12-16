import React, { useState } from "react";
import {
  Check,
  Box,
  BarChart3,
  Smartphone,
  Lock,
  Mail,
  User,
  Building,
} from "lucide-react";
import LogoIcon from "../assets/images/logo.svg";
import { useNavigate } from "react-router-dom";

// Landing Page Component
const InventoryLanding = () => {
  const [hoveredCard, setHoveredCard] = useState(null);
  const navigate = useNavigate();
  const features = [
    {
      icon: <Box className="w-6 h-6 text-teal-600" />,
      title: "Real-time tracking",
      description:
        "Monitor your inventory levels in real-time. Get instant updates when stock is low.",
    },
    {
      icon: <BarChart3 className="w-6 h-6 text-teal-600" />,
      title: "Smart analytics",
      description:
        "Make data-driven decisions with powerful insights and reporting tools.",
    },
    {
      icon: <Smartphone className="w-6 h-6 text-teal-600" />,
      title: "Mobile friendly",
      description:
        "Manage your inventory on the go with our mobile-optimized platform.",
    },
  ];

  const plans = [
    {
      name: "Starter",
      price: "$29",
      period: "per month",
      features: ["Up to 1,000 items", "2 team members", "Basic analytics"],
      tag: "Basic",
    },
    {
      name: "Professional",
      price: "$79",
      period: "per month",
      features: ["Unlimited items", "5 team members", "Advanced analytics"],
      tag: "Popular",
    },
  ];

  const testimonials = [
    {
      name: "Sarah Thompson",
      business: "Retail Store Owner",
      initial: "S",
      image:
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
      text: "This platform has transformed how I manage my store's inventory. The real-time tracking is a game-changer!",
    },
    {
      name: "Michael Chen",
      business: "Boutique Manager",
      initial: "M",
      image:
        "https://img.freepik.com/free-photo/portrait-handsome-young-man-with-arms-crossed-holding-white-headphone-around-his-neck_23-2148096439.jpg?ga=GA1.1.1784151244.1755864042&semt=ais_hybrid&w=740&q=80",
      text: "Easy to use and incredibly reliable. The mobile app lets me check stock levels even when I'm away from the office.",
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-2">
              <img className="w-10" src={LogoIcon} alt="Inventra" />
            </div>
            <nav className="hidden md:flex space-x-8">
              <a
                href="#"
                className="text-teal-600 hover:bg-teal-700 hover:text-white rounded-full px-4 py-2 font-medium"
              >
                Product
              </a>
              <a
                href="#"
                className="text-teal-600 hover:bg-teal-700 hover:text-white rounded-full px-4 py-2 font-medium"
              >
                Features
              </a>
              <a
                href="#"
                className="text-teal-600 hover:bg-teal-700 hover:text-white rounded-full px-4 py-2 font-medium"
              >
                About
              </a>
              <a
                href="#"
                className="text-teal-600 hover:bg-teal-700 hover:text-white rounded-full px-4 py-2 font-medium"
              >
                Pricing
              </a>
              <a
                href="#"
                className="text-teal-600 hover:bg-teal-700 hover:text-white rounded-full px-4 py-2 font-medium"
              >
                Help
              </a>
              <button
                onClick={() => navigate("/loginSignupForm?mode=login")}
                className="text-teal-600 hover:bg-teal-700 hover:text-white rounded-full px-4 py-2 font-medium"
              >
                Login
              </button>
            </nav>
            <button
              onClick={() => navigate("/loginSignupForm?mode=signup")}
              className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors"
            >
              Signup
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        className="relative min-h-screen px-4 sm:px-6 lg:px-8 bg-cover bg-center flex items-center"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.5), rgba(255,255,255,0.5)), url("https://images.unsplash.com/photo-1644079446600-219068676743?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D")',
          backgroundSize: "cover",
        }}
      >
        <div className="flex justify-center items-center flex-col max-w-4xl mx-auto text-center">
          <h1
            className="text-4xl md:text-6xl font-bold text-transparent bg-clip-text mb-6"
            style={{
              backgroundImage:
                'url("https://images.unsplash.com/photo-1587293852726-70cdb56c2866?q=80&w=1172&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D")',
              backgroundSize: "cover",
              backgroundPosition: "center",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              WebkitTextStroke: "1px #000000",
            }}
          >
            SIMPLIFY YOUR INVENTORY
            <br />
            <span className="font-bold">MANAGEMENT</span>
          </h1>
          <p className="text-xl text-gray-700 font-medium mb-8 max-w-2xl mx-auto">
            Empower your small business with our easy-to-use inventory
            management solution. Track stock, manage orders, and grow your
            business with confidence.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="bg-teal-600 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-teal-700 transition-colors">
              Start Free Trial
            </button>
            <button className="text-teal-600 px-8 py-3 rounded-lg text-lg font-semibold hover:bg-teal-50 transition-colors">
              See How it works
            </button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white p-6 rounded-lg shadow-sm text-center"
              >
                <div className="flex w-10 h-10 items-center rounded-full bg-teal-600/30 p-2 justify-center mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3 md:text-start">
                  {feature.title}
                </h3>
                <p className="text-gray-600 md:text-start">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Pricing Plans
            </h2>
            <p className="text-gray-600">
              Choose the perfect plan for your business
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {plans.map((plan, index) => (
              <div
                key={index}
                className={`relative p-8 rounded-lg transition-all duration-300 cursor-pointer ${
                  hoveredCard === index
                    ? "bg-teal-100 border-2 border-teal-200 shadow-lg transform scale-105 min-h-96"
                    : "bg-white border border-gray-200 shadow-sm hover:shadow-md min-h-80"
                }`}
                onMouseEnter={() => setHoveredCard(index)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                <div className="flex flex-col md:flex-row md:items-start">
                  <div className="flex-1 text-center md:text-left">
                    <div
                      className={`mb-4 md:mb-0 md:mr-6 flex justify-center md:justify-start transition-opacity duration-300 ${
                        hoveredCard === index ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      <span className="px-4 py-1 rounded-full text-sm font-medium bg-teal-600 text-white">
                        {plan.tag}
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {plan.name}
                    </h3>
                    <div className="mb-4">
                      <span className="text-4xl font-bold text-gray-900">
                        {plan.price}
                      </span>
                      <span className="text-gray-600 ml-1">{plan.period}</span>
                    </div>
                    <button
                      onClick={() => navigateTo("auth", "signup")}
                      className={`w-full md:w-auto py-3 px-6 rounded-lg font-semibold transition-colors mb-6
                        ${hoveredCard === index ? "bg-teal-600 text-white" : "bg-teal-600/30 text-teal-600"}
                        `}
                    >
                      Start free trial
                    </button>
                    <ul className="space-y-3">
                      {plan.features.map((feature, featureIndex) => (
                        <li
                          key={featureIndex}
                          className="flex items-center justify-center md:justify-start"
                        >
                          <div className="p-2 rounded-full items-center bg-teal-600/30 justify-center">
                            <Check className="w-5 h-5 text-teal-600" />
                          </div>
                          <span className="text-gray-700 pl-2">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              What our customers say
            </h2>
            <p className="text-gray-600">
              Join thousands of satisfied business owners
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex items-center mb-4">
                  <div className="w-15 h-15 bg-teal-100 rounded-full flex items-center justify-center mr-3 overflow-hidden">
                    <img
                      className="w-full h-full object-cover"
                      src={testimonial.image}
                      alt={testimonial.name.charAt(0)}
                    />
                  </div>
                  <div className="flex flex-col">
                    <h4 className="font-semibold text-gray-900">
                      {testimonial.name}
                    </h4>
                    <span className="text-zinc-500">
                      {testimonial.business}
                    </span>
                  </div>
                </div>
                <p className="text-gray-600 italic">"{testimonial.text}"</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-teal-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl p-8 text-center">
            <h2 className="text-3xl font-bold text-teal-600 mb-4">
              READY TO GET STARTED?
            </h2>
            <p className="text-gray-700 mb-8 text-lg">
              Join thousands of businesses already managing their
              <br />
              inventory smarter
            </p>
            <button
              onClick={() => navigateTo("auth", "signup")}
              className="bg-teal-600 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-teal-700 transition-colors"
            >
              Start your free trial
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white py-8 border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <img className="w-10" src={LogoIcon} alt="Inventra" />
              <span className="text-2xl font-semibold">Inventra</span>
            </div>
            <div className="flex justify-center space-x-6 mb-4 text-gray-600">
              <a href="#" className="hover:text-gray-900">
                About
              </a>
              <a href="#" className="hover:text-gray-900">
                Contact
              </a>
              <a href="#" className="hover:text-gray-900">
                Privacy
              </a>
              <a href="#" className="hover:text-gray-900">
                Terms
              </a>
            </div>
            <p className="text-gray-600 text-sm">
              © 2025 Inventra. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default InventoryLanding;
