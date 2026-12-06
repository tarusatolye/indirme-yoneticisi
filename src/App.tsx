import React, { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import {
  Link2,
  Play,
  Square,
  Trash2,
  Settings as SettingsIcon,
  Search,
  CloudDownload,
  List,
  ChevronDown,
  Puzzle,
  Download,
  SearchX,
  Folder,
  Image as ImageIcon,
  Music,
  Film,
  LayoutGrid,
  FileText,
  Archive,
  File,
  CheckCircle2,
  History,
} from "lucide-react";
import { DownloadItem, AppSettings, AddDownloadPayload, ExtensionInfo } from "./types";
import { DownloadTable } from "./components/DownloadTable";
import { AddDownloadModal } from "./components/AddDownloadModal";
import { SegmentsModal } from "./components/SegmentsModal";
import { ExtensionModal } from "./components/ExtensionModal";
import { ConfirmModal } from "./components/ConfirmModal";
import { translations } from "./i18n";
import { temaUygula } from "./tema";
import { useEscape } from "./useEscape";
import { AyarlarGorunumu } from "./AyarlarGorunumu";
import { BosDurum, Dugme, SimgeDugmesi, UygulamaKabugu, YanMenu, YAN_AYARLAR, YAN_HAKKINDA, type YanOge } from "./components/ayarlar";

export const App: React.FC = () => {
  const [items, setItems] = useState<DownloadItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    download_dir: "",
    segment_count: 8,
    max_concurrent: 3,
    port: 48213,
    ytdlp_path: "yt-dlp",
    language: "tr",
    theme: "system",
  });
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [clearMenuOpen, setClearMenuOpen] = useState(false);
  const [clearAllConfirmOpen, setClearAllConfirmOpen] = useState(false);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isExtensionOpen, setIsExtensionOpen] = useState(false);
  // Ayarlar ve Hakkında ana pencerenin içinde sayfadır (ayrı pencere yok); öteki değerler kütüphane kategorisidir.
  const [sayfa, setSayfa] = useState<string>("all");
  const sayfaAyarlarMi = sayfa === YAN_AYARLAR || sayfa === YAN_HAKKINDA;
  const [extensionInfo, setExtensionInfo] = useState<ExtensionInfo | null>(null);
  const [detailItem, setDetailItem] = useState<DownloadItem | null>(null);
  const [updateDownloadedVersion, setUpdateDownloadedVersion] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  // Tema: kabuk tema sınıfı + data-theme; sistem seçiliyken işletim sistemini izler.
  useEffect(() => temaUygula(settings.theme), [settings.theme]);

  // Modallar Escape ile kapanır (onay penceresi kendi Escape'ini işler).
  useEscape(isAddOpen, () => setIsAddOpen(false));
  useEscape(isExtensionOpen, () => setIsExtensionOpen(false));
  useEscape(!!detailItem, () => setDetailItem(null));

  const lang = settings.language || "tr";
  const t = translations[lang];

  // Helper to normalize items from backend
  const normalizeItem = (raw: any): DownloadItem => {
    return {
      id: raw.id,
      url: raw.url || "",
      fileName: raw.fileName || raw.file_name || "download",
      savePath: raw.savePath || raw.save_path || "",
      kind: raw.kind || "file",
      category: raw.category || "other",
      state: raw.state || raw.status || "downloading",
      totalBytes: raw.totalBytes || raw.total_size || 0,
      receivedBytes: raw.receivedBytes || raw.downloaded_size || 0,
      supportsRanges: raw.supportsRanges ?? true,
      segments: raw.segments || [],
      speed: raw.speed || 0,
      errorMessage: raw.errorMessage || raw.error_message || null,
      createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
      completedAt: raw.completedAt || raw.completed_at || null,
      referrer: raw.referrer || "",
      cookies: raw.cookies || "",
      userAgent: raw.userAgent || raw.user_agent || "",
    };
  };

  // Fetch initial data
  useEffect(() => {
    invoke<any[]>("get_downloads")
      .then((res) => {
        if (Array.isArray(res)) {
          setItems(res.map(normalizeItem));
        }
      })
      .catch((e) => console.error("Could not fetch downloads:", e));

    invoke<AppSettings>("get_settings")
      .then(setSettings)
      .catch((e) => console.error("Could not fetch settings:", e));
  }, []);

  // Listen for real-time events
  useEffect(() => {
    const unlistenAdd = listen<any>("download_added", (event) => {
      const item = normalizeItem(event.payload);
      setItems((prev) => [item, ...prev.filter((i) => i.id !== item.id)]);
      // IDM Feature: Automatically open download detail window for new downloads!
      setDetailItem(item);
    });

    const unlistenUpdate = listen<any>("download_updated", (event) => {
      const item = normalizeItem(event.payload);
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? item : i))
      );
      setDetailItem((curr) => (curr && curr.id === item.id ? item : curr));
    });

    const unlistenDelete = listen<string>("download_deleted", (event) => {
      setItems((prev) => prev.filter((i) => i.id !== event.payload));
      setSelectedIds((prev) => prev.filter((id) => id !== event.payload));
      setDetailItem((curr) => (curr && curr.id === event.payload ? null : curr));
    });

    const unlistenSettings = listen<AppSettings>("settings_changed", (event) => {
      setSettings(event.payload);
    });

    const unlistenUpdateDownloaded = listen<{ version: string }>("update_downloaded", (event) => {
      setUpdateDownloadedVersion(event.payload?.version || "Yeni");
    });

    const unlistenUpdateError = listen<{ message: string }>("update_error", (event) => {
      setUpdateError(event.payload?.message || "Bilinmeyen hata");
    });

    const unlistenExtStatus = listen<any>("extension_status", (event) => {
      if (event.payload) {
        setExtensionInfo((prev) => ({
          path: prev?.path || "",
          exists: prev?.exists ?? true,
          isConnected: Boolean(event.payload.isConnected),
          lastPing: event.payload.lastPing || Date.now(),
          browser: event.payload.browser || prev?.browser || null,
          port: settings.port || 48213,
        }));
      }
    });

    // Check extension status periodically
    const checkExt = () => {
      invoke<ExtensionInfo>("get_extension_info")
        .then(setExtensionInfo)
        .catch(() => {});
    };
    checkExt();
    const extInterval = setInterval(checkExt, 3000);

    return () => {
      unlistenAdd.then((f) => f());
      unlistenUpdate.then((f) => f());
      unlistenDelete.then((f) => f());
      unlistenSettings.then((f) => f());
      unlistenUpdateDownloaded.then((f) => f());
      unlistenUpdateError.then((f) => f());
      unlistenExtStatus.then((f) => f());
      clearInterval(extInterval);
    };
  }, [settings.port]);

  // Actions
  const handleAdd = async (payload: AddDownloadPayload) => {
    try {
      await invoke("add_download", { payload });
    } catch (e) {
      console.error("Failed to add download:", e);
    }
  };

  const handlePause = async (id: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              state: "paused",
              speed: 0,
              segments: i.segments?.map((s) => ({ ...s, active: false })) || [],
            }
          : i
      )
    );
    setDetailItem((curr) =>
      curr && curr.id === id
        ? {
            ...curr,
            state: "paused",
            speed: 0,
            segments: curr.segments?.map((s) => ({ ...s, active: false })) || [],
          }
        : curr
    );
    await invoke("pause_download", { id });
  };

  const handleResume = async (id: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, state: "downloading", errorMessage: null } : i
      )
    );
    setDetailItem((curr) =>
      curr && curr.id === id
        ? { ...curr, state: "downloading", errorMessage: null }
        : curr
    );
    await invoke("resume_download", { id });
  };

  const handleCancel = async (id: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              state: "cancelled",
              speed: 0,
              segments: i.segments?.map((s) => ({ ...s, active: false })) || [],
            }
          : i
      )
    );
    setDetailItem((curr) =>
      curr && curr.id === id
        ? {
            ...curr,
            state: "cancelled",
            speed: 0,
            segments: curr.segments?.map((s) => ({ ...s, active: false })) || [],
          }
        : curr
    );
    await invoke("cancel_download", { id });
  };

  const handleDelete = async (id: string, deleteFile = false) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setSelectedIds((prev) => prev.filter((i) => i !== id));
    setDetailItem((curr) => (curr && curr.id === id ? null : curr));
    await invoke("delete_download", { id, deleteFile });
  };

  const handleOpenFile = async (path: string) => {
    await invoke("open_file", { path });
  };

  const handleOpenFolder = async (path: string) => {
    await invoke("open_folder", { path });
  };

  const handleRedownload = async (item: DownloadItem) => {
    await handleDelete(item.id, false);
    await handleAdd({
      url: item.url,
      fileName: item.fileName,
      isVideo: item.kind === "video" || item.category === "video",
    });
  };

  const handlePauseAll = () => {
    items
      .filter((i) => i.state === "downloading")
      .forEach((i) => handlePause(i.id));
  };

  const handleResumeAll = () => {
    items
      .filter((i) => i.state === "paused" || i.state === "failed")
      .forEach((i) => handleResume(i.id));
  };

  const handleClearFinished = () => {
    items
      .filter((i) => i.state === "completed" || i.state === "cancelled")
      .forEach((i) => handleDelete(i.id, false));
    setClearMenuOpen(false);
  };

  const handleClearUnfinished = () => {
    items
      .filter((i) => i.state === "paused" || i.state === "failed" || i.state === "cancelled")
      .forEach((i) => handleDelete(i.id, false));
    setClearMenuOpen(false);
  };

  const handleClearAll = () => {
    setClearMenuOpen(false);
    setClearAllConfirmOpen(true);
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    selectedIds.forEach((id) => handleDelete(id, false));
    setSelectedIds([]);
  };

  // Filter items
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.url.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (selectedCategory === "all") return true;
    if (selectedCategory === "finished") return item.state === "completed";
    if (selectedCategory === "unfinished") return item.state !== "completed";
    return item.category === selectedCategory;
  });

  // Calculate total download speed
  const totalSpeed = items
    .filter((i) => i.state === "downloading")
    .reduce((acc, curr) => acc + (curr.speed || 0), 0);

  const formatTotalSpeed = (bytes: number) => {
    if (bytes <= 0) return "0 bytes/s";
    if (bytes < 1024) return bytes.toFixed(0) + " B/s";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB/s";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB/s";
  };

  const sayac = (filtre: string) => {
    const n = filtre === "all" ? items.length
      : filtre === "finished" ? items.filter((i) => i.state === "completed").length
      : filtre === "unfinished" ? items.filter((i) => i.state !== "completed").length
      : items.filter((i) => i.category === filtre).length;
    return n > 0 ? n : undefined;
  };
  const kutuphaneOgeleri: YanOge[] = [
    { id: "all", ad: t.sidebar.all, simge: Folder },
    { id: "image", ad: t.sidebar.image, simge: ImageIcon },
    { id: "music", ad: t.sidebar.music, simge: Music },
    { id: "video", ad: t.sidebar.video, simge: Film },
    { id: "apps", ad: t.sidebar.apps, simge: LayoutGrid },
    { id: "document", ad: t.sidebar.document, simge: FileText },
    { id: "compressed", ad: t.sidebar.compressed, simge: Archive },
    { id: "other", ad: t.sidebar.other, simge: File },
    { id: "finished", ad: t.sidebar.finished, simge: CheckCircle2 },
    { id: "unfinished", ad: t.sidebar.unfinished, simge: History },
  ].map((o) => ({ ...o, sayac: sayac(o.id) }));

  const kayitVar = items.length > 0;
  const bos = kayitVar ? (
    <BosDurum simge={SearchX} baslik={t.noResults.title} aciklama={t.noResults.desc} />
  ) : (
    <BosDurum
      simge={Download}
      baslik={t.emptyTitle}
      aciklama={t.emptyDesc}
      eylem={<Dugme gorunum="birincil" simge={Link2} onClick={() => setIsAddOpen(true)}>{t.toolbar.addUrl}</Dugme>}
    />
  );
  const eklentiBagli = !!extensionInfo?.isConnected;
  const eklentiBasligi = `${t.toolbar.extension} (${eklentiBagli ? t.statusBar.extensionConnected : t.statusBar.extensionNotConnected})`;
  const silinecekler = (...durumlar: string[]) => items.filter((i) => durumlar.includes(i.state)).length;

  return (
    <>
      <UygulamaKabugu
        uygulama={t.appTitle}
        simge={<img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" />}
        className="indir-kabuk"
        arac={
          <>
            <div className="indir-arac-grup">
              <SimgeDugmesi simge={Link2} etiket={t.toolbar.addUrl} onClick={() => setIsAddOpen(true)} />
              <SimgeDugmesi simge={Play} etiket={t.toolbar.startQueue} onClick={handleResumeAll} />
              <SimgeDugmesi simge={Square} etiket={t.toolbar.stopAll} onClick={handlePauseAll} />
              <div className="indir-temizle">
                <SimgeDugmesi simge={Trash2} etiket={t.toolbar.clearFinished} onClick={handleClearFinished} />
                <SimgeDugmesi simge={ChevronDown} etiket={t.toolbar.clearOptions} onClick={() => setClearMenuOpen(!clearMenuOpen)} />
                {clearMenuOpen && (
                  <div className="indir-menu" onMouseLeave={() => setClearMenuOpen(false)}>
                    <button type="button" className="indir-menu-oge" onClick={handleClearFinished}>
                      <span>{t.toolbar.clearFinished}</span>
                      <span className="indir-sayi">{silinecekler("completed", "cancelled")}</span>
                    </button>
                    <button type="button" className="indir-menu-oge" onClick={handleClearUnfinished}>
                      <span>{t.toolbar.clearUnfinished}</span>
                      <span className="indir-sayi">{silinecekler("paused", "failed")}</span>
                    </button>
                    <div className="indir-menu-ayrac" />
                    <button type="button" className="indir-menu-oge is-tehlike" onClick={handleClearAll}>
                      <span>{t.toolbar.clearAll}</span>
                      <span className="indir-sayi">{items.length}</span>
                    </button>
                  </div>
                )}
              </div>
              {selectedIds.length > 0 && (
                <Dugme gorunum="tehlike" simge={Trash2} onClick={handleDeleteSelected} aria-label={`${t.toolbar.deleteSelected} (${selectedIds.length})`}>
                  {selectedIds.length}
                </Dugme>
              )}
              <span className="indir-eklenti-dugme">
                <SimgeDugmesi simge={Puzzle} etiket={eklentiBasligi} onClick={() => setIsExtensionOpen(true)} />
                <span className={`indir-nokta${eklentiBagli ? " is-bagli" : ""}`} aria-hidden="true" />
              </span>
              <SimgeDugmesi simge={SettingsIcon} etiket={t.toolbar.settings} onClick={() => setSayfa(YAN_AYARLAR)} />
            </div>
            <div className="indir-arama">
              <Search aria-hidden="true" />
              <input
                type="text"
                className="tarus-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.toolbar.searchPrompt}
                aria-label={t.toolbar.searchPrompt}
              />
            </div>
          </>
        }
        yan={
          <YanMenu
            dil={lang}
            ogeler={kutuphaneOgeleri}
            aktif={sayfa}
            onSec={(id) => {
              setSayfa(id);
              if (id !== YAN_AYARLAR && id !== YAN_HAKKINDA) setSelectedCategory(id);
            }}
          />
        }
        durum={
          <>
            <span className="indir-surum">{__APP_VERSION__}</span>
            <button type="button" className="indir-durum-eklenti" onClick={() => setIsExtensionOpen(true)} title={t.toolbar.extension}>
              <span className={`indir-nokta${eklentiBagli ? " is-bagli" : ""}`} aria-hidden="true" />
              <span>
                {eklentiBagli
                  ? `${t.statusBar.extensionConnected}${extensionInfo?.browser ? ` (${extensionInfo.browser.toUpperCase()})` : ""}`
                  : t.statusBar.extensionNotConnected}
              </span>
            </button>
            <span className="indir-durum-sayac" title={t.statusBar.totalDownloads}>
              <List aria-hidden="true" />
              <span>{items.length}</span>
            </span>
            <span className="indir-durum-sayac" title={t.statusBar.totalSpeed}>
              <CloudDownload aria-hidden="true" />
              <span>{formatTotalSpeed(totalSpeed)}</span>
            </span>
          </>
        }
      >
        {sayfaAyarlarMi ? <AyarlarGorunumu sayfa={sayfa === YAN_HAKKINDA ? "hakkinda" : "ayarlar"} /> : (
        <DownloadTable
          items={filteredItems}
          selectedIds={selectedIds}
          onSelectIds={setSelectedIds}
          onOpenDetail={(item) => setDetailItem(item)}
          onPause={handlePause}
          onResume={handleResume}
          onCancel={handleCancel}
          onDelete={handleDelete}
          onOpenFolder={handleOpenFolder}
          onOpenFile={handleOpenFile}
          onRedownload={handleRedownload}
          lang={lang}
          bos={bos}
        />
        )}
      </UygulamaKabugu>

      {/* Modals */}
      <AddDownloadModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onAdd={handleAdd}
        lang={lang}
      />

      <ExtensionModal
        isOpen={isExtensionOpen}
        onClose={() => setIsExtensionOpen(false)}
        lang={lang}
        port={settings.port}
      />

      {clearAllConfirmOpen && (
        <ConfirmModal
          message={translations[lang].confirm.clearAll}
          confirmLabel={translations[lang].confirm.yes}
          cancelLabel={translations[lang].confirm.cancel}
          onConfirm={() => {
            items.forEach((i) => handleDelete(i.id, false));
            setClearAllConfirmOpen(false);
          }}
          onCancel={() => setClearAllConfirmOpen(false)}
        />
      )}

      <SegmentsModal
        item={detailItem}
        onClose={() => setDetailItem(null)}
        onPause={handlePause}
        onResume={handleResume}
        onCancel={handleCancel}
        onOpenFolder={handleOpenFolder}
        lang={lang}
      />

      {/* Auto Update Notification Toast */}
      {(updateDownloadedVersion || updateError) && (
        <div className="fixed bottom-10 right-4 z-50 bg-[#1e232d] border border-blue-500/60 shadow-2xl rounded-lg p-3.5 max-w-sm flex items-start space-x-3 backdrop-blur-md">
          <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
            <CloudDownload size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-fs-sm font-semibold text-nwhite">Yeni Sürüm Hazır!</h4>
            <p className="text-fs-xs text-na0a7b6 mt-0.5 leading-relaxed">
              İndirme Yöneticisi {updateDownloadedVersion} indirildi. Güncellemeyi tamamlamak için yeniden başlatın.
            </p>
            {updateError && (
              <p className="text-fs-xs text-red-400 mt-1.5 leading-relaxed break-words">
                Güncelleme kurulamadı: {updateError}
              </p>
            )}
            <div className="mt-2.5 flex items-center space-x-2">
              <button
                onClick={() => invoke("restart_and_update")}
                className="px-2.5 py-1 text-fs-sm bg-blue-600 hover:bg-blue-500 text-white rounded font-medium shadow-sm transition-colors"
              >
                Yeniden Başlat ve Güncelle
              </button>
              <button
                onClick={() => { setUpdateDownloadedVersion(null); setUpdateError(null); }}
                className="px-2 py-1 text-fs-sm text-n8e95a5 hover:text-nwhite transition-colors"
              >
                Sonra
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
