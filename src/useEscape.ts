import { useEffect } from "react";

/** Modal açıkken Escape tuşu `onClose`'u çağırır (açılır liste kendi Escape'ini önce işler). */
export const useEscape = (acik: boolean, onClose: () => void) => {
  useEffect(() => {
    if (!acik) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [acik, onClose]);
};
