import React, { useState, useEffect } from "react";
import {
  Package,
  Users,
  TrendingUp,
  AlertTriangle,
  Upload,
  FileText,
  CheckCircle,
  Loader2,
  X,
  Download,
  Info,
} from "lucide-react";

// Import services instead of direct API calls
import ProductService from "~/services/productService";
import SupplierService from "~/services/supplierService";
import TransactionService from "~/services/transactionService";
import DashboardService from "~/services/dashboardService";
import ImportService from "~/services/importService";

import {
  downloadCSVSample,
  SETUP_STEPS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  TRANSACTION_TYPES,
} from "../utils/constant";

// Import the reusable components
import {
  AddProductModal,
  AddSupplierModal,
  AddTransactionModal,
  InstructionsModal,
} from "../components/modal";
import BottomNavigation from "../components/bottomNavigation";

const Dashboard = () => {
  // State for data
  const [stats, setStats] = useState({
    totalProducts: 0,
    lowStockItems: 0,
    totalSales: 0,
    activeSuppliers: 0,
  });
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [recentSuppliers, setRecentSuppliers] = useState([]);
  const [salesData, setSalesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFirstTime, setIsFirstTime] = useState(false);

  // Modal states
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);
  const [showAddTransactionModal, setShowAddTransactionModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importType, setImportType] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [importSuccess, setImportSuccess] = useState("");
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);

  // Form states
  const [submitting, setSubmitting] = useState(false);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  // Product form state
  const [productForm, setProductForm] = useState({
    name: "",
    sku: "",
    category: "",
    stockQuantity: "",
    reorderPoint: "",
    price: "",
    description: "",
    image: "",
  });

  // Supplier form state
  const [supplierForm, setSupplierForm] = useState({
    company_name: "",
    contact_person: "",
    email: "",
    phone: "",
    address: "",
    product_ids: [],
  });

  // Transaction form state
  const [transactionForm, setTransactionForm] = useState({
    product_id: "",
    type: TRANSACTION_TYPES.SALE,
    quantity: "",
    unit_price: "",
    transaction_date: new Date().toISOString().split("T")[0],
  });

  const categories = [
    "Electronics",
    "Fashion",
    "Home & Garden",
    "Furniture",
    "Kitchen",
  ];

  // Setup completion tracking
  const [completedSteps, setCompletedSteps] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log("📊 Loading dashboard data...");

      // Use DashboardService to fetch all data
      const dashboardData = await DashboardService.getDashboardStats();

      const productsData = dashboardData.products || [];
      const suppliersData = dashboardData.suppliers || [];
      const transactions = dashboardData.transactions || [];

      console.log("✅ Dashboard data loaded:", {
        products: productsData.length,
        suppliers: suppliersData.length,
        transactions: transactions.length,
      });

      setProducts(productsData);
      setSuppliers(suppliersData);

      const isNew = productsData.length === 0 && suppliersData.length === 0;
      setIsFirstTime(isNew);

      const lowStock = productsData.filter(
        (p) => p.stock_quantity <= p.reorder_point
      );

      const now = new Date();
      const currentMonthTransactions = transactions.filter((t) => {
        const tDate = new Date(t.transaction_date);
        return (
          t.type === TRANSACTION_TYPES.SALE &&
          tDate.getMonth() === now.getMonth() &&
          tDate.getFullYear() === now.getFullYear()
        );
      });

      const totalSales = currentMonthTransactions.reduce(
        (sum, t) => sum + parseFloat(t.total_amount || 0),
        0
      );

      setStats({
        totalProducts: productsData.length,
        lowStockItems: lowStock.length,
        totalSales: totalSales,
        activeSuppliers: suppliersData.length,
      });

      setLowStockProducts(lowStock.slice(0, 5));
      setRecentSuppliers(suppliersData.slice(0, 5));

      const weeksData = processWeeklySales(transactions);
      setSalesData(weeksData);

      const steps = [];
      if (productsData.length > 0) steps.push(SETUP_STEPS.PRODUCTS);
      if (suppliersData.length > 0) steps.push(SETUP_STEPS.SUPPLIERS);
      setCompletedSteps(steps);

      console.log("✅ Dashboard data loaded successfully");
    } catch (err) {
      console.error("❌ Error loading dashboard data:", err);
      setError(err.message || ERROR_MESSAGES.SERVER_ERROR);
    } finally {
      setLoading(false);
    }
  };

  const processWeeklySales = (transactions) => {
    const weeks = [];
    const now = new Date();

    for (let i = 4; i >= 0; i--) {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - (i * 7 + 7));
      const weekEnd = new Date(now);
      weekEnd.setDate(now.getDate() - i * 7);

      const weekSales = transactions
        .filter((t) => {
          const tDate = new Date(t.transaction_date);
          return (
            t.type === TRANSACTION_TYPES.SALE &&
            tDate >= weekStart &&
            tDate <= weekEnd
          );
        })
        .reduce((sum, t) => sum + parseFloat(t.total_amount || 0), 0);

      weeks.push({
        week: `Week ${5 - i}`,
        sales: weekSales,
      });
    }

    return weeks;
  };

  // Product API Functions
  const handleAddProduct = async () => {
    if (
      !productForm.name ||
      !productForm.sku ||
      !productForm.category ||
      !productForm.price ||
      !productForm.stockQuantity ||
      !productForm.reorderPoint
    ) {
      setError(ERROR_MESSAGES.REQUIRED_FIELDS);
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      console.log("📦 Adding product:", productForm.name);

      // Use ProductService instead of direct fetch
      await ProductService.createProduct(productForm);

      console.log("✅", SUCCESS_MESSAGES.PRODUCT_ADDED);

      // Reset form
      setProductForm({
        name: "",
        sku: "",
        category: "",
        stockQuantity: "",
        reorderPoint: "",
        price: "",
        description: "",
        image: "",
      });

      // Close modal
      setShowAddProductModal(false);

      // Show success message briefly
      setError(null);

      // Reload dashboard data
      console.log("🔄 Reloading dashboard after product addition...");
      await loadDashboardData();
    } catch (err) {
      console.error("❌ Error adding product:", err);
      setError(err.message || "Failed to add product. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Supplier API Functions
  const handleAddSupplier = async () => {
    if (
      !supplierForm.company_name ||
      !supplierForm.contact_person ||
      !supplierForm.email
    ) {
      setError(ERROR_MESSAGES.REQUIRED_FIELDS);
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      console.log("👥 Adding supplier:", supplierForm.company_name);

      // Use SupplierService instead of direct fetch
      await SupplierService.createSupplier(supplierForm);

      console.log("✅", SUCCESS_MESSAGES.SUPPLIER_ADDED);

      // Reset form
      setSupplierForm({
        company_name: "",
        contact_person: "",
        email: "",
        phone: "",
        address: "",
        product_ids: [],
      });

      // Close modal
      setShowAddSupplierModal(false);

      // Show success message briefly
      setError(null);

      // Reload dashboard data
      console.log("🔄 Reloading dashboard after supplier addition...");
      await loadDashboardData();
    } catch (err) {
      console.error("❌ Error adding supplier:", err);
      setError(err.message || "Failed to add supplier. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Transaction API Functions
  const handleAddTransaction = async () => {
    if (
      !transactionForm.product_id ||
      !transactionForm.quantity ||
      !transactionForm.unit_price
    ) {
      setError(ERROR_MESSAGES.REQUIRED_FIELDS);
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      console.log(
        "💰 Adding transaction for product:",
        transactionForm.product_id
      );

      // Use TransactionService instead of direct fetch
      await TransactionService.createTransaction(transactionForm);

      console.log("✅ Transaction recorded successfully");

      // Reset form
      setTransactionForm({
        product_id: "",
        type: TRANSACTION_TYPES.SALE,
        quantity: "",
        unit_price: "",
        transaction_date: new Date().toISOString().split("T")[0],
      });

      // Close modal
      setShowAddTransactionModal(false);

      // Show success message briefly
      setError(null);

      // Reload dashboard data
      console.log("🔄 Reloading dashboard after transaction...");
      await loadDashboardData();
    } catch (err) {
      console.error("❌ Error recording transaction:", err);
      setError(
        err.message || "Failed to record transaction. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file && file.type === "text/csv") {
      setSelectedFile(file);
      setImportError("");
    } else {
      setImportError("Please select a valid CSV file");
      setSelectedFile(null);
    }
  };

  const handleImport = async () => {
    if (!selectedFile || !importType) {
      setImportError("Please select a file and import type");
      return;
    }

    setImporting(true);
    setImportError("");
    setImportSuccess("");

    try {
      let result;

      if (importType === "products") {
        result = await ImportService.importProducts(selectedFile);
      } else if (importType === "suppliers") {
        result = await ImportService.importSuppliers(selectedFile);
      } else if (importType === "transactions") {
        result = await ImportService.importTransactions(selectedFile);
      }

      setImportSuccess(
        `Successfully imported ${result.imported || result.count || "items"} ${importType}!`
      );
      setSelectedFile(null);

      if (!completedSteps.includes(SETUP_STEPS.IMPORT)) {
        setCompletedSteps([...completedSteps, SETUP_STEPS.IMPORT]);
      }

      await loadDashboardData();

      setTimeout(() => {
        setShowImportModal(false);
        setImportSuccess("");
        setImportType("");
      }, 2000);
    } catch (error) {
      console.error("Import error:", error);
       if (error.responseData?.details) {
         console.table(error.responseData.details);
       }
      setImportError(error.message || "Import failed. Please try again.");
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadSample = (type) => {
    if (type.toLowerCase() === "products") {
      ImportService.downloadProductTemplate();
    } else if (type.toLowerCase() === "suppliers") {
      ImportService.downloadSupplierTemplate();
    } else if (type.toLowerCase() === "transactions") {
      ImportService.downloadTransactionTemplate();
    }
  };

  const toggleProductSelection = (productId) => {
    const product_ids = supplierForm.product_ids.includes(productId)
      ? supplierForm.product_ids.filter((id) => id !== productId)
      : [...supplierForm.product_ids, productId];
    setSupplierForm({ ...supplierForm, product_ids });
  };

  const setupSteps = [
    {
      id: SETUP_STEPS.PRODUCTS,
      icon: Package,
      title: "Add Your First Products",
      description: "Start building your inventory by adding products",
      action: "Add Products",
      onClick: () => setShowAddProductModal(true),
    },
    {
      id: SETUP_STEPS.SUPPLIERS,
      icon: Users,
      title: "Add Suppliers",
      description: "Connect with suppliers to manage orders",
      action: "Add Suppliers",
      onClick: () => setShowAddSupplierModal(true),
    },
    {
      id: SETUP_STEPS.IMPORT,
      icon: Upload,
      title: "Import Data",
      description: "Upload your existing inventory via CSV",
      action: "Import CSV",
      onClick: () => setShowImportModal(true),
    },
  ];

  const quickActions = [
    {
      icon: Package,
      label: "Add Product",
      color: "bg-blue-500",
      onClick: () => setShowAddProductModal(true),
    },
    {
      icon: Users,
      label: "Add Supplier",
      color: "bg-purple-500",
      onClick: () => setShowAddSupplierModal(true),
    },
    {
      icon: FileText,
      label: "Add Transaction",
      color: "bg-teal-500",
      onClick: () => setShowAddTransactionModal(true),
    },
    {
      icon: Upload,
      label: "Import Data",
      color: "bg-green-500",
      onClick: () => setShowImportModal(true),
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-teal-600" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (
    error &&
    !showAddProductModal &&
    !showAddSupplierModal &&
    !showAddTransactionModal
  ) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Connection Error
            </h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={loadDashboardData}
              className="bg-teal-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-teal-700 transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isFirstTime) {
    const progressPercentage =
      (completedSteps.length / setupSteps.length) * 100;

    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-blue-50 pb-24">
        <div className="max-w-6xl mx-auto p-4 md:p-8">
          {/* Welcome Header */}
          <div className="bg-white rounded-2xl shadow-lg p-8 mb-8 border-t-4 border-teal-600">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  Welcome to Your Dashboard! 🎉
                </h1>
                <p className="text-gray-600 text-lg">
                  Let's get you set up in just a few steps
                </p>
              </div>
              <div className="hidden md:block">
                <div className="w-24 h-24 bg-gradient-to-br from-teal-400 to-blue-500 rounded-full flex items-center justify-center">
                  <CheckCircle className="text-white" size={48} />
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">
                  Setup Progress
                </span>
                <span className="text-sm font-medium text-teal-600">
                  {completedSteps.length} of {setupSteps.length} completed
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-teal-500 to-blue-500 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              <div className="flex justify-between items-center">
                <span>{error}</span>
                <button
                  onClick={() => setError(null)}
                  className="text-red-700 hover:text-red-900"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Setup Steps */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Get Started
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {setupSteps.map((step) => {
                const Icon = step.icon;
                const isCompleted = completedSteps.includes(step.id);

                return (
                  <div
                    key={step.id}
                    className={`bg-white rounded-xl shadow-md p-6 border-2 transition-all duration-300 ${
                      isCompleted
                        ? "border-green-500 bg-green-50"
                        : "border-gray-200 hover:border-teal-400"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div
                        className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                          isCompleted ? "bg-green-500" : "bg-teal-100"
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle className="text-white" size={24} />
                        ) : (
                          <Icon className="text-teal-600" size={24} />
                        )}
                      </div>
                      {isCompleted && (
                        <span className="text-green-600 text-xs font-semibold bg-green-100 px-2 py-1 rounded-full">
                          Completed
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-gray-900 mb-2">
                      {step.title}
                    </h3>
                    <p className="text-gray-600 text-sm mb-4">
                      {step.description}
                    </p>

                    <button
                      onClick={step.onClick}
                      disabled={isCompleted}
                      className={`w-full py-2 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 ${
                        isCompleted
                          ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                          : "bg-teal-600 text-white hover:bg-teal-700"
                      }`}
                    >
                      {isCompleted ? "Completed" : step.action}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {quickActions.map((action, index) => {
                const Icon = action.icon;
                return (
                  <button
                    key={index}
                    onClick={action.onClick}
                    className="flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-gray-200 hover:border-teal-400 hover:bg-teal-50 transition-all group"
                  >
                    <div
                      className={`w-14 h-14 ${action.color} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}
                    >
                      <Icon className="text-white" size={28} />
                    </div>
                    <span className="text-gray-700 font-medium text-center text-sm">
                      {action.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Help Section */}
          <div className="bg-gradient-to-r from-teal-600 to-blue-600 rounded-2xl shadow-lg p-8 text-white">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold mb-2">
                  Need Help Getting Started?
                </h3>
                <p className="text-teal-100">
                  Check out our quick start guide or contact support
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowInstructionsModal(true)}
                  className="bg-white text-teal-600 px-6 py-3 rounded-lg font-semibold hover:bg-teal-50 transition-colors"
                >
                  View Guide
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modals */}
        <AddProductModal
          show={showAddProductModal}
          onClose={() => setShowAddProductModal(false)}
          formData={productForm}
          setFormData={setProductForm}
          categories={categories}
          onSave={handleAddProduct}
          submitting={submitting}
        />

        <AddSupplierModal
          show={showAddSupplierModal}
          onClose={() => setShowAddSupplierModal(false)}
          formData={supplierForm}
          setFormData={setSupplierForm}
          products={products}
          onSave={handleAddSupplier}
          submitting={submitting}
          toggleProductSelection={toggleProductSelection}
        />

        <AddTransactionModal
          show={showAddTransactionModal}
          onClose={() => setShowAddTransactionModal(false)}
          formData={transactionForm}
          setFormData={setTransactionForm}
          products={products}
          onSave={handleAddTransaction}
          submitting={submitting}
        />

        <ImportModal
          show={showImportModal}
          onClose={() => {
            setShowImportModal(false);
            setSelectedFile(null);
            setImportError("");
            setImportSuccess("");
            setImportType("");
          }}
          importType={importType}
          setImportType={setImportType}
          selectedFile={selectedFile}
          handleFileSelect={handleFileSelect}
          handleImport={handleImport}
          importing={importing}
          importError={importError}
          importSuccess={importSuccess}
          handleDownloadSample={handleDownloadSample}
        />

        <InstructionsModal
          show={showInstructionsModal}
          onClose={() => setShowInstructionsModal(false)}
        />

        {/* Bottom Navigation */}
        {!showAddProductModal &&
          !showAddSupplierModal &&
          !showAddTransactionModal &&
          !showImportModal &&
          !showInstructionsModal && <BottomNavigation activeTab="home" />}
      </div>
    );
  }

  // Returning user view with data
  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="max-w-7xl mx-auto p-4 md:p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Dashboard Overview
          </h1>
          <p className="text-gray-600 mt-1">
            Welcome back! Here's your business overview
          </p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            <div className="flex justify-between items-center">
              <span>{error}</span>
              <button
                onClick={() => setError(null)}
                className="text-red-700 hover:text-red-900"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={Package}
            value={stats.totalProducts}
            label="Total Products"
            color="blue"
          />
          <StatCard
            icon={AlertTriangle}
            value={stats.lowStockItems}
            label="Low Stock Items"
            color="red"
          />
          <StatCard
            icon={TrendingUp}
            value={`${stats.totalSales.toFixed(0)}`}
            label="Total Sales (This Month)"
            color="green"
          />
          <StatCard
            icon={Users}
            value={stats.activeSuppliers}
            label="Active Suppliers"
            color="purple"
          />
        </div>

        {/* Quick Actions for Returning Users */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions.map((action, index) => {
              const Icon = action.icon;
              return (
                <button
                  key={index}
                  onClick={action.onClick}
                  className="flex flex-col items-center gap-3 p-4 rounded-xl border-2 border-gray-200 hover:border-teal-400 hover:bg-teal-50 transition-all group"
                >
                  <div
                    className={`w-12 h-12 ${action.color} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}
                  >
                    <Icon className="text-white" size={24} />
                  </div>
                  <span className="text-gray-700 font-medium text-center text-sm">
                    {action.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Low Stock and Sales Performance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Low Stock Alerts */}
          <div className="bg-cyan-50 rounded-xl shadow-sm border border-cyan-100 p-6">
            <div className="mb-4">
              <p className="text-gray-600 text-sm mb-2">
                Products nearing or below reorder points
              </p>
              <h2 className="text-xl font-bold text-gray-900">
                Low Stock Alerts
              </h2>
            </div>

            {lowStockProducts.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2" />
                <p className="text-gray-600">All products are well stocked!</p>
              </div>
            ) : (
              <div className="bg-white rounded-lg overflow-hidden">
                <div className="bg-teal-700 text-white px-4 py-3 grid grid-cols-3 gap-4 font-medium text-sm">
                  <div>Product Name</div>
                  <div className="text-center">Current Stock</div>
                  <div className="text-center">Reorder Point</div>
                </div>
                <div className="divide-y divide-gray-200">
                  {lowStockProducts.map((product) => (
                    <div
                      key={product.id}
                      className="px-4 py-3 grid grid-cols-3 gap-4 text-sm hover:bg-gray-50"
                    >
                      <div className="font-medium text-gray-900 truncate">
                        {product.name}
                      </div>
                      <div className="text-center text-gray-700">
                        {product.stock_quantity}
                      </div>
                      <div className="text-center text-gray-700">
                        {product.reorder_point}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sales Performance */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-1">
                Sales Performance
              </h2>
              <p className="text-gray-600 text-sm">Weekly sales trend</p>
            </div>

            <div className="h-64">
              <SimpleLineChart data={salesData} />
            </div>
          </div>
        </div>

        {/* Recent Supplier Activity */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Recent Supplier Activity
          </h2>
          <p className="text-gray-600 text-sm mb-6">
            Latest interaction with your suppliers
          </p>

          {recentSuppliers.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-600">No suppliers added yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentSuppliers.map((supplier) => (
                <div
                  key={supplier.id}
                  className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="font-semibold text-gray-900">
                        {supplier.company_name}
                      </p>
                      <p className="text-sm text-gray-500">
                        Contact: {supplier.contact_person}
                      </p>
                    </div>
                  </div>
                  <div className="text-sm text-gray-500">{supplier.email}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals for Returning Users */}
      <AddProductModal
        show={showAddProductModal}
        onClose={() => setShowAddProductModal(false)}
        formData={productForm}
        setFormData={setProductForm}
        categories={categories}
        onSave={handleAddProduct}
        submitting={submitting}
      />

      <AddSupplierModal
        show={showAddSupplierModal}
        onClose={() => setShowAddSupplierModal(false)}
        formData={supplierForm}
        setFormData={setSupplierForm}
        products={products}
        onSave={handleAddSupplier}
        submitting={submitting}
        toggleProductSelection={toggleProductSelection}
      />

      <AddTransactionModal
        show={showAddTransactionModal}
        onClose={() => setShowAddTransactionModal(false)}
        formData={transactionForm}
        setFormData={setTransactionForm}
        products={products}
        onSave={handleAddTransaction}
        submitting={submitting}
      />

      <ImportModal
        show={showImportModal}
        onClose={() => {
          setShowImportModal(false);
          setSelectedFile(null);
          setImportError("");
          setImportSuccess("");
          setImportType("");
        }}
        importType={importType}
        setImportType={setImportType}
        selectedFile={selectedFile}
        handleFileSelect={handleFileSelect}
        handleImport={handleImport}
        importing={importing}
        importError={importError}
        importSuccess={importSuccess}
        handleDownloadSample={handleDownloadSample}
      />

      <InstructionsModal
        show={showInstructionsModal}
        onClose={() => setShowInstructionsModal(false)}
      />

      {/* Bottom Navigation */}
      {!showAddProductModal &&
        !showAddSupplierModal &&
        !showAddTransactionModal &&
        !showImportModal &&
        !showInstructionsModal && <BottomNavigation activeTab="home" />}
    </div>
  );
};

// Stat Card Component
const StatCard = ({ icon: Icon, value, label, color }) => {
  const colorClasses = {
    blue: "bg-blue-50 border-blue-200",
    red: "bg-red-50 border-red-200",
    green: "bg-green-50 border-green-200",
    purple: "bg-purple-50 border-purple-200",
  };

  const iconColors = {
    blue: "text-blue-600",
    red: "text-red-600",
    green: "text-green-600",
    purple: "text-purple-600",
  };

  return (
    <div
      className={`${colorClasses[color]} border-2 rounded-xl p-6 transition-all hover:shadow-md`}
    >
      <div className="flex flex-col items-center text-center">
        <Icon className={`${iconColors[color]} mb-3`} size={32} />
        <div className="text-3xl font-bold text-gray-900 mb-2">{value}</div>
        <div className="text-sm text-gray-600">{label}</div>
      </div>
    </div>
  );
};

// Simple Line Chart Component
const SimpleLineChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        No sales data available
      </div>
    );
  }

  const maxSales = Math.max(...data.map((d) => d.sales), 1);

  return (
    <div className="relative h-full">
      <svg
        className="w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {[0, 25, 50, 75, 100].map((y) => (
          <line
            key={y}
            x1="0"
            y1={y}
            x2="100"
            y2={y}
            stroke="#e5e7eb"
            strokeWidth="0.5"
            vectorEffect="non-scaling-stroke"
          />
        ))}

        <polyline
          points={data
            .map((d, i) => {
              const x = (i / (data.length - 1)) * 100;
              const y = 100 - (d.sales / maxSales) * 80;
              return `${x},${y}`;
            })
            .join(" ")}
          fill="none"
          stroke="#14b8a6"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />

        {data.map((d, i) => {
          const x = (i / (data.length - 1)) * 100;
          const y = 100 - (d.sales / maxSales) * 80;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="2"
              fill="#14b8a6"
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>

      <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-gray-500 mt-2">
        {data.map((d) => (
          <span key={d.week}>{d.week}</span>
        ))}
      </div>
    </div>
  );
};

const ImportModal = ({
  show,
  onClose,
  importType,
  setImportType,
  selectedFile,
  handleFileSelect,
  handleImport,
  importing,
  importError,
  importSuccess,
  handleDownloadSample,
}) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between py-3 px-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Import Data from CSV
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            disabled={importing}
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {importSuccess && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
              <CheckCircle className="text-green-600 mr-2" size={20} />
              <p className="text-green-800 text-sm">{importSuccess}</p>
            </div>
          )}

          {importError && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
              <AlertTriangle className="text-red-600 mr-2 mt-0.5" size={20} />
              <p className="text-red-800 text-sm">{importError}</p>
            </div>
          )}

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              What would you like to import? *
            </label>
            <div className="space-y-2">
              <label className="flex items-center p-3 border-2 border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="importType"
                  value="products"
                  checked={importType === "products"}
                  onChange={(e) => setImportType(e.target.value)}
                  className="text-teal-600 focus:ring-teal-500"
                  disabled={importing}
                />
                <div className="ml-3">
                  <span className="font-medium text-gray-900">Products</span>
                  <p className="text-xs text-gray-500">
                    Import your product inventory
                  </p>
                </div>
              </label>

              <label className="flex items-center p-3 border-2 border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="importType"
                  value="suppliers"
                  checked={importType === "suppliers"}
                  onChange={(e) => setImportType(e.target.value)}
                  className="text-teal-600 focus:ring-teal-500"
                  disabled={importing}
                />
                <div className="ml-3">
                  <span className="font-medium text-gray-900">Suppliers</span>
                  <p className="text-xs text-gray-500">
                    Import your supplier contacts
                  </p>
                </div>
              </label>

              <label className="flex items-center p-3 border-2 border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="importType"
                  value="transactions"
                  checked={importType === "transactions"}
                  onChange={(e) => setImportType(e.target.value)}
                  className="text-teal-600 focus:ring-teal-500"
                  disabled={importing}
                />
                <div className="ml-3">
                  <span className="font-medium text-gray-900">
                    Transactions
                  </span>
                  <p className="text-xs text-gray-500">
                    Import purchase and sale transactions
                  </p>
                </div>
              </label>
            </div>
          </div>

          {importType && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start">
                <Info
                  className="text-blue-600 mr-2 mt-0.5 flex-shrink-0"
                  size={20}
                />
                <div className="flex-1">
                  <p className="text-sm text-blue-800 mb-2">
                    Download a sample CSV file to see the required format
                  </p>
                  <button
                    onClick={() => handleDownloadSample(importType)}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1"
                  >
                    <Download size={16} />
                    Download Sample{" "}
                    {importType === "products" ? "Products" : "Suppliers"} CSV
                  </button>
                </div>
              </div>
            </div>
          )}

          {importType && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload CSV File *
              </label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-teal-400 transition-colors">
                <div className="space-y-1 text-center">
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="flex text-sm text-gray-600">
                    <label className="relative cursor-pointer bg-white rounded-md font-medium text-teal-600 hover:text-teal-500">
                      <span>Upload a file</span>
                      <input
                        type="file"
                        className="sr-only"
                        accept=".csv"
                        onChange={handleFileSelect}
                        disabled={importing}
                      />
                    </label>
                    <p className="pl-1">or drag and drop</p>
                  </div>
                  <p className="text-xs text-gray-500">CSV files only</p>
                </div>
              </div>
              {selectedFile && (
                <div className="mt-2 flex items-center text-sm text-gray-600">
                  <FileText size={16} className="mr-2" />
                  {selectedFile.name}
                </div>
              )}
            </div>
          )}

          {importType && (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2 text-sm">
                CSV Format Requirements:
              </h4>
              {importType === "products" ? (
                <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside">
                  <li>
                    Required: name, sku, category, price, stock_quantity,
                    reorder_point
                  </li>
                  <li>Optional: description, image_url</li>
                  <li>Price must be a positive number</li>
                  <li>Stock quantity and reorder point must be integers</li>
                  <li>SKU must be unique for each product</li>
                </ul>
              ) : importType === "suppliers" ? (
                <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside">
                  <li>Required: company_name, contact_person, email</li>
                  <li>Optional: phone, address</li>
                  <li>Email must be valid and unique</li>
                  <li>Phone format: +1-555-0123 (optional)</li>
                  <li>
                    product_skus: Comma-separated SKUs (e.g., "WM001,LS003")
                  </li>
                  <li className="text-orange-600 font-medium">
                    ⚠️ Products must be imported first before associating with
                    suppliers
                  </li>
                </ul>
              ) : (
                <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside">
                  <li>
                    Required: type, transaction_date, product_sku, quantity,
                    unit_price
                  </li>
                  <li>
                    Optional: reference_number, supplier_email (for purchases),
                    customer info (for sales)
                  </li>
                  <li>Type must be either 'purchase' or 'sale'</li>
                  <li>Date format: YYYY-MM-DD</li>
                  <li>
                    Multiple rows with same reference_number = one transaction
                    with multiple items
                  </li>
                  <li>Products must exist before importing transactions</li>
                  <li className="text-orange-600 font-medium">
                    ⚠️ For purchases, supplier email must match existing
                    supplier
                  </li>
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end space-x-3 p-4 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            disabled={importing}
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={!selectedFile || !importType || importing}
            className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            {importing && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{importing ? "Importing..." : "Import Data"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
