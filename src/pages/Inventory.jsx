import { useState } from "react";
import {
  Search,
  Plus,
  Package,
  IndianRupee,
  AlertTriangle,
  X,
  Download,
  Edit,
  Trash2,
} from "lucide-react";
import ConfirmDeleteDialog from "../components/ConfirmDeleteDialog";
import Pagination from "../components/Pagination";
import { downloadCsvFile } from "../utils/downloadCsv";
import { usePaginatedItems } from "../hooks/usePaginatedItems";
import {
  isLowStock,
  MAX_STOCK_QUANTITY,
} from "../utils/inventoryRules";
import {
  getInventoryProducts,
  notifyInventoryUpdated,
} from "../utils/inventoryStorage";

const EMPTY_FORM = {
  name: "",
  sku: "",
  quantity: "",
  purchasePrice: "",
  sellingPrice: "",
};

function Inventory() {
  const [products, setProducts] = useState(getInventoryProducts);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productToDelete, setProductToDelete] = useState(null);
  const [actionError, setActionError] = useState("");
  const [formData, setFormData] = useState(EMPTY_FORM);

  const saveProducts = (updatedProducts) => {
    try {
      localStorage.setItem(
        "bill2excel_products",
        JSON.stringify(updatedProducts)
      );
      notifyInventoryUpdated();
      setProducts(updatedProducts);
      setActionError("");
      return true;
    } catch (error) {
      setActionError(
        `Could not save inventory changes: ${
          error instanceof Error ? error.message : "Unknown storage error"
        }`
      );
      return false;
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingProduct(null);
    setFormData(EMPTY_FORM);
  };

  const openEditForm = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      quantity: String(product.quantity),
      purchasePrice: String(product.purchasePrice),
      sellingPrice: String(product.sellingPrice),
    });
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();

    const quantity = Number(formData.quantity);
    if (
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      quantity > MAX_STOCK_QUANTITY
    ) {
      alert(`Enter a whole number from 0 to ${MAX_STOCK_QUANTITY} for quantity.`);
      return;
    }

    const skuExists = products.some(
      (product) =>
        product.id !== editingProduct?.id &&
        String(product.sku).toLowerCase() ===
          formData.sku.trim().toLowerCase()
    );

    if (skuExists) {
      alert("This SKU already exists. Please enter a different SKU.");
      return;
    }

    const updatedProduct = {
      ...(editingProduct || { id: Date.now() }),
      name: formData.name.trim(),
      sku: formData.sku.trim(),
      quantity,
      purchasePrice: Number(formData.purchasePrice),
      sellingPrice: Number(formData.sellingPrice),
    };

    const updatedProducts = editingProduct
      ? products.map((product) =>
          product.id === editingProduct.id ? updatedProduct : product
        )
      : [...products, updatedProduct];

    if (saveProducts(updatedProducts)) {
      closeForm();
    }
  };

  const deleteProduct = () => {
    const updatedProducts = products.filter(
      (product) => product.id !== productToDelete.id
    );

    if (saveProducts(updatedProducts)) {
      setCurrentPage(1);
      setProductToDelete(null);
    }
  };

  const downloadAllProducts = () => {
    downloadCsvFile("All_Products.csv", [
      [
        "Product Name",
        "SKU",
        "Quantity",
        "Purchase Price",
        "Selling Price",
        "Stock Status",
      ],
      ...products.map((product) => [
        product.name,
        product.sku,
        product.quantity,
        product.purchasePrice,
        product.sellingPrice,
        isLowStock(product.quantity) ? "Low Stock" : "In Stock",
      ]),
    ]);
  };

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      product.sku.toLowerCase().includes(search.toLowerCase())
  );
  const {
    currentItems: currentProducts,
    currentPage,
    setCurrentPage,
    totalPages,
    startIndex,
    endIndex,
  } = usePaginatedItems(filteredProducts);

  const totalProducts = products.length;

  const totalStockValue = products.reduce(
    (total, product) =>
      total + product.quantity * product.purchasePrice,
    0
  );

  const lowStock = products.filter((product) =>
    isLowStock(product.quantity)
  ).length;

  const inputStyle = {
    width: "100%",
    padding: "11px",
    border: "1px solid #d1d5db",
    borderRadius: "7px",
    fontSize: "14px",
    marginTop: "6px",
  };

  const labelStyle = {
    display: "block",
    fontWeight: "600",
    fontSize: "14px",
    marginBottom: "14px",
  };

  return (
    <div className="dashboard-content">
      <div className="welcome-section">
        <div>
          <h2>Inventory Management</h2>
          <p>Manage your products and available stock.</p>
        </div>

        <div className="welcome-actions">
          <button
            type="button"
            className="add-button export-all-button"
            disabled={products.length === 0}
            onClick={downloadAllProducts}
          >
            <Download size={18} />
            Download All Products
          </button>
          <button
            type="button"
            className="add-button"
            onClick={() => {
              setEditingProduct(null);
              setFormData(EMPTY_FORM);
              setShowForm(true);
            }}
          >
            <Plus size={18} />
            Add Product
          </button>
        </div>
      </div>

      {actionError && (
        <p className="bill-storage-error" role="alert">
          {actionError}
        </p>
      )}

      {productToDelete && (
        <ConfirmDeleteDialog
          recordName={productToDelete.name}
          onCancel={() => setProductToDelete(null)}
          onConfirm={deleteProduct}
        />
      )}

      {showForm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
            padding: "15px",
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: "25px",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "500px",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <h2>{editingProduct ? "Update Product" : "Add New Product"}</h2>

              <button
                type="button"
                onClick={closeForm}
                style={{
                  border: "none",
                  background: "none",
                  cursor: "pointer",
                }}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <label style={labelStyle}>
                Product Name
                <input
                  style={inputStyle}
                  type="text"
                  name="name"
                  placeholder="Enter product name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </label>

              <label style={labelStyle}>
                Product SKU
                <input
                  style={inputStyle}
                  type="text"
                  name="sku"
                  placeholder="Example: PRD-005"
                  value={formData.sku}
                  onChange={handleChange}
                  required
                />
              </label>

              <label style={labelStyle}>
                Quantity
                <input
                  style={inputStyle}
                  type="number"
                  name="quantity"
                  placeholder="Enter quantity"
                  min="0"
                  max={MAX_STOCK_QUANTITY}
                  step="1"
                  value={formData.quantity}
                  onChange={handleChange}
                  required
                />
              </label>

              <label style={labelStyle}>
                Purchase Price (₹)
                <input
                  style={inputStyle}
                  type="number"
                  name="purchasePrice"
                  placeholder="Enter purchase price"
                  min="0"
                  step="0.01"
                  value={formData.purchasePrice}
                  onChange={handleChange}
                  required
                />
              </label>

              <label style={labelStyle}>
                Selling Price (₹)
                <input
                  style={inputStyle}
                  type="number"
                  name="sellingPrice"
                  placeholder="Enter selling price"
                  min="0"
                  step="0.01"
                  value={formData.sellingPrice}
                  onChange={handleChange}
                  required
                />
              </label>

              <button
                type="submit"
                className="add-button"
                style={{
                  width: "100%",
                  justifyContent: "center",
                  padding: "12px",
                }}
              >
                <Plus size={18} />
                {editingProduct ? "Update Product" : "Save Product"}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Total Products</p>
              <h2>{totalProducts}</h2>
            </div>

            <div className="stat-icon purple">
              <Package size={23} />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Total Stock Value</p>
              <h2>
                ₹{totalStockValue.toLocaleString("en-IN")}
              </h2>
            </div>

            <div className="stat-icon green">
              <IndianRupee size={23} />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Low Stock Products</p>
              <h2>{lowStock}</h2>
            </div>

            <div className="stat-icon orange">
              <AlertTriangle size={23} />
            </div>
          </div>
        </div>
      </div>

      <div className="bill-toolbar">
        <div className="bill-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search product or SKU..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      <div className="table-container">
        <table className="bills-table">
          <thead>
            <tr>
              <th>Product Name</th>
              <th>SKU</th>
              <th>Quantity</th>
              <th>Purchase Price</th>
              <th>Selling Price</th>
              <th>Stock Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredProducts.length > 0 ? (
              currentProducts.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{product.sku}</td>
                  <td>{product.quantity}</td>

                  <td>
                    ₹{product.purchasePrice.toLocaleString("en-IN")}
                  </td>

                  <td>
                    ₹{product.sellingPrice.toLocaleString("en-IN")}
                  </td>

                  <td>
                    <span
                      className={`status-badge ${
                        isLowStock(product.quantity)
                          ? "pending"
                          : "completed"
                      }`}
                    >
                      {isLowStock(product.quantity)
                        ? "Low Stock"
                        : "In Stock"}
                    </span>
                  </td>
                  <td className="action-buttons">
                    <button
                      type="button"
                      title={`Update ${product.name}`}
                      aria-label={`Update ${product.name}`}
                      onClick={() => openEditForm(product)}
                    >
                      <Edit size={17} />
                    </button>
                    <button
                      type="button"
                      title={`Delete ${product.name}`}
                      aria-label={`Delete ${product.name}`}
                      onClick={() => setProductToDelete(product)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="no-bills">
                  No products found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        startIndex={startIndex}
        endIndex={endIndex}
        totalItems={filteredProducts.length}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}

export default Inventory;