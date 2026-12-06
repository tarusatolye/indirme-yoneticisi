import React, { useState } from "react";
import { X, Check, Pause, Play, FolderOpen } from "lucide-react";
import { DownloadItem } from "../types";
import { translations } from "../i18n";
import { Anahtar, Dugme, SimgeDugmesi } from "./ayarlar";

interface DownloadDetailModalProps {
  item: DownloadItem | null;
  onClose: () => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onOpenFolder: (path: string) => void;
  lang: "tr" | "en";
}

export const SegmentsModal: React.FC<DownloadDetailModalProps> = ({
  item,
  onClose,
  onPause,
  onResume,
  onCancel,
  onOpenFolder,
  lang,
}) => {
  const [showDetails, setShowDetails] = useState(true);
  const [autoClose, setAutoClose] = useState(false);
  const t = translations[lang];

  React.useEffect(() => {
    if (autoClose && item && item.state === "completed") {
      const timer = setTimeout(() => {
        onClose();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [autoClose, item?.state, onClose]);

  if (!item) return null;

  const pct = item.totalBytes > 0
    ? Math.min(100, Math.round((item.receivedBytes / item.totalBytes) * 100))
    : 0;

  const formatSize = (bytes: number) => {
    if (!bytes || bytes <= 0) return "-";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1).replace(".", ",") + " MB";
    return (bytes / (1024 * 1024 * 1024)).toFixed(2).replace(".", ",") + " GB";
  };

  const formatSpeed = (bytesPerSec: number) => {
    if (!bytesPerSec || bytesPerSec <= 0) return "-";
    if (bytesPerSec < 1024) return bytesPerSec.toFixed(0) + " B/s";
    if (bytesPerSec < 1024 * 1024) return (bytesPerSec / 1024).toFixed(1).replace(".", ",") + " KB/s";
    return (bytesPerSec / (1024 * 1024)).toFixed(1).replace(".", ",") + " MB/s";
  };

  const formatTimeLeft = () => {
    if (item.state !== "downloading" || item.speed <= 0 || item.totalBytes <= 0) return "-";
    const remainingBytes = item.totalBytes - item.receivedBytes;
    if (remainingBytes <= 0) return "-";
    const seconds = Math.ceil(remainingBytes / item.speed);
    if (seconds < 60) return `${seconds} s`;
    const minutes = Math.floor(seconds / 60);
    const remSec = seconds % 60;
    return `${minutes} m ${remSec} s`;
  };

  // Generate segments display with full support for concurrent multi-source download
  const displaySegments = item.segments && item.segments.length > 0
    ? item.segments.map((s, i) => {
        const rec = s.received ?? (s as any).downloaded ?? 0;
        const chunkLen = s.end > s.start ? s.end - s.start + 1 : 1;
        return {
          index: i,
          start: s.start || 0,
          end: s.end || 0,
          received: rec,
          active: s.active ?? (item.state === "downloading" && rec < chunkLen),
        };
      })
    : Array.from({ length: 8 }, (_, i) => {
        const segCount = 8;
        const chunkSize = item.totalBytes > 0 ? Math.floor(item.totalBytes / segCount) : 0;
        const start = i * chunkSize;
        const end = i === segCount - 1 ? (item.totalBytes || 1) - 1 : (i + 1) * chunkSize - 1;
        const segLen = Math.max(1, end - start + 1);
        const baseRec = item.totalBytes > 0
          ? Math.min(segLen, Math.floor((item.receivedBytes / item.totalBytes) * segLen))
          : Math.floor(item.receivedBytes / segCount);
        return {
          index: i,
          start,
          end,
          received: baseRec,
          active: item.state === "downloading" && baseRec < segLen,
        };
      });

  const durumSinifi = item.state === "completed" ? "is-bitti" : item.state === "downloading" ? "is-aktif" : item.state === "failed" ? "is-hata" : "";
  const bilgi = (etiket: string, deger: React.ReactNode, sinif = "") => (
    <>
      <div className="indir-bilgi-etiket">{etiket}</div>
      <div className={`indir-bilgi-deger ${sinif}`.trim()}>{deger}</div>
    </>
  );

  return (
    <div className="indir-perde tarus-ayar-alan">
      <div className="indir-modal is-genis">
        <div className="indir-modal-bas">
          <div className="indir-modal-baslik">
            <span className="indir-sayi">{pct}%</span>
            <span className="indir-soluk">·</span>
            <span className="indir-kes">{item.fileName}</span>
          </div>
          <SimgeDugmesi simge={X} etiket={translations[lang].extensionModal.close} onClick={onClose} />
        </div>

        <div className="indir-modal-govde">
          <div className="indir-bilgi">
            {bilgi(t.detail.url, item.url, "indir-kes indir-secilebilir")}
            {bilgi(t.detail.status, <span className={`indir-durum ${durumSinifi}`}>{item.state === "downloading" ? t.detail.receivingData : t.status[item.state]}</span>)}
            {bilgi(t.detail.fileSize, formatSize(item.totalBytes))}
            {bilgi(t.detail.downloaded, `${formatSize(item.receivedBytes)} (${pct}%)`)}
            {bilgi(t.detail.transferRate, formatSpeed(item.speed))}
            {bilgi(t.detail.timeLeft, formatTimeLeft())}
            {bilgi(t.detail.resumeCapability, item.supportsRanges || item.totalBytes > 0 ? t.detail.yes : t.detail.no)}
            {bilgi(t.detail.saveTo, item.savePath, "indir-kes indir-secilebilir indir-soluk")}
          </div>

          {/* Primary Progress Bar */}
          <div className="indir-ilerleme is-kalin">
            <div className="indir-ilerleme-dolgu" style={{ width: `${pct}%` }} />
          </div>

          {/* Action Row */}
          <div className="indir-eylem-satiri">
            <div className="indir-eylem-grup">
              <Dugme onClick={() => setShowDetails(!showDetails)}>{showDetails ? t.detail.hideDetails : t.detail.showDetails}</Dugme>
              <div className="indir-alan-satir">
                <Anahtar acik={autoClose} onDegis={setAutoClose} etiket={t.detail.closeWhenCompleted} />
                <span className="indir-soluk">{t.detail.closeWhenCompleted}</span>
              </div>
            </div>

            <div className="indir-eylem-grup">
              {item.state === "downloading" ? (
                <Dugme onClick={() => onPause(item.id)}>{t.detail.pause}</Dugme>
              ) : item.state === "paused" ? (
                <Dugme gorunum="birincil" onClick={() => onResume(item.id)}>{t.detail.resume}</Dugme>
              ) : null}

              {item.state === "completed" ? (
                <Dugme onClick={() => onOpenFolder(item.savePath)}>{t.detail.showInFolder}</Dugme>
              ) : (
                <Dugme onClick={() => onCancel(item.id)}>{t.detail.cancel}</Dugme>
              )}
            </div>
          </div>

          {/* Details Section (Connection Segment Bar & Table) */}
          {showDetails && (
            <div className="indir-modal-ek">
              <div className="indir-baslik-ortali">{t.detail.connectionsTitle}</div>

              {/* IDM Segment Visualizer Bar matching docs/detail.png */}
              <div className="indir-segment-cubuk">
                {displaySegments.map((seg, i) => {
                  const chunkLen = seg.end > seg.start ? seg.end - seg.start : 1;
                  const segPct = Math.min(100, Math.round((seg.received / chunkLen) * 100));
                  return (
                    <div key={i} className="indir-segment">
                      <div className="indir-ilerleme-dolgu" style={{ width: `${segPct}%` }} />
                    </div>
                  );
                })}
              </div>

              {/* Connections Table */}
              <div className="indir-baglanti-tablo">
                <div className="indir-baglanti-satir is-bas">
                  <div>{t.detail.colN}</div>
                  <div>{t.detail.colDownloaded}</div>
                  <div>{t.detail.colStart}</div>
                  <div>{t.detail.colInfo}</div>
                </div>

                <div className="indir-baglanti-govde">
                  {displaySegments.map((seg, idx) => (
                    <div key={idx} className="indir-baglanti-satir">
                      <div className="indir-soluk">{idx + 1}</div>
                      <div>{formatSize(seg.received)}</div>
                      <div>{formatSize(seg.start)}</div>
                      <div>
                        {item.state === "completed" ? (
                          <span className="indir-durum is-bitti">{t.status.completed}</span>
                        ) : seg.active ? (
                          <span className="indir-durum is-aktif">{t.detail.receivingData}</span>
                        ) : seg.received > 0 ? (
                          <span className="indir-soluk">{t.detail.standby}</span>
                        ) : (
                          <span className="indir-soluk">-</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
