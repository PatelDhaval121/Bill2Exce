import { useState } from "react";
import {
  Plus,
  Search,
  ShoppingCart,
  IndianRupee,
  FileText,
  X,
  Download,
  Trash2,
} from "lucide-react";
import ConfirmDeleteDialog from "../components/ConfirmDeleteDialog";
import Pagination from "../components/Pagination";
import { downloadRecordPdf } from "../utils/recordPdf";
import { downloadCsvFile } from "../utils/downloadCsv";
import { usePaginatedItems } from "../hooks/usePaginatedItems";
import { MAX_STOCK_QUANTITY } from "../utils/inventoryRules";
import { notifyInventoryUpdated } from "../utils/inventoryStorage";

const initialPurchases = [
  {
    id: 1,
    billNo: "PUR-001",
    supplier: "ABC Traders",
    date: "10-12-2026",
    amount: 12500,
    status: "Paid",
  },
  {
    id: 2,
    billNo: "PUR-002",
    supplier: "XYZ Enterprises",
    date: "09-12-2026",
    amount: 8500,
    status: "Pending",
  },
  {
    id: 3,
    billNo: "PUR-003",
    supplier: "Patel Enterprise",
    date: "08-12-2026",
    amount: 15000,
    status: "Paid",
  },
];

const getPurchases = () => {
  try {
    const saved = localStorage.getItem("bill2excel_purchases");
    return saved ? JSON.parse(saved) : initialPurchases;
  } catch {
    return initialPurchases;
  }
};

function Purchase() {
  const [purchases, setPurchases] = useState(getPurchases);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [purchaseToDelete, setPurchaseToDelete] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem("bill2excel_products");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [formData, setFormData] = useState(() => ({
    billNo: "",
    supplier: "",
    date: new Date().toISOString().slice(0, 10),
    productId: "",
    quantity: "",
    price: "",
    status: "Paid",
  }));

  const filteredPurchases = purchases.filter(
    (purchase) =>
      purchase.billNo.toLowerCase().includes(search.toLowerCase()) ||
      purchase.supplier.toLowerCase().includes(search.toLowerCase())
  );
  const {
    currentItems: currentPurchases,
    currentPage,
    setCurrentPage,
    totalPages,
    startIndex,
    endIndex,
  } = usePaginatedItems(filteredPurchases);

  const totalPurchase = purchases.reduce(
    (total, purchase) => total + Number(purchase.amount),
    0
  );

  const suppliers = new Set(purchases.map((p) => p.supplier)).size;

  const selectedProduct = products.find(
    (product) => String(product.id) === formData.productId
  );
  const availableCapacity = selectedProduct
    ? Math.max(
        0,
        MAX_STOCK_QUANTITY - Number(selectedProduct.quantity)
      )
    : MAX_STOCK_QUANTITY;

  const totalAmount =
    Number(formData.quantity || 0) * Number(formData.price || 0);

  const downloadAllPurchases = () => {
    downloadCsvFile("All_Purchases.csv", [
      [
        "Purchase No.",
        "Supplier",
        "Date",
        "Amount",
        "Status",
        "Product",
        "Quantity",
        "Unit Price",
      ],
      ...purchases.map((purchase) => [
        purchase.billNo,
        purchase.supplier,
        purchase.date,
        purchase.amount,
        purchase.status,
        purchase.product,
        purchase.quantity,
        purchase.price,
      ]),
    ]);
  };

  const downloadPurchasePdf = async (purchase) => {
    setDownloadingId(purchase.id);
    setActionError("");
    try {
      await downloadRecordPdf("purchase", purchase);
    } catch (error) {
      setActionError(
        `Could not download ${purchase.billNo} as PDF: ${
          error instanceof Error ? error.message : "Unknown PDF error"
        }`
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const deletePurchase = () => {
    const updatedPurchases = purchases.filter(
      (purchase) => purchase.id !== purchaseToDelete.id
    );

    try {
      localStorage.setItem(
        "bill2excel_purchases",
        JSON.stringify(updatedPurchases)
      );
      setPurchases(updatedPurchases);
      setCurrentPage(1);
      setPurchaseToDelete(null);
      setActionError("");
    } catch (error) {
      setActionError(
        `Could not delete ${purchaseToDelete.billNo}: ${
          error instanceof Error ? error.message : "Unknown storage error"
        }`
      );
    }
  };

  const savePurchase = (e) => {
    e.preventDefault();

    if (purchases.some((p) => p.billNo.toLowerCase() === formData.billNo.trim().toLowerCase())) {
      alert("Purchase number already exists.");
      return;
    }

    if (!selectedProduct) {
      alert("Please select a product.");
      return;
    }

    const quantity = Number(formData.quantity);
    const price = Number(formData.price);

    if (!Number.isInteger(quantity) || quantity <= 0 || !Number.isFinite(price) || price < 0) {
      alert("Enter a valid quantity and price.");
      return;
    }

    if (Number(selectedProduct.quantity) + quantity > MAX_STOCK_QUANTITY) {
      alert(
        `This purchase would exceed the ${MAX_STOCK_QUANTITY}-unit stock limit. Only ${availableCapacity} more units can be added.`
      );
      return;
    }

    const newPurchase = {
      id: Date.now(),
      billNo: formData.billNo.trim(),
      supplier: formData.supplier.trim(),
      date: formData.date,
      amount: totalAmount,
      status: formData.status,
      product: selectedProduct.name,
      quantity,
      price,
    };

    const updatedPurchases = [...purchases, newPurchase];
    setPurchases(updatedPurchases);
    localStorage.setItem(
      "bill2excel_purchases",
      JSON.stringify(updatedPurchases)
    );

    // Increase inventory stock
    const updatedProducts = products.map((product) =>
      product.id === selectedProduct.id
        ? { ...product, quantity: Number(product.quantity) + quantity }
        : product
    );

    setProducts(updatedProducts);
    localStorage.setItem(
      "bill2excel_products",
      JSON.stringify(updatedProducts)
    );
    notifyInventoryUpdated();

    setFormData({
      billNo: "",
      supplier: "",
      date: new Date().toISOString().slice(0, 10),
      productId: "",
      quantity: "",
      price: "",
      status: "Paid",
    });

    setShowForm(false);
    alert("Purchase saved and inventory updated successfully!");
  };

  const inputStyle = {
    width: "100%",
    padding: "11px",
    border: "1px solid #d1d5db",
    borderRadius: "7px",
    marginTop: "6px",
    fontSize: "14px",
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
          <h2>Purchase Management</h2>
          <p>Manage your supplier purchases and purchase invoices.</p>
        </div>

        <div className="welcome-actions">
          <button
            type="button"
            className="add-button export-all-button"
            disabled={purchases.length === 0}
            onClick={downloadAllPurchases}
          >
            <Download size={18} />
            Download All Purchases
          </button>
          <button
            type="button"
            className="add-button"
            onClick={() => setShowForm(true)}
          >
            <Plus size={18} />
            Add Purchase
          </button>
        </div>
      </div>

      {showForm && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 9999,
          padding: "15px",
        }}>
          <div style={{
            background: "#fff",
            padding: "25px",
            borderRadius: "12px",
            width: "100%",
            maxWidth: "500px",
            maxHeight: "90vh",
            overflowY: "auto",
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "20px",
            }}>
              <h2>Add Purchase</h2>
              <button type="button" onClick={() => setShowForm(false)}>
                <X size={22} />
              </button>
            </div>

            <form onSubmit={savePurchase}>
              <label style={labelStyle}>
                Purchase Number
                <input
                  style={inputStyle}
                  name="billNo"
                  value={formData.billNo}
                  onChange={(e) => setFormData({ ...formData, billNo: e.target.value })}
                  placeholder="PUR-004"
                  required
                />
              </label>

              <label style={labelStyle}>
                Supplier Name
                <input
                  style={inputStyle}
                  name="supplier"
                  value={formData.supplier}
                  onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                  placeholder="Enter supplier name"
                  required
                />
              </label>

              <label style={labelStyle}>
                Purchase Date
                <input
                  style={inputStyle}
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </label>

              <label style={labelStyle}>
                Select Product
                <select
                  style={inputStyle}
                  value={formData.productId}
                  onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                  required
                >
                  <option value="">Choose product</option>
                  {products.map((product) => (
                    <option
                      key={product.id}
                      value={product.id}
                      disabled={
                        Number(product.quantity) >= MAX_STOCK_QUANTITY
                      }
                    >
                      {product.name} ({product.sku}){Number(product.quantity) >= MAX_STOCK_QUANTITY ? " - stock limit reached" : ""}
                    </option>
                  ))}
                </select>
              </label>

              <label style={labelStyle}>
                Quantity
                <input
                  style={inputStyle}
                  type="number"
                  min="1"
                  max={availableCapacity}
                  step="1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  required
                />
                <small>
                  {selectedProduct
                    ? `${availableCapacity} units of stock capacity remaining (maximum ${MAX_STOCK_QUANTITY}).`
                    : `Select a product. Maximum stock is ${MAX_STOCK_QUANTITY} units.`}
                </small>
              </label>

              <label style={labelStyle}>
                Purchase Price Per Unit (₹)
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                />
              </label>

              <div style={{
                background: "#eff6ff",
                padding: "12px",
                borderRadius: "8px",
                marginBottom: "15px",
                fontWeight: "600",
              }}>
                Total Amount: ₹{totalAmount.toLocaleString("en-IN")}
              </div>

              <label style={labelStyle}>
                Payment Status
                <select
                  style={inputStyle}
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                </select>
              </label>

              <button
                type="submit"
                className="add-button"
                style={{ width: "100%", justifyContent: "center", padding: "12px" }}
              >
                <Plus size={18} />
                Save Purchase
              </button>
            </form>
          </div>
        </div>
      )}

      {actionError && (
        <p className="bill-storage-error" role="alert">
          {actionError}
        </p>
      )}

      {purchaseToDelete && (
        <ConfirmDeleteDialog
          recordName={purchaseToDelete.billNo}
          onCancel={() => setPurchaseToDelete(null)}
          onConfirm={deletePurchase}
        />
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Total Purchases</p>
              <h2>₹{totalPurchase.toLocaleString("en-IN")}</h2>
            </div>
            <div className="stat-icon orange">
              <IndianRupee size={23} />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Total Purchase Bills</p>
              <h2>{purchases.length}</h2>
            </div>
            <div className="stat-icon purple">
              <FileText size={23} />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Suppliers</p>
              <h2>{suppliers}</h2>
            </div>
            <div className="stat-icon green">
              <ShoppingCart size={23} />
            </div>
          </div>
        </div>
      </div>

      <div className="bill-toolbar">
        <div className="bill-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search bill number or supplier..."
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
              <th>Purchase No.</th>
              <th>Supplier</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredPurchases.length > 0 ? (
              currentPurchases.map((purchase) => (
                <tr key={purchase.id}>
                  <td>{purchase.billNo}</td>
                  <td>{purchase.supplier}</td>
                  <td>{purchase.date}</td>
                  <td>₹{purchase.amount.toLocaleString("en-IN")}</td>
                  <td>
                    <span className={`status-badge ${purchase.status === "Paid" ? "completed" : "pending"}`}>
                      {purchase.status}
                    </span>
                  </td>
                  <td className="action-buttons">
                    <button
                      type="button"
                      title={`Download ${purchase.billNo} PDF`}
                      aria-label={`Download ${purchase.billNo} PDF`}
                      disabled={downloadingId === purchase.id}
                      onClick={() => downloadPurchasePdf(purchase)}
                    >
                      <Download size={17} />
                    </button>
                    <button
                      type="button"
                      title={`Delete ${purchase.billNo}`}
                      aria-label={`Delete ${purchase.billNo}`}
                      onClick={() => setPurchaseToDelete(purchase)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="no-bills">No purchases found.</td>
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
        totalItems={filteredPurchases.length}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}

export default Purchase;