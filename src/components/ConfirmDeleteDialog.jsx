function ConfirmDeleteDialog({ recordName, onCancel, onConfirm }) {
  return (
    <div className="bill-modal-backdrop">
      <section
        className="bill-modal bill-delete-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="record-delete-title"
      >
        <h2 id="record-delete-title">Delete record?</h2>
        <p>Delete {recordName}? This cannot be undone.</p>
        <div className="bill-modal-actions">
          <button
            type="button"
            className="bill-modal-cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="bill-modal-delete"
            onClick={onConfirm}
          >
            Delete Record
          </button>
        </div>
      </section>
    </div>
  );
}

export default ConfirmDeleteDialog;
