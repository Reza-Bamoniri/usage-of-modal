import Modal from "./Modal";
import type { User } from "../types/user";

type DeleteConfirmModalProps = {
  user: User | null;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Confirmation dialog content; the actual portal happens in <Modal>. */
const DeleteConfirmModal = ({
  user,
  onConfirm,
  onCancel,
}: DeleteConfirmModalProps) => {
  const isOpen = user !== null;

  return (
    <Modal isOpen={isOpen} onClose={onCancel}>
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="delete-modal-title">Delete user?</h2>
        {user && (
          <p>
            Remove <strong>{user.name}</strong> ({user.email}) from the list?
            This action cannot be undone.
          </p>
        )}
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            Confirm
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default DeleteConfirmModal;
