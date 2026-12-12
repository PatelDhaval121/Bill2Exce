import { useState } from "react";
import { Search, Eye, Download, Trash2, X } from "lucide-react";
import Pagination from "../components/Pagination";
import { downloadCsvFile } from "../utils/downloadCsv";
import { usePaginatedItems } from "../hooks/usePaginatedItems";

const STORAGE_KEY = "bill2excel_bills";

const sampleBills = [
  {
    id: 1,
    billNo: "INV-001",
    company: "ABC Traders",
    date: "10-12-2026",
    amount: 12500,
    status: "Completed",
  },
  {
    id: 2,
    billNo: "INV-002",
    company: "XYZ Electronics",
    date: "09-12-2026",
    amount: 8500,
    status: "Completed",
  },
  {
    id: 3,
    billNo: "INV-003",
    company: "Patel Enterprise",
    date: "08-12-2026",
    amount: 15000,
    status: "Pending",
  },
  {
    id: 4,
    billNo: "INV-004",
    company: "Shree Traders",
    date: "07-12-2026",
    amount: 6200,
    status: "Completed",
  },
];

const getInitialState = () => {
  try {
    const savedBills = localStorage.getItem(STORAGE_KEY);
    if (savedBills === null) return { bills: sampleBills, error: "" };

    const parsedBills = JSON.parse(savedBills);
    if (!Array.isArray(parsedBills)) {
      throw new Error("Saved bill data is not a list.");
    }

    return { bills: parsedBills, error: "" };
  } catch (error) {
    return {
      bills: sampleBills,
      error: `Could not load saved bills: ${
        error instanceof Error ? error.message : "Unknown storage error"
      }`,
    };
  }
};

const getSearchableValues = (bill) => [
  bill.billNo,
  bill.company ?? bill.supplier,
  bill.date,
  bill.amount,
  Number(bill.amount || 0).toLocaleString("en-IN"),
  bill.status,
  bill.text,
];

function AllBills() {
  const [initialState] = useState(getInitialState);
  const [bills, setBills] = useState(initialState.bills);
  const [search, setSearch] = useState("");
  const [selectedBill, setSelectedBill] = useState(null);
  const [billToDelete, setBillToDelete] = useState(null);
  const [storageError, setStorageError] = useState(initialState.error);

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredBills = bills.filter((bill) =>
    getSearchableValues(bill).some((value) =>
      String(value ?? "").toLocaleLowerCase().includes(normalizedSearch)
    )
  );
  const {
    currentItems: currentBills,
    currentPage,
    setCurrentPage,
    totalPages,
    startIndex,
    endIndex,
  } = usePaginatedItems(filteredBills);

  const downloadAllBills = () => {
    downloadCsvFile("All_Bills.csv", [
      ["Bill No.", "Company", "Date", "Amount", "Status", "Extracted Text"],
      ...bills.map((bill) => [
        bill.billNo,
        bill.company ?? bill.supplier,
        bill.date,
        bill.amount,
        bill.status,
        bill.text,
      ]),
    ]);
  };

  const downloadBill = (bill) => {
    const fileName = String(bill.billNo || "bill").replace(
      /[^a-z0-9_-]/gi,
      "_"
    );
    downloadCsvFile(`${fileName}.csv`, [
      ["Bill No.", "Company", "Date", "Amount", "Status", "Extracted Text"],
      [
        bill.billNo,
        bill.company ?? bill.supplier,
        bill.date,
        bill.amount,
        bill.status,
        bill.text,
      ],
    ]);
  };

  const deleteBill = () => {
    const updatedBills = bills.filter((bill) => bill.id !== billToDelete.id);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedBills));
      setBills(updatedBills);
      setCurrentPage(1);
      setBillToDelete(null);
      setStorageError("");
    } catch (error) {
      setStorageError(
        `Could not delete the bill: ${
          error instanceof Error ? error.message : "Unknown storage error"
        }`
      );
    }
  };

  return (
    <div className="dashboard-content">
      <div className="page-heading">
        <div>
          <h1>All Bills</h1>
          <p>Manage, search, download, and view your processed bills.</p>
        </div>
        <button
          type="button"
          className="add-button export-all-button"
          disabled={bills.length === 0}
          onClick={downloadAllBills}
        >
          <Download size={18} />
          Download All Bills
        </button>
      </div>

      {storageError && (
        <p className="bill-storage-error" role="alert">
          {storageError}
        </p>
      )}

      <div className="bill-toolbar">
        <label className="bill-search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search bills</span>
          <input
            type="search"
            placeholder="Search bill number, company, date, amount, or status..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
          />
          {search && (
            <button
              type="button"
              className="clear-search"
              aria-label="Clear search"
              onClick={() => {
                setSearch("");
                setCurrentPage(1);
              }}
            >
              <X size={16} />
            </button>
          )}
        </label>

        <span className="bill-count" aria-live="polite">
          Showing {filteredBills.length} of {bills.length} bills
        </span>
      </div>

      <div className="table-container">
        <table className="bills-table">
          <thead>
            <tr>
              <th>Bill No.</th>
              <th>Company</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredBills.length > 0 ? (
              currentBills.map((bill) => (
                <tr key={bill.id}>
                  <td>{bill.billNo || "—"}</td>
                  <td>{bill.company ?? bill.supplier ?? "—"}</td>
                  <td>{bill.date || "—"}</td>
                  <td>
                    {bill.amount === "" || bill.amount == null
                      ? "—"
                      : `₹${Number(bill.amount).toLocaleString("en-IN")}`}
                  </td>
                  <td>
                    <span
                      className={`status-badge ${
                        bill.status === "Completed" || bill.status === "Paid"
                          ? "completed"
                          : "pending"
                      }`}
                    >
                      {bill.status || "Processed"}
                    </span>
                  </td>
                  <td className="action-buttons">
                    <button
                      type="button"
                      title="View bill details"
                      aria-label={`View ${bill.billNo || "bill"} details`}
                      onClick={() => setSelectedBill(bill)}
                    >
                      <Eye size={17} />
                    </button>
                    <button
                      type="button"
                      title="Download bill CSV"
                      aria-label={`Download ${bill.billNo || "bill"}`}
                      onClick={() => downloadBill(bill)}
                    >
                      <Download size={17} />
                    </button>
                    <button
                      type="button"
                      title="Delete bill"
                      aria-label={`Delete ${bill.billNo || "bill"}`}
                      onClick={() => setBillToDelete(bill)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="no-bills">
                  {search
                    ? `No bills match "${search}".`
                    : "No bills available."}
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
        totalItems={filteredBills.length}
        onPageChange={setCurrentPage}
      />

      {selectedBill && (
        <div className="bill-modal-backdrop">
          <section
            className="bill-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bill-details-title"
          >
            <div className="bill-modal-heading">
              <div>
                <h2 id="bill-details-title">Bill Details</h2>
                <p>{selectedBill.billNo || "Bill"}</p>
              </div>
              <button
                type="button"
                className="bill-modal-close"
                aria-label="Close bill details"
                onClick={() => setSelectedBill(null)}
              >
                <X size={20} />
              </button>
            </div>

            <dl className="bill-details-list">
              <div>
                <dt>Company</dt>
                <dd>{selectedBill.company ?? selectedBill.supplier ?? "—"}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{selectedBill.date || "—"}</dd>
              </div>
              <div>
                <dt>Amount</dt>
                <dd>
                  {selectedBill.amount == null || selectedBill.amount === ""
                    ? "—"
                    : `₹${Number(selectedBill.amount).toLocaleString("en-IN")}`}
                </dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{selectedBill.status || "Processed"}</dd>
              </div>
            </dl>

            {selectedBill.text && (
              <details className="bill-ocr-details">
                <summary>Extracted OCR text</summary>
                <pre>{selectedBill.text}</pre>
              </details>
            )}

            <button
              type="button"
              className="bill-modal-done"
              onClick={() => setSelectedBill(null)}
            >
              Done
            </button>
          </section>
        </div>
      )}

      {billToDelete && (
        <div className="bill-modal-backdrop">
          <section
            className="bill-modal bill-delete-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-bill-title"
          >
            <h2 id="delete-bill-title">Delete bill?</h2>
            <p>
              Delete {billToDelete.billNo || "this bill"}? This cannot be undone.
            </p>
            <div className="bill-modal-actions">
              <button
                type="button"
                className="bill-modal-cancel"
                onClick={() => setBillToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="bill-modal-delete"
                onClick={deleteBill}
              >
                Delete Bill
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default AllBills;
