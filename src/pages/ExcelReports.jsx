import React from "react";
import { FileSpreadsheet, Download } from "lucide-react";

function ExcelReports() {
  const reports = [
    {
      title: "Bill Summary",
      description: "Download all bill records.",
      filename: "Bill_Summary.csv",
      headers: ["Bill No", "Company", "Date", "Amount", "Status"],
      data: [
        ["INV-001", "ABC Traders", "10-12-2026", 12500, "Completed"],
        ["INV-002", "XYZ Electronics", "09-12-2026", 8500, "Completed"],
        ["INV-003", "Patel Enterprise", "08-12-2026", 15000, "Pending"],
        ["INV-004", "Shree Traders", "07-12-2026", 6200, "Completed"],
      ],
    },
    {
      title: "Purchase Report",
      description: "Download supplier purchase records.",
      filename: "Purchase_Report.csv",
      headers: ["Purchase No", "Supplier", "Date", "Amount", "Status"],
      data: [
        ["PUR-001", "ABC Traders", "10-12-2026", 12500, "Paid"],
        ["PUR-002", "XYZ Enterprises", "09-12-2026", 8500, "Pending"],
        ["PUR-003", "Patel Enterprise", "08-12-2026", 15000, "Paid"],
      ],
    },
    {
      title: "Sales Report",
      description: "Download customer sales records.",
      filename: "Sales_Report.csv",
      headers: ["Sales No", "Customer", "Date", "Amount", "Status"],
      data: [
        ["SAL-001", "Rahul Patel", "10-12-2026", 15000, "Paid"],
        ["SAL-002", "Amit Shah", "09-12-2026", 8500, "Pending"],
        ["SAL-003", "Krishna Enterprise", "08-12-2026", 22000, "Paid"],
      ],
    },
    {
      title: "Inventory Report",
      description: "Download product and stock details.",
      filename: "Inventory_Report.csv",
      headers: [
        "Product ID",
        "Product",
        "Quantity",
        "Purchase Price",
        "Selling Price",
      ],
      data: [
        ["PRD-001", "Laptop", 15, 45000, 52000],
        ["PRD-002", "Wireless Mouse", 8, 400, 650],
        ["PRD-003", "Keyboard", 25, 700, 1000],
        ["PRD-004", "Monitor", 3, 8500, 10500],
      ],
    },
    {
      title: "GST Report",
      description: "Download GST invoice details.",
      filename: "GST_Report.csv",
      headers: [
        "Invoice No",
        "Customer",
        "Taxable Amount",
        "CGST",
        "SGST",
        "IGST",
        "Total Amount",
      ],
      data: [
        ["GST-001", "ABC Traders", 10000, 900, 900, 0, 11800],
        ["GST-002", "XYZ Enterprises", 20000, 1800, 1800, 0, 23600],
        ["GST-003", "Patel Enterprise", 15000, 0, 0, 2700, 17700],
      ],
    },
  ];

  const downloadCSV = (report) => {
    const rows = [report.headers, ...report.data];

    const csvContent = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = report.filename;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const buttonStyle = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
    width: "100%",
    padding: "12px 16px",
    marginTop: "20px",
    backgroundColor: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    visibility: "visible",
    opacity: 1,
  };

  return (
    <div style={{ padding: "25px", width: "100%" }}>
      <div style={{ marginBottom: "25px" }}>
        <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>
          Excel Reports
        </h1>

        <p style={{ color: "#64748b" }}>
          Download your business reports in Excel-compatible CSV format.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "20px",
        }}
      >
        {reports.map((report) => (
          <div
            key={report.title}
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "24px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
              minWidth: 0,
            }}
          >
            <div style={{ color: "#2563eb", marginBottom: "15px" }}>
              <FileSpreadsheet size={35} />
            </div>

            <h2 style={{ fontSize: "19px", marginBottom: "10px" }}>
              {report.title}
            </h2>

            <p style={{ color: "#64748b", fontSize: "14px" }}>
              {report.description}
            </p>

            <button
              type="button"
              style={buttonStyle}
              onClick={() => downloadCSV(report)}
            >
              <Download size={18} />
              Download CSV
            </button>
          </div>
        ))}
      </div>

      <p style={{ marginTop: "25px", color: "#64748b", fontSize: "13px" }}>
        Note: These reports currently contain sample data. Actual business
        records will be connected later.
      </p>
    </div>
  );
}

export default ExcelReports;