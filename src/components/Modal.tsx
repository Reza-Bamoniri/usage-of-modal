import { type ReactNode } from "react";
import { createPortal } from "react-dom";

type ModalProps = {
  /** When false, nothing is portaled (modal is closed) */
  isOpen: boolean;
  children: ReactNode;
  onClose: () => void;
};

/**
 * Renders children into #modal-root via React Portal.
 *
 * createPortal(children, domNode) tells React:
 *   1. Keep this subtree in the SAME React component tree (state/events bubble normally).
 *   2. But paint the DOM nodes into domNode instead of the parent's DOM location.
 */
const Modal = ({ isOpen, children, onClose }: ModalProps) => {
  if (!isOpen) return null;

  const modalRoot = document.getElementById("modal-root");
  if (!modalRoot) {
    console.error("Portal target #modal-root was not found in index.html");
    return null;
  }

  return createPortal(
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      {children}
    </div>,
    modalRoot,
  );
};

export default Modal;
