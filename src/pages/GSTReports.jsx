import { useState } from "react";
import {
  Search,
  Receipt,
  IndianRupee,
  FileText,
  TrendingUp,
} from "lucide-react";

function GSTReports() {
  const [search, setSearch] = useState("");

  const invoices = [
    {
      id: 1,
      invoiceNo: "GST-001",
      customer: "ABC Traders",
      date: "10-12-2026",
      taxable: 10000,
      cgst: 900,
      sgst: 900,
      igst: 0,
      total: 11800,
    },
    {
      id: 2,
      invoiceNo: "GST-002",
      customer: "XYZ Enterprises",
      date: "09-12-2026",
      taxable: 20000,
      cgst: 1800,
      sgst: 1800,
      igst: 0,
      total: 23600,
    },
    {
      id: 3,
      invoiceNo: "GST-003",
      customer: "Patel Enterprise",
      date: "08-12-2026",
      taxable: 15000,
      cgst: 0,
      sgst: 0,
      igst: 2700,
      total: 17700,
    },
  ];

  const filteredInvoices = invoices.filter(
    (invoice) =>
      invoice.invoiceNo.toLowerCase().includes(search.toLowerCase()) ||
      invoice.customer.toLowerCase().includes(search.toLowerCase())
  );

  const taxableAmount = invoices.reduce(
    (sum, invoice) => sum + invoice.taxable,
    0
  );

  const totalCGST = invoices.reduce(
    (sum, invoice) => sum + invoice.cgst,
    0
  );

  const totalSGST = invoices.reduce(
    (sum, invoice) => sum + invoice.sgst,
    0
  );

  const totalIGST = invoices.reduce(
    (sum, invoice) => sum + invoice.igst,
    0
  );

  const totalGST = totalCGST + totalSGST + totalIGST;

  const formatCurrency = (amount) =>
    `₹${amount.toLocaleString("en-IN")}`;

  return (
    <div className="dashboard-content">
      <div className="welcome-section">
        <div>
          <h2>GST Reports</h2>
          <p>View your GST collection and invoice tax details.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Taxable Amount</p>
              <h2>{formatCurrency(taxableAmount)}</h2>
            </div>
            <div className="stat-icon purple">
              <IndianRupee size={23} />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Total CGST</p>
              <h2>{formatCurrency(totalCGST)}</h2>
            </div>
            <div className="stat-icon orange">
              <Receipt size={23} />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Total SGST</p>
              <h2>{formatCurrency(totalSGST)}</h2>
            </div>
            <div className="stat-icon green">
              <Receipt size={23} />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Total IGST</p>
              <h2>{formatCurrency(totalIGST)}</h2>
            </div>
            <div className="stat-icon blue">
              <TrendingUp size={23} />
            </div>
          </div>
        </div>
      </div>

      <div className="stat-card" style={{ marginBottom: "25px" }}>
        <div className="stat-top">
          <div>
            <p>Total GST Amount</p>
            <h2>{formatCurrency(totalGST)}</h2>
          </div>
          <div className="stat-icon green">
            <IndianRupee size={23} />
          </div>
        </div>
      </div>

      <div className="bill-toolbar">
        <div className="bill-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search invoice or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="table-container">
        <table className="bills-table">
          <thead>
            <tr>
              <th>Invoice No.</th>
              <th>Customer</th>
              <th>Date</th>
              <th>Taxable Amount</th>
              <th>CGST</th>
              <th>SGST</th>
              <th>IGST</th>
              <th>Total</th>
            </tr>
          </thead>

          <tbody>
            {filteredInvoices.length > 0 ? (
              filteredInvoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td>{invoice.invoiceNo}</td>
                  <td>{invoice.customer}</td>
                  <td>{invoice.date}</td>
                  <td>{formatCurrency(invoice.taxable)}</td>
                  <td>{formatCurrency(invoice.cgst)}</td>
                  <td>{formatCurrency(invoice.sgst)}</td>
                  <td>{formatCurrency(invoice.igst)}</td>
                  <td>{formatCurrency(invoice.total)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="no-bills">
                  No invoices found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="demo-note">
        Demo GST data. Actual GST calculations and reports will be connected
        to your invoice records later.
      </p>
    </div>
  );
}

export default GSTReports;