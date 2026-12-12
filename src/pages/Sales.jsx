import { useState } from "react";
import {
  Plus,
  Search,
  IndianRupee,
  Users,
  FileText,
  Download,
  Trash2,
} from "lucide-react";
import ConfirmDeleteDialog from "../components/ConfirmDeleteDialog";
import Pagination from "../components/Pagination";
import { downloadRecordPdf } from "../utils/recordPdf";
import { downloadCsvFile } from "../utils/downloadCsv";
import { usePaginatedItems } from "../hooks/usePaginatedItems";

const SALES_STORAGE_KEY = "bill2excel_sales";

const initialSales = [
  {
    id: 1,
    invoiceNo: "SAL-001",
    customer: "Rahul Patel",
    date: "10-12-2026",
    amount: 15000,
    status: "Paid",
  },
  {
    id: 2,
    invoiceNo: "SAL-002",
    customer: "Amit Shah",
    date: "09-12-2026",
    amount: 8500,
    status: "Pending",
  },
  {
    id: 3,
    invoiceNo: "SAL-003",
    customer: "Krishna Enterprise",
    date: "08-12-2026",
    amount: 22000,
    status: "Paid",
  },
];

const getInitialSales = () => {
  try {
    const savedSales = localStorage.getItem(SALES_STORAGE_KEY);
    if (savedSales === null) return { sales: initialSales, error: "" };

    const parsedSales = JSON.parse(savedSales);
    if (!Array.isArray(parsedSales)) {
      throw new Error("Saved sales data is not a list.");
    }

    return { sales: parsedSales, error: "" };
  } catch (error) {
    return {
      sales: initialSales,
      error: `Could not load saved sales: ${
        error instanceof Error ? error.message : "Unknown storage error"
      }`,
    };
  }
};

function Sales() {
  const [initialState] = useState(getInitialSales);
  const [sales, setSales] = useState(initialState.sales);
  const [storageError, setStorageError] = useState(initialState.error);
  const [search, setSearch] = useState("");
  const [saleToDelete, setSaleToDelete] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredSales = sales.filter(
    (sale) =>
      sale.invoiceNo.toLocaleLowerCase().includes(normalizedSearch) ||
      sale.customer.toLocaleLowerCase().includes(normalizedSearch) ||
      sale.date.toLocaleLowerCase().includes(normalizedSearch) ||
      String(sale.amount).includes(normalizedSearch) ||
      sale.status.toLocaleLowerCase().includes(normalizedSearch)
  );
  const {
    currentItems: currentSales,
    currentPage,
    setCurrentPage,
    totalPages,
    startIndex,
    endIndex,
  } = usePaginatedItems(filteredSales);

  const totalSales = sales.reduce(
    (total, sale) => total + Number(sale.amount),
    0
  );
  const totalCustomers = new Set(sales.map((sale) => sale.customer)).size;

  const downloadAllSales = () => {
    downloadCsvFile("All_Sales.csv", [
      [
        "Invoice No.",
        "Customer",
        "Date",
        "Amount",
        "Status",
        "Product",
        "Quantity",
        "Unit Price",
      ],
      ...sales.map((sale) => [
        sale.invoiceNo,
        sale.customer,
        sale.date,
        sale.amount,
        sale.status,
        sale.product,
        sale.quantity,
        sale.price,
      ]),
    ]);
  };

  const downloadSalePdf = async (sale) => {
    setDownloadingId(sale.id);
    setStorageError("");
    try {
      await downloadRecordPdf("sale", sale);
    } catch (error) {
      setStorageError(
        `Could not download ${sale.invoiceNo} as PDF: ${
          error instanceof Error ? error.message : "Unknown PDF error"
        }`
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const deleteSale = () => {
    const updatedSales = sales.filter((sale) => sale.id !== saleToDelete.id);

    try {
      localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(updatedSales));
      setSales(updatedSales);
      setCurrentPage(1);
      setSaleToDelete(null);
      setStorageError("");
    } catch (error) {
      setStorageError(
        `Could not delete ${saleToDelete.invoiceNo}: ${
          error instanceof Error ? error.message : "Unknown storage error"
        }`
      );
    }
  };

  return (
    <div className="dashboard-content">
      <div className="welcome-section">
        <div>
          <h2>Sales Management</h2>
          <p>Manage your customer sales and invoices.</p>
        </div>

        <div className="welcome-actions">
          <button
            type="button"
            className="add-button export-all-button"
            disabled={sales.length === 0}
            onClick={downloadAllSales}
          >
            <Download size={18} />
            Download All Sales
          </button>
          <button type="button" className="add-button">
            <Plus size={18} />
            Add Sale
          </button>
        </div>
      </div>

      {storageError && (
        <p className="bill-storage-error" role="alert">
          {storageError}
        </p>
      )}

      {saleToDelete && (
        <ConfirmDeleteDialog
          recordName={saleToDelete.invoiceNo}
          onCancel={() => setSaleToDelete(null)}
          onConfirm={deleteSale}
        />
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Total Sales</p>
              <h2>₹{totalSales.toLocaleString("en-IN")}</h2>
            </div>
            <div className="stat-icon green">
              <IndianRupee size={23} />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Total Sales Bills</p>
              <h2>{sales.length}</h2>
            </div>
            <div className="stat-icon purple">
              <FileText size={23} />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Total Customers</p>
              <h2>{totalCustomers}</h2>
            </div>
            <div className="stat-icon orange">
              <Users size={23} />
            </div>
          </div>
        </div>
      </div>

      <div className="bill-toolbar">
        <div className="bill-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search invoice, customer, date, amount, or status..."
            aria-label="Search sales"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        <span className="bill-count" aria-live="polite">
          Showing {filteredSales.length} of {sales.length} sales
        </span>
      </div>

      <div className="table-container">
        <table className="bills-table">
          <thead>
            <tr>
              <th>Invoice No.</th>
              <th>Customer</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredSales.length > 0 ? (
              currentSales.map((sale) => (
                <tr key={sale.id}>
                  <td>{sale.invoiceNo}</td>
                  <td>{sale.customer}</td>
                  <td>{sale.date}</td>
                  <td>₹{Number(sale.amount).toLocaleString("en-IN")}</td>
                  <td>
                    <span
                      className={`status-badge ${
                        sale.status === "Paid" ? "completed" : "pending"
                      }`}
                    >
                      {sale.status}
                    </span>
                  </td>
                  <td className="action-buttons">
                    <button
                      type="button"
                      title={`Download ${sale.invoiceNo} PDF`}
                      aria-label={`Download ${sale.invoiceNo} PDF`}
                      disabled={downloadingId === sale.id}
                      onClick={() => downloadSalePdf(sale)}
                    >
                      <Download size={17} />
                    </button>
                    <button
                      type="button"
                      title={`Delete ${sale.invoiceNo}`}
                      aria-label={`Delete ${sale.invoiceNo}`}
                      onClick={() => setSaleToDelete(sale)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="no-bills">
                  No sales found.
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
        totalItems={filteredSales.length}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}

export default Sales;
