import React from "react";
import { X, Loader2 } from "lucide-react";
import CustomDropdown from "./dropdown";
import { API_BASE_URL } from "~/utils/api";
const Modal = ({
  show,
  onClose,
  title,
  children,
  size = "md", // "sm", "md", "lg"
  isScrollable = true,
  showCloseButton = true,
  closeOnOverlayClick = true,
  isSubmitting = false,
}) => {
  if (!show) return null;

  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
  };

  const handleOverlayClick = (e) => {
    if (closeOnOverlayClick && e.target === e.currentTarget && !isSubmitting) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleOverlayClick}
    >
      <div
        className={`bg-white rounded-lg w-full ${sizeClasses[size]} max-h-[90vh] flex flex-col`}
      >
        {/* Header - only show if title exists or close button is needed */}
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between py-3 px-4 border-b border-gray-200 flex-shrink-0">
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            {showCloseButton && (
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
                disabled={isSubmitting}
              >
                <X size={20} />
              </button>
            )}
          </div>
        )}

        {/* Content */}
        <div className={`flex-1 ${isScrollable ? "overflow-y-auto" : ""}`}>
          {children}
        </div>
      </div>
    </div>
  );
};

// Confirmation Modal - specialized component for delete confirmations
const ConfirmationModal = ({
  show,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  isSubmitting = false,
  variant = "danger", // "danger", "warning", "info"
  icon: Icon,
}) => {
  const variantClasses = {
    danger: {
      iconBg: "bg-red-100",
      iconColor: "text-red-600",
      confirmButton: "bg-red-600 hover:bg-red-700 text-white",
      cancelButton: "border border-red-600 text-red-600 hover:bg-red-50",
    },
    warning: {
      iconBg: "bg-yellow-100",
      iconColor: "text-yellow-600",
      confirmButton: "bg-yellow-600 hover:bg-yellow-700 text-white",
      cancelButton:
        "border border-yellow-600 text-yellow-600 hover:bg-yellow-50",
    },
    info: {
      iconBg: "bg-blue-100",
      iconColor: "text-blue-600",
      confirmButton: "bg-blue-600 hover:bg-blue-700 text-white",
      cancelButton: "border border-blue-600 text-blue-600 hover:bg-blue-50",
    },
  };

  const classes = variantClasses[variant];

  return (
    <Modal
      show={show}
      onClose={() => !isSubmitting && onClose()}
      showCloseButton={false}
      isScrollable={false}
      closeOnOverlayClick={!isSubmitting}
      isSubmitting={isSubmitting}
    >
      <div className="p-6 text-center">
        {Icon && (
          <div
            className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full ${classes.iconBg} mb-4`}
          >
            <Icon className={`h-8 w-8 ${classes.iconColor}`} />
          </div>
        )}

        <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-sm text-gray-600 mb-6">{message}</p>

        <div className="space-y-3">
          <button
            onClick={onConfirm}
            className={`w-full py-2 px-4 rounded-md font-medium flex items-center justify-center space-x-2 ${classes.confirmButton}`}
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{confirmText}</span>
          </button>
          <button
            onClick={onClose}
            className={`w-full py-2 px-4 rounded-md font-medium ${classes.cancelButton}`}
            disabled={isSubmitting}
          >
            {cancelText}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// Form Modal - specialized component for forms
const FormModal = ({
  show,
  onClose,
  title,
  subtitle,
  children,
  onSave,
  onCancel,
  saveText = "Save",
  cancelText = "Cancel",
  isSubmitting = false,
  size = "md",
}) => {
  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      onClose();
    }
  };

  return (
    <Modal
      show={show}
      onClose={() => !isSubmitting && onClose()}
      title={title}
      size={size}
      isSubmitting={isSubmitting}
      closeOnOverlayClick={!isSubmitting}
    >
      <div className="py-2 px-4">
        {subtitle && <p className="text-sm text-gray-600 mb-6">{subtitle}</p>}

        <div className="space-y-4 mb-6">{children}</div>

        <div className="flex items-center justify-end space-x-3">
          <button
            onClick={handleCancel}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            disabled={isSubmitting}
          >
            {cancelText}
          </button>
          <button
            onClick={onSave}
            className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 flex items-center space-x-2"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{saveText}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};

const AddProductModal = ({
  show,
  onClose,
  formData,
  setFormData,
  categories,
  onSave,
  submitting,
}) => {
  return (
    <FormModal
      show={show}
      onClose={onClose}
      title="Add New Product"
      subtitle="Enter the details of the new product. Click save when you're done."
      onSave={onSave}
      saveText="Save Product"
      isSubmitting={submitting}
      size="md"
    >
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Product Name *
        </label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          SKU *
        </label>
        <input
          type="text"
          value={formData.sku}
          onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Category *
        </label>
        <CustomDropdown
          value={formData.category}
          onChange={(value) => setFormData({ ...formData, category: value })}
          options={categories}
          placeholder="Select a Category"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Stock Quantity *
        </label>
        <input
          type="number"
          min="0"
          value={formData.stockQuantity}
          onChange={(e) =>
            setFormData({ ...formData, stockQuantity: e.target.value })
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Reorder Point *
        </label>
        <input
          type="number"
          min="0"
          value={formData.reorderPoint}
          onChange={(e) =>
            setFormData({ ...formData, reorderPoint: e.target.value })
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Price ($) *
        </label>
        <input
          type="number"
          step="0.01"
          min="0"
          value={formData.price}
          onChange={(e) => setFormData({ ...formData, price: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          value={formData.description}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          placeholder="Enter brief description of the product."
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none resize-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Product Image URL
        </label>
        <input
          type="url"
          value={formData.image}
          onChange={(e) => setFormData({ ...formData, image: e.target.value })}
          placeholder="https://example.com/image.jpg"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>
    </FormModal>
  );
};

const AddSupplierModal = ({
  show,
  onClose,
  formData,
  setFormData,
  products,
  onSave,
  submitting,
  toggleProductSelection,
}) => {
  return (
    <FormModal
      show={show}
      onClose={onClose}
      title="Add New Supplier"
      subtitle="Add the details of the new supplier. Click save when you're done."
      onSave={onSave}
      saveText="Save Supplier"
      isSubmitting={submitting}
      size="md"
    >
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Company Name *
        </label>
        <input
          type="text"
          value={formData.company_name}
          onChange={(e) =>
            setFormData({ ...formData, company_name: e.target.value })
          }
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          required
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Contact Person *
        </label>
        <input
          type="text"
          value={formData.contact_person}
          onChange={(e) =>
            setFormData({ ...formData, contact_person: e.target.value })
          }
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          required
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Email *
        </label>
        <input
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          required
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Phone
        </label>
        <input
          type="tel"
          value={formData.phone}
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Address
        </label>
        <input
          type="text"
          value={formData.address}
          onChange={(e) =>
            setFormData({ ...formData, address: e.target.value })
          }
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Associated Products
        </label>
        <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-200 rounded-lg p-3">
          {products.map((product) => (
            <label key={product.id} className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={formData.product_ids.includes(product.id)}
                onChange={() => toggleProductSelection(product.id)}
                className="text-teal-600 focus:ring-teal-500"
                disabled={submitting}
              />
              <span className="text-sm text-gray-700">{product.name}</span>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-1 mt-2">
          {formData.product_ids.map((productId) => {
            const product = products.find((p) => p.id === productId);
            return product ? (
              <span
                key={productId}
                className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded"
              >
                {product.name}
                <button
                  onClick={() => toggleProductSelection(productId)}
                  className="ml-1 text-gray-400 hover:text-gray-600"
                  disabled={submitting}
                >
                  <X size={12} />
                </button>
              </span>
            ) : null;
          })}
        </div>
      </div>
    </FormModal>
  );
};

const AddTransactionModal = ({
  show,
  onClose,
  formData,
  setFormData,
  products,
  onSave,
  submitting,
}) => {
  const selectedProduct = products.find(
    (p) => p.id === parseInt(formData.product_id)
  );
  const totalAmount =
    formData.quantity && formData.unit_price
      ? (
          parseFloat(formData.quantity) * parseFloat(formData.unit_price)
        ).toFixed(2)
      : "0.00";

  return (
    <FormModal
      show={show}
      onClose={onClose}
      title="Record New Transaction"
      subtitle="Enter the details of the transaction. Click save when you're done."
      onSave={onSave}
      saveText="Record Transaction"
      isSubmitting={submitting}
      size="md"
    >
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Product *
        </label>
        <select
          value={formData.product_id}
          onChange={(e) => {
            const product = products.find(
              (p) => p.id === parseInt(e.target.value)
            );
            setFormData({
              ...formData,
              product_id: e.target.value,
              unit_price: product
                ? product.price.toString()
                : formData.unit_price,
            });
          }}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          disabled={submitting}
        >
          <option value="">Select a product</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} - Stock: {p.stock_quantity}
            </option>
          ))}
        </select>
        {selectedProduct && (
          <p className="text-xs text-gray-500 mt-1">
            Available stock: {selectedProduct.stock_quantity} units
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Transaction Type *
        </label>
        <div className="flex space-x-4">
          <label className="flex items-center">
            <input
              type="radio"
              value="purchase"
              checked={formData.type === "purchase"}
              onChange={(e) =>
                setFormData({ ...formData, type: e.target.value })
              }
              className="w-4 h-4 text-teal-600 border-gray-300 focus:ring-teal-500"
              disabled={submitting}
            />
            <span className="ml-2 text-sm text-gray-700">Purchase</span>
          </label>
          <label className="flex items-center">
            <input
              type="radio"
              value="sale"
              checked={formData.type === "sale"}
              onChange={(e) =>
                setFormData({ ...formData, type: e.target.value })
              }
              className="w-4 h-4 text-teal-600 border-gray-300 focus:ring-teal-500"
              disabled={submitting}
            />
            <span className="ml-2 text-sm text-gray-700">Sale</span>
          </label>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Quantity *
        </label>
        <input
          type="number"
          value={formData.quantity}
          onChange={(e) =>
            setFormData({ ...formData, quantity: e.target.value })
          }
          placeholder="e.g., 10"
          min="1"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Unit Price *
        </label>
        <input
          type="number"
          value={formData.unit_price}
          onChange={(e) =>
            setFormData({ ...formData, unit_price: e.target.value })
          }
          placeholder="e.g., 25.00"
          min="0"
          step="0.01"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Date *
        </label>
        <input
          type="date"
          value={formData.transaction_date}
          onChange={(e) =>
            setFormData({ ...formData, transaction_date: e.target.value })
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Total Amount
        </label>
        <input
          type="text"
          value={`${totalAmount}`}
          readOnly
          className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
        />
      </div>
    </FormModal>
  );
};


const InstructionsModal = ({ show, onClose }) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between py-3 px-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Quick Start Guide
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">
                Getting Started
              </h4>
              <p className="text-gray-600 text-sm mb-4">
                Welcome! Here's how to get your inventory system up and running:
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">
                1. Add Products
              </h4>
              <p className="text-gray-600 text-sm mb-2">
                Click "Add Products" to manually add items, or use CSV import
                for bulk uploads.
              </p>
              <div className="bg-gray-50 p-3 rounded-lg text-sm">
                <p className="font-medium mb-1">Required information:</p>
                <ul className="list-disc list-inside text-gray-600 space-y-1">
                  <li>Product name and unique SKU</li>
                  <li>Category and price</li>
                  <li>Current stock quantity</li>
                  <li>Reorder point (when to restock)</li>
                </ul>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">
                2. Add Suppliers
              </h4>
              <p className="text-gray-600 text-sm mb-2">
                Add your supplier contacts to track where products come from.
              </p>
              <div className="bg-gray-50 p-3 rounded-lg text-sm">
                <p className="font-medium mb-1">Required information:</p>
                <ul className="list-disc list-inside text-gray-600 space-y-1">
                  <li>Company name</li>
                  <li>Contact person name</li>
                  <li>Email address</li>
                  <li>Phone and address (optional)</li>
                </ul>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">
                3. Import via CSV
              </h4>
              <p className="text-gray-600 text-sm mb-2">
                For bulk imports, use CSV files. Download our sample templates
                to see the format.
              </p>
              <div className="bg-blue-50 p-3 rounded-lg text-sm border border-blue-200">
                <p className="font-medium text-blue-900 mb-2">CSV Tips:</p>
                <ul className="list-disc list-inside text-blue-800 space-y-1">
                  <li>First row must contain column headers</li>
                  <li>Use commas to separate values</li>
                  <li>Enclose text with commas in quotes</li>
                  <li>Save as UTF-8 encoded CSV</li>
                </ul>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">
                API Configuration
              </h4>
              <p className="text-gray-600 text-sm mb-2">
                Make sure your backend API is running and accessible at:
              </p>
              <div className="bg-gray-900 p-3 rounded-lg">
                <code className="text-green-400 text-sm">
                  ${{API_BASE_URL}}
                </code>
              </div>
              <p className="text-gray-600 text-sm mt-2">
                Update the API_BASE_URL constant in the code if your backend
                runs on a different address.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Data Privacy</h4>
              <p className="text-gray-600 text-sm">
                All your data (products, suppliers, transactions) is private and
                only visible to your account. Other users cannot see your
                information.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end p-4 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700"
          >
            Got it!
          </button>
        </div>
      </div>
    </div>
  );
};

export default Modal;
export { ConfirmationModal, FormModal, AddProductModal, AddSupplierModal, AddTransactionModal,InstructionsModal };
