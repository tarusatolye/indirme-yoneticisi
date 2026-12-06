import React, { useEffect } from "react";
import { Dugme } from "./ayarlar";

interface ConfirmModalProps {
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ message, confirmLabel, cancelLabel, onConfirm, onCancel }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="indir-perde is-ust" onMouseDown={onCancel}>
      <div role="alertdialog" aria-modal="true" className="indir-modal is-dar" onMouseDown={(e) => e.stopPropagation()}>
        <div className="indir-modal-govde">
          <p className="indir-modal-metin">{message}</p>
          <div className="indir-modal-alt is-sade">
            <Dugme autoFocus onClick={onCancel}>{cancelLabel}</Dugme>
            <Dugme gorunum="tehlike" onClick={onConfirm}>{confirmLabel}</Dugme>
          </div>
        </div>
      </div>
    </div>
  );
};
