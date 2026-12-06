import React, { useState } from "react";
import { X, Link2 } from "lucide-react";
import { AddDownloadPayload } from "../types";
import { translations } from "../i18n";
import { Anahtar, Dugme, SimgeDugmesi } from "./ayarlar";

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

  if (!isOpen) return null;

  return (
    <div className="indir-perde tarus-ayar-alan">
      <div className="indir-modal is-orta">
        <div className="indir-modal-bas">
          <div className="indir-modal-baslik">
            <Link2 aria-hidden="true" />
            <span>{t.title}</span>
          </div>
          <SimgeDugmesi simge={X} etiket={t.cancel} onClick={onClose} />
        </div>

        <form onSubmit={handleSubmit} className="indir-modal-govde">
          <label className="indir-alan">
            <span className="indir-alan-etiket">{t.urlLabel}</span>
            <input
              type="url"
              required
              autoFocus
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="https://..."
              className="tarus-input"
            />
          </label>

          <label className="indir-alan">
            <span className="indir-alan-etiket">{t.nameLabel}</span>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="example.zip"
              className="tarus-input"
            />
          </label>

          <div className="indir-alan-satir">
            <span className="indir-alan-etiket">{t.isVideo}</span>
            <Anahtar acik={isVideo} onDegis={setIsVideo} etiket={t.isVideo} />
          </div>

          <div className="indir-modal-alt">
            <Dugme onClick={onClose}>{t.cancel}</Dugme>
            <Dugme type="submit" gorunum="birincil">{t.start}</Dugme>
          </div>
        </form>
      </div>
    </div>
  );
};
