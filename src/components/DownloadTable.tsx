import React, { useState, useEffect, useRef } from "react";
import { ConfirmModal } from "./ConfirmModal";
import { Dugme, SimgeDugmesi } from "./ayarlar";
import {
  FileText,
  Image as ImageIcon,
  Music,
  Film,
  LayoutGrid,
  Archive,
  File,
  Pause,
  Play,
  Trash2,
  FolderOpen,
  Info,
  ExternalLink,
  Copy,
  RotateCw,
  FileDown,
  type LucideIcon,
} from "lucide-react";
import { DownloadItem, FileCategory } from "../types";
import { translations } from "../i18n";

// Size, status and speed columns are resizable; the name column takes the remaining width.
type ColumnWidths = { size: number; status: number; speed: number };
const DEFAULT_WIDTHS: ColumnWidths = { size: 160, status: 140, speed: 190 };
const MIN_WIDTHS: ColumnWidths = { size: 90, status: 90, speed: 150 };
const NAME_MIN_WIDTH = 180;
// Dar pencerede (780×600, en az 680×480) sütunlar en küçük genişliğe doğru daralır; önce Hız, Durum, Boyut; son çare ad sütunu.
const NAME_MIN_NARROW = 120;
const WIDTHS_KEY = "tarus-dm-column-widths";

function loadWidths(): ColumnWidths {
  try {
    const saved = JSON.parse(localStorage.getItem(WIDTHS_KEY) || "null");
    if (saved && typeof saved === "object") {
      const w = { ...DEFAULT_WIDTHS };
      for (const k of Object.keys(w) as (keyof ColumnWidths)[]) {
        if (typeof saved[k] === "number") w[k] = Math.max(MIN_WIDTHS[k], saved[k]);
      }
      return w;
    }
  } catch {}
  return { ...DEFAULT_WIDTHS };
}

interface DownloadTableProps {
  items: DownloadItem[];
  lang: "tr" | "en";
  selectedIds: string[];
  onSelectIds: (ids: string[]) => void;
  onOpenDetail: (item: DownloadItem) => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onDelete: (id: string, deleteFile?: boolean) => void;
  onOpenFolder: (path: string) => void;
  onOpenFile?: (path: string) => void;
  onRedownload?: (item: DownloadItem) => void;
  /** Liste boşken gösterilen BosDurum. */
  bos?: React.ReactNode;
}

export const DownloadTable: React.FC<DownloadTableProps> = ({
  items,
  lang,
  bos,
  selectedIds,
  onSelectIds,
  onOpenDetail,
  onPause,
  onResume,
  onCancel,
  onDelete,
  onOpenFolder,
  onOpenFile,
  onRedownload,
}) => {
  const t = translations[lang];

  const [deleteFileTarget, setDeleteFileTarget] = useState<string | null>(null);

  // Context Menu State
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    item: DownloadItem | null;
  }>({
    visible: false,
    x: 0,
    y: 0,
    item: null,
  });

  const menuRef = useRef<HTMLDivElement>(null);

  const [widths, setWidths] = useState<ColumnWidths>(loadWidths);
  const tableRef = useRef<HTMLDivElement>(null);
  const [tableWidth, setTableWidth] = useState(0);
  useEffect(() => {
    const el = tableRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setTableWidth(el.clientWidth));
    ro.observe(el);
    setTableWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const fit = (() => {
    const w = { ...widths };
    let nameMin = NAME_MIN_WIDTH;
    let over = tableWidth > 0 ? nameMin + w.size + w.status + w.speed - tableWidth : 0;
    for (const k of ["speed", "status", "size"] as const) {
      if (over <= 0) break;
      const cut = Math.min(over, w[k] - MIN_WIDTHS[k]);
      w[k] -= cut;
      over -= cut;
    }
    if (over > 0) nameMin = Math.max(NAME_MIN_NARROW, nameMin - over);
    return { w, nameMin };
  })();
  const gridTemplateColumns = `minmax(${fit.nameMin}px, 1fr) ${fit.w.size}px ${fit.w.status}px ${fit.w.speed}px`;

  useEffect(() => {
    try { localStorage.setItem(WIDTHS_KEY, JSON.stringify(widths)); } catch {}
  }, [widths]);

  // Drag the border to the left of `column`: the border follows the pointer, so that column and its
  // left neighbour trade width (the name column on the far left simply absorbs the difference).
  const startResize = (column: keyof ColumnWidths, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const start = { ...widths };
    const left: keyof ColumnWidths | null = column === "status" ? "size" : column === "speed" ? "status" : null;
    const tableWidth = tableRef.current?.clientWidth ?? Infinity;
    const onMove = (ev: PointerEvent) => {
      let dx = ev.clientX - startX;
      // Keep both sides of the border above their minimum width.
      dx = Math.min(dx, start[column] - MIN_WIDTHS[column]);
      if (left) dx = Math.max(dx, MIN_WIDTHS[left] - start[left]);
      else dx = Math.max(dx, NAME_MIN_WIDTH + start.size + start.status + start.speed + 32 - tableWidth);
      const next = { ...start, [column]: start[column] - dx };
      if (left) next[left] = start[left] + dx;
      setWidths(next);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.style.cursor = "";
    };
    document.body.style.cursor = "col-resize";
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const resizeHandle = (column: keyof ColumnWidths) => (
    <div
      role="separator"
      aria-orientation="vertical"
      title={t.table.resizeHint}
      onPointerDown={(e) => startResize(column, e)}
      onDoubleClick={() => setWidths({ ...DEFAULT_WIDTHS })}
      className="indir-tutamac"
    />
  );

  // Close context menu on outside click or escape
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu((prev) => ({ ...prev, visible: false }));
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setContextMenu((prev) => ({ ...prev, visible: false }));
      }
    };
    window.addEventListener("click", handleClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("click", handleClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const formatSize = (bytes: number) => {
    if (!bytes || bytes <= 0) return "-";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1).replace(".", ",") + " MB";
    return (bytes / (1024 * 1024 * 1024)).toFixed(2).replace(".", ",") + " GB";
  };

  const formatSpeed = (bytesPerSec: number) => {
    if (!bytesPerSec || bytesPerSec <= 0) return "";
    if (bytesPerSec < 1024) return bytesPerSec.toFixed(0) + " B/s";
    if (bytesPerSec < 1024 * 1024) return (bytesPerSec / 1024).toFixed(1).replace(".", ",") + " KB/s";
    return (bytesPerSec / (1024 * 1024)).toFixed(1).replace(".", ",") + " MB/s";
  };

  const getCategoryIcon = (category: FileCategory) => {
    switch (category) {
      case "image": return <ImageIcon size={16} className="indir-soluk" />;
      case "music": return <Music size={16} className="indir-soluk" />;
      case "video": return <Film size={16} className="indir-soluk" />;
      case "apps": return <LayoutGrid size={16} className="indir-soluk" />;
      case "document": return <FileText size={16} className="indir-soluk" />;
      case "compressed": return <Archive size={16} className="indir-soluk" />;
      default: return <File size={16} className="indir-soluk" />;
    }
  };

  const getCategoryLabel = (cat: FileCategory) => {
    switch (cat) {
      case "image": return t.sidebar.image;
      case "music": return t.sidebar.music;
      case "video": return t.sidebar.video;
      case "apps": return t.sidebar.apps;
      case "document": return t.sidebar.document;
      case "compressed": return t.sidebar.compressed;
      default: return t.sidebar.other;
    }
  };

  const getStatusLabel = (item: DownloadItem) => {
    if (item.state === "downloading") {
      const pct = item.totalBytes > 0
        ? Math.round((item.receivedBytes / item.totalBytes) * 100)
        : 0;
      return pct > 0 ? `${t.status.downloading} (${pct}%)` : t.status.downloading;
    }
    return t.status[item.state] || item.state;
  };

  // Row selection handler supporting Multi-Select (Shift / Ctrl / Cmd)
  const handleRowClick = (item: DownloadItem, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      // Toggle selection
      if (selectedIds.includes(item.id)) {
        onSelectIds(selectedIds.filter((id) => id !== item.id));
      } else {
        onSelectIds([...selectedIds, item.id]);
      }
    } else if (e.shiftKey && selectedIds.length > 0) {
      // Range selection
      const lastSelectedId = selectedIds[selectedIds.length - 1];
      const lastIndex = items.findIndex((i) => i.id === lastSelectedId);
      const currentIndex = items.findIndex((i) => i.id === item.id);
      if (lastIndex !== -1 && currentIndex !== -1) {
        const start = Math.min(lastIndex, currentIndex);
        const end = Math.max(lastIndex, currentIndex);
        const rangeIds = items.slice(start, end + 1).map((i) => i.id);
        const newSet = new Set([...selectedIds, ...rangeIds]);
        onSelectIds(Array.from(newSet));
      } else {
        onSelectIds([item.id]);
      }
    } else {
      // Single selection
      onSelectIds([item.id]);
    }
  };

  // Right-Click Context Menu Trigger
  const handleContextMenu = (item: DownloadItem, e: React.MouseEvent) => {
    e.preventDefault();
    if (!selectedIds.includes(item.id)) {
      onSelectIds([item.id]);
    }
    setContextMenu({
      visible: true,
      x: Math.min(window.innerWidth - 220, e.clientX),
      y: Math.min(window.innerHeight - 300, e.clientY),
      item,
    });
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setContextMenu((prev) => ({ ...prev, visible: false }));
  };

  const menuKapat = () => setContextMenu((prev) => ({ ...prev, visible: false }));
  const menuOge = (simge: LucideIcon, etiket: string, onClick: () => void, ton = "") => (
    <Dugme simge={simge} className={`indir-menu-oge ${ton}`.trim()} onClick={onClick}>
      {etiket}
    </Dugme>
  );
  const satirIslem = (simge: LucideIcon, etiket: string, onClick: () => void, gorunum?: "tehlike") => (
    <SimgeDugmesi
      simge={simge}
      etiket={etiket}
      gorunum={gorunum}
      className="indir-satir-simge"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    />
  );

  return (
    <div
      ref={tableRef}
      className="indir-tablo"
      onContextMenu={(e) => {
        // Prevent default browser menu if clicking background
        if ((e.target as HTMLElement).tagName !== "INPUT") {
          e.preventDefault();
        }
      }}
    >
      {/* Table Header */}
      <div className="indir-tablo-bas" style={{ gridTemplateColumns }}>
        <div className="indir-hucre-bas indir-hucre-ad">{t.table.name}</div>
        <div className="indir-hucre-bas">{resizeHandle("size")}{t.table.size}</div>
        <div className="indir-hucre-bas">{resizeHandle("status")}{t.table.status}</div>
        <div className="indir-hucre-bas">{resizeHandle("speed")}{t.table.speed}</div>
      </div>

      {/* Table Body */}
      <div className="indir-tablo-govde">
        {items.length === 0 ? (
          <>{bos}</>
        ) : (
          items.map((item, index) => {
            const isSelected = selectedIds.includes(item.id);
            const isZebra = index % 2 === 1;
            const durumSinifi =
              item.state === "completed" ? "is-bitti" : item.state === "downloading" ? "is-aktif" : item.state === "failed" ? "is-hata" : "";

            return (
              <div
                key={item.id}
                onClick={(e) => handleRowClick(item, e)}
                onDoubleClick={() => onOpenDetail(item)}
                onContextMenu={(e) => handleContextMenu(item, e)}
                style={{ gridTemplateColumns }}
                className={`indir-satir${isSelected ? " is-secili" : isZebra ? " is-zebra" : ""}`}
              >
                {/* Name Column */}
                <div className="indir-ad">
                  <div className="indir-ad-simge">{getCategoryIcon(item.category)}</div>
                  <div className="indir-ad-metin">
                    <div className="indir-ad-baslik">{item.fileName}</div>
                    <div className="indir-ad-alt">
                      {getCategoryLabel(item.category)}
                      {item.state === "downloading" && (
                        <span className="indir-ad-baglanti">· {item.segments?.length || 8} Bağlantı</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Size Column */}
                <div className="indir-hucre">
                  {item.state === "downloading" ? (
                    <div>
                      <div className="indir-hucre-ince">
                        {item.totalBytes > 0
                          ? `${formatSize(item.receivedBytes)} / ${formatSize(item.totalBytes)}`
                          : formatSize(item.receivedBytes)}
                      </div>
                      {item.totalBytes > 0 && (
                        <div className="indir-ilerleme">
                          <div
                            className="indir-ilerleme-dolgu"
                            style={{ width: `${Math.min(100, Math.round((item.receivedBytes / item.totalBytes) * 100))}%` }}
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    formatSize(item.totalBytes > 0 ? item.totalBytes : item.receivedBytes)
                  )}
                </div>

                {/* Status Column */}
                <div className="indir-hucre">
                  <span className={`indir-durum ${durumSinifi}`}>{getStatusLabel(item)}</span>
                </div>

                {/* Speed Column + Actions on Hover */}
                <div className="indir-hucre indir-hucre-hiz">
                  <span className="indir-hiz">
                    {item.state === "downloading" && item.speed > 0
                      ? formatSpeed(item.speed)
                      : item.state === "downloading"
                      ? "Bağlanıyor..."
                      : ""}
                  </span>

                  {/* Action buttons on hover */}
                  <div className="indir-satir-islem tarus-satir-islem">
                    {satirIslem(Info, t.detail.showDetails, () => onOpenDetail(item))}
                    {item.state === "downloading"
                      ? satirIslem(Pause, t.detail.pause, () => onPause(item.id))
                      : item.state === "paused" || item.state === "failed"
                      ? satirIslem(Play, t.detail.resume, () => onResume(item.id))
                      : null}
                    {satirIslem(FolderOpen, t.detail.showInFolder, () => onOpenFolder(item.savePath))}
                    {satirIslem(Trash2, t.toolbar.clearFinished, () => onDelete(item.id), "tehlike")}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modern IDM Context Menu */}
      {contextMenu.visible && contextMenu.item && (
        <div
          ref={menuRef}
          style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}
          className="indir-sag-menu"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="indir-sag-menu-bolum">
            {contextMenu.item.state === "completed" && onOpenFile &&
              menuOge(FileDown, t.contextMenu.openFile, () => { onOpenFile(contextMenu.item!.savePath); menuKapat(); }, "is-vurgu")}
            {menuOge(FolderOpen, t.contextMenu.openFolder, () => { onOpenFolder(contextMenu.item!.savePath); menuKapat(); })}
          </div>

          <div className="indir-sag-menu-bolum">
            {contextMenu.item.state === "downloading"
              ? menuOge(Pause, t.contextMenu.pause, () => { onPause(contextMenu.item!.id); menuKapat(); })
              : menuOge(Play, t.contextMenu.resume, () => { onResume(contextMenu.item!.id); menuKapat(); })}
            {onRedownload && menuOge(RotateCw, t.contextMenu.redownload, () => { onRedownload(contextMenu.item!); menuKapat(); })}
          </div>

          <div className="indir-sag-menu-bolum">
            {menuOge(Copy, t.contextMenu.copyUrl, () => handleCopyUrl(contextMenu.item!.url))}
            {menuOge(Info, t.contextMenu.showDetails, () => { onOpenDetail(contextMenu.item!); menuKapat(); })}
          </div>

          <div className="indir-sag-menu-bolum">
            {menuOge(Trash2, t.contextMenu.removeFromList, () => { onDelete(contextMenu.item!.id, false); menuKapat(); }, "is-tehlike")}
            {menuOge(Trash2, t.contextMenu.deleteWithFile, () => { setDeleteFileTarget(contextMenu.item!.id); menuKapat(); }, "is-tehlike")}
          </div>
        </div>
      )}
      {deleteFileTarget && (
        <ConfirmModal
          message={t.confirm.deleteWithFile}
          confirmLabel={t.confirm.yes}
          cancelLabel={t.confirm.cancel}
          onConfirm={() => {
            onDelete(deleteFileTarget, true);
            setDeleteFileTarget(null);
          }}
          onCancel={() => setDeleteFileTarget(null)}
        />
      )}
    </div>
  );
};
