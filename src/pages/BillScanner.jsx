import { useRef, useState } from "react";
import {
  UploadCloud,
  FileImage,
  FileText,
  X,
  ScanLine,
  CheckCircle,
  Plus,
  Download,
} from "lucide-react";

const isSupportedFile = (file) =>
  ["image/jpeg", "image/png", "application/pdf"].includes(file.type) ||
  /\.(jpe?g|png|pdf)$/i.test(file.name);

const toCsvCell = (value) => {
  const text = String(value ?? "");
  const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
};

function BillScanner() {
  const [files, setFiles] = useState([]);
  const [processedBills, setProcessedBills] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const handleFiles = (selectedFiles) => {
    const selected = Array.from(selectedFiles);
    const validFiles = selected.filter(isSupportedFile);
    const invalidCount = selected.length - validFiles.length;

    setError(
      invalidCount
        ? `${invalidCount} unsupported file${invalidCount === 1 ? "" : "s"} skipped. Choose JPG, PNG, or PDF files.`
        : ""
    );

    if (validFiles.length) {
      setFiles((previous) => [
        ...previous,
        ...validFiles.map((file) => ({
          id: crypto.randomUUID(),
          file,
          preview:
            file.type.startsWith("image/") ||
            /\.(jpe?g|png)$/i.test(file.name)
            ? URL.createObjectURL(file)
            : null,
        })),
      ]);
      setProcessedBills([]);
    }
  };

  const removeFile = (id) => {
    setFiles((previous) => {
      const selected = previous.find((item) => item.id === id);
      if (selected?.preview) URL.revokeObjectURL(selected.preview);
      return previous.filter((item) => item.id !== id);
    });
    setProcessedBills((previous) =>
      previous.filter((bill) => bill.fileId !== id)
    );
  };

  const updateProcessedBill = (fileId, field, value) => {
    setProcessedBills((previous) =>
      previous.map((bill) =>
        bill.fileId === fileId ? { ...bill, [field]: value } : bill
      )
    );
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    handleFiles(event.dataTransfer.files);
  };

  const processBills = async () => {
    if (!files.length || processing) return;

    setProcessing(true);
    setError("");
    setProcessedBills([]);
    setProgress("Preparing local OCR engine...");

    let worker;
    const results = [];
    const failures = [];

    try {
      const [{ createWorker }, { processBillFile }] = await Promise.all([
        import("tesseract.js"),
        import("../utils/billOcr"),
      ]);
      worker = await createWorker("eng", 1, {
        logger: ({ status, progress: workerProgress }) => {
          const percentage =
            typeof workerProgress === "number"
              ? ` ${Math.round(workerProgress * 100)}%`
              : "";
          setProgress(`${status}${percentage}`);
        },
      });

      for (const [index, item] of files.entries()) {
        setProgress(
          `Processing ${item.file.name} (${index + 1}/${files.length})`
        );

        try {
          const bill = await processBillFile(
            item.file,
            worker,
            (page, total) => {
              setProgress(
                `Reading ${item.file.name} — page ${page} of ${total}`
              );
            }
          );
          results.push({ ...bill, fileId: item.id });
        } catch (processingError) {
          failures.push(
            `${item.file.name}: ${
              processingError instanceof Error
                ? processingError.message
                : "Unknown processing error"
            }`
          );
        }
      }

      setProcessedBills(results);
      if (failures.length) {
        setError(`Could not process ${failures.join("; ")}`);
      }
    } catch (processingError) {
      setError(
        `Could not start OCR: ${
          processingError instanceof Error
            ? processingError.message
            : "Unknown processing error"
        }`
      );
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch (terminationError) {
          setError(
            `OCR finished, but its worker could not shut down: ${
              terminationError instanceof Error
                ? terminationError.message
                : "Unknown worker error"
            }`
          );
        }
      }
      setProcessing(false);
      setProgress("");
    }
  };

  const downloadCsv = () => {
    const rows = [
      [
        "File",
        "Bill Number",
        "Supplier",
        "Date",
        "Amount",
        "OCR Confidence (%)",
        "Extracted Text",
      ],
      ...processedBills.map((bill) => [
        bill.fileName,
        bill.billNumber,
        bill.supplier,
        bill.date,
        bill.amount,
        bill.confidence,
        bill.text,
      ]),
    ];
    const csv = rows.map((row) => row.map(toCsvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" })
    );
    const link = document.createElement("a");

    link.href = url;
    link.download = "processed-bills.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const clearFiles = () => {
    files.forEach((item) => {
      if (item.preview) URL.revokeObjectURL(item.preview);
    });
    setFiles([]);
    setProcessedBills([]);
    setError("");
  };

  return (
    <div className="scanner-page">
      <div className="scanner-heading">
        <div>
          <h2>Bill Scanner</h2>
          <p>
            Upload bills and extract invoice details into an Excel-compatible
            file.
          </p>
        </div>
      </div>

      <div
        className={`upload-box ${dragging ? "dragging" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <div className="upload-icon">
          <UploadCloud size={38} />
        </div>

        <h3>Upload your bills</h3>
        <p>Drag and drop your files here, or click the button below.</p>

        <button
          type="button"
          className="browse-button"
          disabled={processing}
          onClick={() => fileInputRef.current?.click()}
        >
          <Plus size={18} />
          Browse Files
        </button>

        <input
          type="file"
          hidden
          multiple
          accept=".jpg,.jpeg,.png,.pdf"
          ref={fileInputRef}
          onChange={(event) => {
            handleFiles(event.target.files);
            event.target.value = "";
          }}
        />

        <small>Supported formats: JPG, JPEG, PNG, PDF</small>
      </div>

      <div className="upload-info">
        <div>
          <FileImage size={22} />
          <span>Image Bills</span>
        </div>
        <div>
          <FileText size={22} />
          <span>PDF Invoices</span>
        </div>
        <div>
          <ScanLine size={22} />
          <span>On-device OCR (English; handwriting may need review)</span>
        </div>
      </div>

      {error && (
        <p className="scanner-error" role="alert">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <div className="uploaded-section">
          <div className="uploaded-heading">
            <div>
              <h3>Uploaded Files ({files.length})</h3>
              <p>Review your files before processing.</p>
            </div>

            <button
              type="button"
              className="clear-button"
              disabled={processing}
              onClick={clearFiles}
            >
              Clear All
            </button>
          </div>

          <div className="file-grid">
            {files.map((item) => (
              <div className="file-card" key={item.id}>
                <button
                  type="button"
                  className="remove-file"
                  disabled={processing}
                  aria-label={`Remove ${item.file.name}`}
                  onClick={() => removeFile(item.id)}
                >
                  <X size={17} />
                </button>

                {item.preview ? (
                  <img src={item.preview} alt={item.file.name} />
                ) : (
                  <div className="pdf-preview">
                    <FileText size={45} />
                    <span>PDF</span>
                  </div>
                )}

                <div className="file-details">
                  <strong>{item.file.name}</strong>
                  <small>{(item.file.size / 1024).toFixed(1)} KB</small>
                </div>

                <div className="file-success">
                  <CheckCircle size={16} />
                  Ready for OCR
                </div>
              </div>
            ))}
          </div>

          {processing && (
            <p className="process-progress" role="status" aria-live="polite">
              <span className="spinner" />
              {progress}
            </p>
          )}

          <button
            type="button"
            className="process-button"
            disabled={processing}
            onClick={processBills}
          >
            <ScanLine size={20} />
            {processing ? "Processing..." : "Process Bills"}
          </button>

          {processedBills.length > 0 && (
            <div className="processed-results">
              <div className="uploaded-heading">
                <div>
                  <h3>Extracted Bill Details</h3>
                  <p>
                    Handwriting recognition can be imperfect. Review and edit
                    these fields before downloading.
                  </p>
                </div>
                <button
                  type="button"
                  className="browse-button"
                  onClick={downloadCsv}
                >
                  <Download size={18} />
                  Download CSV
                </button>
              </div>

              <div className="table-wrapper">
                <table className="processed-bills-table">
                  <thead>
                    <tr>
                      <th>File</th>
                      <th>Bill Number</th>
                      <th>Supplier</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>OCR Confidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {processedBills.map((bill) => (
                      <tr key={bill.fileId}>
                        <td>{bill.fileName}</td>
                        <td>
                          <input
                            className="ocr-field-input"
                            type="text"
                            aria-label={`Bill number for ${bill.fileName}`}
                            placeholder="Not detected"
                            value={bill.billNumber}
                            onChange={(event) =>
                              updateProcessedBill(
                                bill.fileId,
                                "billNumber",
                                event.target.value
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="ocr-field-input"
                            type="text"
                            aria-label={`Supplier for ${bill.fileName}`}
                            placeholder="Not detected"
                            value={bill.supplier}
                            onChange={(event) =>
                              updateProcessedBill(
                                bill.fileId,
                                "supplier",
                                event.target.value
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="ocr-field-input"
                            type="text"
                            aria-label={`Date for ${bill.fileName}`}
                            placeholder="Not detected"
                            value={bill.date}
                            onChange={(event) =>
                              updateProcessedBill(
                                bill.fileId,
                                "date",
                                event.target.value
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="ocr-field-input"
                            type="text"
                            inputMode="decimal"
                            aria-label={`Amount for ${bill.fileName}`}
                            placeholder="Not detected"
                            value={bill.amount}
                            onChange={(event) =>
                              updateProcessedBill(
                                bill.fileId,
                                "amount",
                                event.target.value
                              )
                            }
                          />
                        </td>
                        <td>
                          <span
                            className={`ocr-confidence ${
                              bill.confidence >= 70 ? "good" : "review"
                            }`}
                          >
                            {bill.confidence}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {processedBills.map((bill) => (
                <details className="ocr-text" key={`${bill.fileId}-text`}>
                  <summary>OCR text — {bill.fileName}</summary>
                  <pre>{bill.text || "No text could be recognized."}</pre>
                </details>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default BillScanner;
