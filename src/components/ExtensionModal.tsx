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
  RefreshCw,
} from "lucide-react";
import { ExtensionInfo } from "../types";
import { translations } from "../i18n";
import { Dugme, SecimIzgarasi, SimgeDugmesi } from "./ayarlar";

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
  const t = translations[lang].extensionModal;
  const [selectedBrowser, setSelectedBrowser] = useState<
    "chrome" | "edge" | "brave" | "firefox" | "opera"
  >("chrome");
  const [info, setInfo] = useState<ExtensionInfo | null>(null);
  const [copied, setCopied] = useState(false);
  const [isOpening, setIsOpening] = useState(false);

  // Poll extension info to detect real-time connection
  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen]);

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

  const browsers: { id: "chrome" | "edge" | "brave" | "firefox" | "opera"; name: string; urlName: string }[] = [
    { id: "chrome", name: "Google Chrome", urlName: "chrome://extensions" },
    { id: "edge", name: "Microsoft Edge", urlName: "edge://extensions" },
    { id: "brave", name: "Brave", urlName: "brave://extensions" },
    { id: "firefox", name: "Mozilla Firefox", urlName: "about:debugging" },
    { id: "opera", name: "Opera", urlName: "opera://extensions" },
  ];

  const isConnected = Boolean(info && info.isConnected);

  if (!isOpen) return null;
  const secili = browsers.find((b) => b.id === selectedBrowser)?.name;

  const adim = (no: number, baslik: string, aciklama: string, ek?: React.ReactNode) => (
    <div className="indir-adim">
      <div className="indir-adim-no">{no}</div>
      <div className="indir-adim-metin">
        <div className="indir-adim-baslik">{baslik}</div>
        <p className="indir-adim-aciklama">{aciklama}</p>
        {ek}
      </div>
    </div>
  );

  return (
    <div className="indir-perde tarus-ayar-alan">
      <div className="indir-modal is-genis">
        <div className="indir-modal-bas">
          <div className="indir-modal-baslik">
            <Puzzle aria-hidden="true" />
            <div>
              <div>{t.title}</div>
              <div className="indir-modal-alt-baslik">{t.subtitle}</div>
            </div>
          </div>
          <SimgeDugmesi simge={X} etiket={t.close} onClick={onClose} />
        </div>

        <div className="indir-modal-govde is-kayar">
          {/* Live Status Banner */}
          <div className={`indir-bant ${isConnected ? "is-bagli" : "is-bagli-degil"}`}>
            <div className="indir-bant-ic">
              {isConnected ? <CheckCircle2 aria-hidden="true" /> : <AlertCircle aria-hidden="true" />}
              <div>
                <div className="indir-bant-baslik">
                  <span>{isConnected ? t.statusConnected : t.statusDisconnected}</span>
                  <span className="indir-nokta is-canli" aria-hidden="true" />
                </div>
                <p className="indir-bant-aciklama">
                  {isConnected
                    ? `${t.connectedBrowser}: ${info?.browser ? info.browser.toUpperCase() : "WebExtension"} · 127.0.0.1:${port}`
                    : t.howItWorks}
                </p>
              </div>
            </div>
            <span className="indir-port-etiket">Port: {port}</span>
          </div>

          {/* Browser selector */}
          <div className="indir-alan">
            <span className="indir-alan-etiket">{t.selectBrowser}</span>
            <SecimIzgarasi
              sutun={3}
              etiket={t.selectBrowser}
              deger={selectedBrowser}
              onSec={setSelectedBrowser}
              secenekler={browsers.map((b) => ({ deger: b.id, etiket: b.name.split(" ")[0] }))}
            />
          </div>

          {/* 3 Step Interactive Setup */}
          <div className="indir-adimlar">
            <div className="indir-adimlar-baslik">
              <span>Kurulum Adımları</span>
              <span className="indir-soluk">({secili} için)</span>
            </div>

            {adim(
              1, t.step1Title, t.step1Desc,
              <Dugme simge={ExternalLink} gorunum="birincil" disabled={isOpening} onClick={handleOpenBrowserAndFolder}>
                {secili} Eklentiler Sayfasını Aç
              </Dugme>,
            )}
            {adim(2, t.step2Title, t.step2Desc)}
            {adim(
              3, t.step3Title, t.step3Desc,
              <>
                <div className="indir-eylem-grup">
                  <Dugme simge={FolderOpen} onClick={handleOpenFolder}>{t.btnOpenFolder}</Dugme>
                  <Dugme simge={copied ? Check : Copy} onClick={handleCopyPath}>{copied ? t.copied : t.btnCopyPath}</Dugme>
                </div>
                {info?.path && <div className="indir-yol">{info.path}</div>}
              </>,
            )}
          </div>

          {/* Success Auto-detection Banner */}
          {isConnected && (
            <div className="indir-bant is-bagli">
              <div className="indir-bant-ic">
                <CheckCircle2 aria-hidden="true" />
                <span className="indir-bant-baslik">{t.autoDetected}</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="indir-modal-alt is-yan">
          <div className="indir-soluk indir-alan-satir">
            <RefreshCw aria-hidden="true" />
            <span>Otomatik algılama devrede</span>
          </div>
          <Dugme onClick={onClose}>{t.close}</Dugme>
        </div>
      </div>
    </div>
  );
};
