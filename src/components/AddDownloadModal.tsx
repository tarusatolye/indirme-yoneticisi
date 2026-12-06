import React, { useState } from "react";
import { X, Link2 } from "lucide-react";
import { AddDownloadPayload } from "../types";
import { translations } from "../i18n";

interface AddDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (payload: AddDownloadPayload) => void;
  lang: "tr" | "en";
}

export const AddDownloadModal: React.FC<AddDownloadModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  lang,
}) => {
  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  const t = translations[lang].addModal;

  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [isVideo, setIsVideo] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    onAdd({
      url: url.trim(),
      fileName: fileName.trim() || undefined,
      isVideo,
    });

    setUrl("");
    setFileName("");
    setIsVideo(false);
    onClose();
  };

  const handleUrlChange = (val: string) => {
    setUrl(val);
    if (/youtube\.com|youtu\.be|vimeo\.com|twitter\.com|x\.com|tiktok\.com|instagram\.com/i.test(val)) {
      setIsVideo(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 modal-perde backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-n24272d border border-n3b424e rounded-xl w-full max-w-md shadow-2xl overflow-hidden text-nd4d8e2 text-fs-sm font-sans">
        {/* Header */}
        <div className="h-9 px-4 bg-n1e2126 border-b border-n323843 flex items-center justify-between select-none">
          <div className="flex items-center space-x-2">
            <Link2 size={16} className="text-blue-400" />
            <span className="font-medium text-nwhite">{t.title}</span>
          </div>
          <button
            onClick={onClose}
            aria-label={t.cancel}
            className="text-n8e95a5 hover:text-nwhite p-1 rounded hover:bg-n343a46 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
          <div className="space-y-1">
            <label className="text-n8e95a5 font-medium">{t.urlLabel}</label>
            <input
              type="url"
              required
              autoFocus
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="https://..."
              className="w-full bg-n181a1e border border-n343a46 rounded-md px-3 py-1.5 text-fs-sm text-nwhite placeholder-n6f7787 focus:outline-none focus:border-blue-500 tabular-nums transition-colors"
            />
          </div>

          <div className="space-y-1">
            <label className="text-n8e95a5 font-medium">{t.nameLabel}</label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="example.zip"
              className="w-full bg-n181a1e border border-n343a46 rounded-md px-3 py-1.5 text-fs-sm text-nwhite placeholder-n6f7787 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          <div className="pt-1">
            <label className="flex items-center space-x-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isVideo}
                onChange={(e) => setIsVideo(e.target.checked)}
                className="rounded bg-n181a1e border-n343a46 text-blue-600 focus:ring-0"
              />
              <span className="text-ncfd3dc">{t.isVideo}</span>
            </label>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-2 border-t border-n323843">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 bg-n2d323b hover:bg-n383e4a text-ncfd3dc rounded border border-n3b424e transition-colors"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-3.5 py-1 bg-[#2f6feb] hover:bg-[#255ec4] text-white rounded border border-[#3b75f2] transition-colors font-medium shadow-sm"
            >
              {t.start}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
