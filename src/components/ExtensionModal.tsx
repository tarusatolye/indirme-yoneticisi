import React, { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  X,
  Puzzle,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  FolderOpen,
  Copy,
  Check,
  Globe,
  Compass,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { ExtensionInfo } from "../types";
import { translations } from "../i18n";

interface ExtensionModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: "tr" | "en";
  port?: number;
}

export const ExtensionModal: React.FC<ExtensionModalProps> = ({
  isOpen,
  onClose,
  lang,
  port = 48213,
}) => {
  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);
  if (!isOpen) return null;

  const t = translations[lang].extensionModal;
  const [selectedBrowser, setSelectedBrowser] = useState<
    "chrome" | "edge" | "brave" | "firefox" | "opera"
  >("chrome");
  const [info, setInfo] = useState<ExtensionInfo | null>(null);
  const [copied, setCopied] = useState(false);
  const [isOpening, setIsOpening] = useState(false);

  // Poll extension info to detect real-time connection
  useEffect(() => {
    let isMounted = true;

    const fetchInfo = async () => {
      try {
        const res = await invoke<ExtensionInfo>("get_extension_info");
        if (isMounted) {
          setInfo(res);
        }
      } catch (err) {
        console.error("Could not fetch extension info:", err);
      }
    };

    fetchInfo();
    const interval = setInterval(fetchInfo, 2000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleOpenBrowserAndFolder = async () => {
    setIsOpening(true);
    try {
      await invoke("open_browser_extensions_page", {
        browser: selectedBrowser,
        openFolder: true,
      });
    } catch (err) {
      console.error("Failed to open browser extensions page:", err);
    } finally {
      setIsOpening(false);
    }
  };

  const handleOpenFolder = async () => {
    try {
      await invoke("open_extension_folder");
    } catch (err) {
      console.error("Failed to open extension folder:", err);
    }
  };

  const handleCopyPath = async () => {
    try {
      await invoke("copy_extension_path");
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch (err) {
      console.error("Failed to copy path:", err);
    }
  };

  const browsers: {
    id: "chrome" | "edge" | "brave" | "firefox" | "opera";
    name: string;
    urlName: string;
    icon: React.ReactNode;
    color: string;
  }[] = [
    {
      id: "chrome",
      name: "Google Chrome",
      urlName: "chrome://extensions",
      icon: <Globe size={16} />,
      color: "#4285F4",
    },
    {
      id: "edge",
      name: "Microsoft Edge",
      urlName: "edge://extensions",
      icon: <Compass size={16} />,
      color: "#0078D7",
    },
    {
      id: "brave",
      name: "Brave",
      urlName: "brave://extensions",
      icon: <ShieldCheck size={16} />,
      color: "#FB542B",
    },
    {
      id: "firefox",
      name: "Mozilla Firefox",
      urlName: "about:debugging",
      icon: <Puzzle size={16} />,
      color: "#FF7139",
    },
    {
      id: "opera",
      name: "Opera",
      urlName: "opera://extensions",
      icon: <Compass size={16} />,
      color: "#FF1B2D",
    },
  ];

  const isConnected = Boolean(info && info.isConnected);

  return (
    <div className="fixed inset-0 z-50 modal-perde backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-n24272d border border-n3b424e rounded-xl w-full max-w-xl shadow-2xl overflow-hidden text-nd4d8e2 text-fs-sm font-sans">
        {/* Header */}
        <div className="h-11 px-4 bg-n1e2126 border-b border-n323843 flex items-center justify-between select-none">
          <div className="flex items-center space-x-2.5">
            <div className="w-6 h-6 rounded-md bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Puzzle size={16} />
            </div>
            <div>
              <span className="font-semibold text-nwhite text-fs-md block leading-tight">
                {t.title}
              </span>
              <span className="text-fs-tiny text-n8e95a5 block">
                {t.subtitle}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t.close}
            className="text-n8e95a5 hover:text-nwhite p-1 rounded hover:bg-n343a46 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto custom-scroll">
          {/* Live Status Banner */}
          <div
            className={`p-3.5 rounded-lg border flex items-center justify-between transition-all ${
              isConnected
                ? "bg-emerald-950/40 border-emerald-700/50 text-emerald-200"
                : "bg-amber-950/30 border-amber-800/40 text-amber-200"
            }`}
          >
            <div className="flex items-center space-x-3">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isConnected
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "bg-amber-500/20 text-amber-400"
                }`}
              >
                {isConnected ? (
                  <CheckCircle2 size={16} />
                ) : (
                  <AlertCircle size={16} />
                )}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-semibold text-fs-md">
                    {isConnected ? t.statusConnected : t.statusDisconnected}
                  </span>
                  <span
                    className={`inline-block w-2 h-2 rounded-full ${
                      isConnected
                        ? "bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400"
                        : "bg-amber-400"
                    }`}
                  />
                </div>
                <p className="text-fs-xs opacity-80 mt-0.5">
                  {isConnected
                    ? `${t.connectedBrowser}: ${
                        info?.browser
                          ? info.browser.toUpperCase()
                          : "WebExtension"
                      } · 127.0.0.1:${port}`
                    : t.howItWorks}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-fs-tiny tabular-nums px-2 py-0.5 rounded bg-nwhite/10 border border-nwhite/10 text-nwhite/80">
                Port: {port}
              </span>
            </div>
          </div>

          {/* Browser Selector Pills */}
          <div className="space-y-1.5 select-none">
            <label className="text-fs-xs font-medium text-n8e95a5">
              {t.selectBrowser}
            </label>
            <div className="grid grid-cols-5 gap-2">
              {browsers.map((b) => {
                const isSelected = selectedBrowser === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBrowser(b.id)}
                    className={`flex flex-col items-center justify-center p-2 rounded-lg border transition-all text-center ${
                      isSelected
                        ? "bg-n2d333e border-blue-500 text-nwhite shadow-sm"
                        : "bg-n1c1e23 border-n323843 text-n8e95a5 hover:text-ncfd3dc hover:bg-n252830"
                    }`}
                  >
                    <div
                      className="mb-1"
                      style={{ color: isSelected ? b.color : undefined }}
                    >
                      {b.icon}
                    </div>
                    <span className="text-fs-xs font-medium leading-none">
                      {b.name.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Step Interactive Setup Card */}
          <div className="bg-n1b1e23 border border-n343a46 rounded-xl p-4 space-y-3.5">
            <div className="text-fs-sm font-semibold text-nwhite flex items-center space-x-1.5">
              <span>Kurulum Adımları</span>
              <span className="text-fs-xs font-normal text-n8e95a5">
                ({browsers.find((b) => b.id === selectedBrowser)?.name} için)
              </span>
            </div>

            {/* Step 1 */}
            <div className="flex items-start space-x-3 bg-n22252c p-3 rounded-lg border border-n303642">
              <div className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-400 font-bold flex items-center justify-center text-fs-xs shrink-0 mt-0.5">
                1
              </div>
              <div className="flex-1 space-y-1.5">
                <div className="font-medium text-nwhite text-fs-sm">
                  {t.step1Title}
                </div>
                <p className="text-fs-xs text-n8e95a5 leading-relaxed">
                  {t.step1Desc}
                </p>
                <button
                  type="button"
                  onClick={handleOpenBrowserAndFolder}
                  disabled={isOpening}
                  className="inline-flex items-center space-x-1.5 bg-[#2f6feb] hover:bg-[#255ec4] text-white px-3 py-1.5 rounded-md font-medium text-fs-sm transition-colors shadow-sm"
                >
                  <ExternalLink size={16} />
                  <span>
                    {browsers.find((b) => b.id === selectedBrowser)?.name}{" "}
                    Eklentiler Sayfasını Aç
                  </span>
                </button>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex items-start space-x-3 bg-n22252c p-3 rounded-lg border border-n303642">
              <div className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-400 font-bold flex items-center justify-center text-fs-xs shrink-0 mt-0.5">
                2
              </div>
              <div className="flex-1">
                <div className="font-medium text-nwhite text-fs-sm">
                  {t.step2Title}
                </div>
                <p className="text-fs-xs text-n8e95a5 leading-relaxed mt-0.5">
                  {t.step2Desc}
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex items-start space-x-3 bg-n22252c p-3 rounded-lg border border-n303642">
              <div className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-400 font-bold flex items-center justify-center text-fs-xs shrink-0 mt-0.5">
                3
              </div>
              <div className="flex-1 space-y-2">
                <div className="font-medium text-nwhite text-fs-sm">
                  {t.step3Title}
                </div>
                <p className="text-fs-xs text-n8e95a5 leading-relaxed">
                  {t.step3Desc}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleOpenFolder}
                    className="inline-flex items-center space-x-1.5 bg-n2d323b hover:bg-n383e4a text-nwhite px-3 py-1.5 rounded-md border border-n3f4654 transition-colors"
                  >
                    <FolderOpen size={16} className="text-amber-400" />
                    <span>{t.btnOpenFolder}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyPath}
                    className="inline-flex items-center space-x-1.5 bg-n2d323b hover:bg-n383e4a text-ncfd3dc px-3 py-1.5 rounded-md border border-n3f4654 transition-colors"
                  >
                    {copied ? (
                      <Check size={16} className="text-emerald-400" />
                    ) : (
                      <Copy size={16} />
                    )}
                    <span>{copied ? t.copied : t.btnCopyPath}</span>
                  </button>
                </div>

                {info?.path && (
                  <div className="bg-n181a1e p-2 rounded border border-n2d333e tabular-nums text-fs-tiny text-n8e95a5 break-all select-all">
                    {info.path}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Success Auto-detection Banner */}
          {isConnected && (
            <div className="p-3 bg-emerald-950/60 border border-emerald-600/60 rounded-lg flex items-center space-x-2.5 text-emerald-300">
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
              <span className="text-fs-sm font-medium">{t.autoDetected}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="h-12 px-5 bg-n1e2126 border-t border-n323843 flex items-center justify-between select-none">
          <div className="flex items-center space-x-1.5 text-fs-xs text-n8e95a5">
            <RefreshCw size={16} className="animate-spin text-blue-400" />
            <span>Otomatik algılama devrede</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-n2d323b hover:bg-n383e4a text-nwhite rounded-md border border-n3f4654 transition-colors font-medium text-fs-sm"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
