import React, { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { Check, Copy, ExternalLink, FolderOpen } from "lucide-react";
import {
  Anahtar, AyarBolumu, AyarlarSayfasi, AyarSatiri, Dugme, GenelBolumu, GuncellemeKarti, HakkindaBolumu, Secim,
  TemaBolumu, type GuncellemeDurumu,
} from "./components/ayarlar";
import { AppSettings, ExtensionInfo, ThemeMode } from "./types";
import { translations } from "./i18n";
import { temaNormallestir, temaUygula } from "./tema";

const DEPO = "https://github.com/tarusatolye/indirme-yoneticisi";
const UCUNCU_TARAF = [
  { ad: "yt-dlp", lisans: "Unlicense", url: "https://github.com/yt-dlp/yt-dlp" },
  { ad: "FFmpeg", lisans: "LGPL / GPL", url: "https://ffmpeg.org" },
  { ad: "React", lisans: "MIT", url: "https://github.com/facebook/react" },
  { ad: "Electron", lisans: "MIT", url: "https://github.com/electron/electron" },
];

const VARSAYILAN: AppSettings = {
  download_dir: "",
  segment_count: 8,
  max_concurrent: 3,
  port: 48213,
  ytdlp_path: "yt-dlp",
  language: "tr",
  theme: "system",
  start_at_login: false,
  auto_update_check: true,
};

/** Sayı girişi: yazarken yerel metin tutulur, geçerli aralıktaysa anında kaydedilir. */
const SayiGirisi: React.FC<{ deger: number; en: number; çok: number; etiket: string; onDegis: (n: number) => void }> = ({ deger, en, çok, etiket, onDegis }) => {
  const [metin, setMetin] = useState(String(deger));
  useEffect(() => setMetin(String(deger)), [deger]);
  return (
    <input
      type="number"
      className="tarus-input indir-ayar-giris"
      aria-label={etiket}
      min={en}
      max={çok}
      value={metin}
      onChange={(e) => {
        setMetin(e.target.value);
        const n = parseInt(e.target.value, 10);
        if (Number.isInteger(n) && n >= en && n <= çok && n !== deger) onDegis(n);
      }}
      onBlur={() => setMetin(String(deger))}
    />
  );
};

export const AyarlarPenceresi: React.FC = () => {
  const [s, setS] = useState<AppSettings>(VARSAYILAN);
  const [yuklendi, setYuklendi] = useState(false);
  const [surum, setSurum] = useState(__APP_VERSION__);
  const [durum, setDurum] = useState<GuncellemeDurumu>({ kind: "idle" });
  const [ext, setExt] = useState<ExtensionInfo | null>(null);
  const [kopyalandi, setKopyalandi] = useState(false);

  const dil = s.language || "tr";
  const t = translations[dil];
  const sp = t.settingsPage;

  useEffect(() => {
    invoke<AppSettings>("get_settings").then((x) => { setS({ ...VARSAYILAN, ...x, theme: temaNormallestir(x.theme) }); setYuklendi(true); }).catch(console.error);
    invoke<{ version: string }>("get_app_info").then((i) => setSurum(i.version)).catch(console.error);
    invoke<GuncellemeDurumu>("get_update_state").then(setDurum).catch(console.error);
    invoke<ExtensionInfo>("get_extension_info").then(setExt).catch(console.error);
    const kapat = [
      listen<AppSettings>("settings_changed", (e) => setS({ ...VARSAYILAN, ...e.payload, theme: temaNormallestir(e.payload.theme) })),
      listen<GuncellemeDurumu>("update_state", (e) => setDurum(e.payload)),
      listen<{ isConnected: boolean; browser?: string }>("extension_status", () => {
        invoke<ExtensionInfo>("get_extension_info").then(setExt).catch(console.error);
      }),
    ];
    return () => kapat.forEach((p) => p.then((f) => f()));
  }, []);

  useEffect(() => temaUygula(s.theme), [s.theme]);
  useEffect(() => { document.title = sp.title; }, [sp.title]);

  /** Anında kayıt: yerel durum + ana süreç (ana pencere `settings_changed` ile haberdar olur). */
  const kaydet = useCallback((yama: Partial<AppSettings>) => {
    setS((onceki) => ({ ...onceki, ...yama }));
    invoke("save_settings", { newSettings: yama }).catch(console.error);
  }, []);

  const baglanti = (url: string) => { invoke("open_external", { url }).catch(console.error); };
  const simge = <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" />;

  if (!yuklendi) return null;

  const eklentiIcerik = (
    <>
      <AyarBolumu>
        <AyarSatiri
          etiket={sp.extStatus}
          aciklama={ext?.isConnected ? undefined : t.extensionModal.howItWorks}
          deger={ext?.isConnected ? t.extensionModal.statusConnected : t.extensionModal.statusDisconnected}
        />
        {ext?.isConnected && (
          <AyarSatiri
            etiket={sp.extBrowser}
            deger={`${ext.browser ? ext.browser.toUpperCase() : "WebExtension"} · ${t.extensionModal.bridgePort}: ${ext.port}`}
          />
        )}
      </AyarBolumu>
      <AyarBolumu baslik={sp.extInstall}>
        <AyarSatiri etiket={sp.extChrome}>
          <Dugme simge={ExternalLink} onClick={() => invoke("open_browser_extensions_page", { browser: "chrome" })}>{sp.extOpen}</Dugme>
        </AyarSatiri>
        <AyarSatiri etiket={sp.extEdge}>
          <Dugme simge={ExternalLink} onClick={() => invoke("open_browser_extensions_page", { browser: "edge" })}>{sp.extOpen}</Dugme>
        </AyarSatiri>
      </AyarBolumu>
      <AyarBolumu baslik={sp.extFiles} aciklama={sp.extFilesDesc}>
        <AyarSatiri etiket={sp.extOpenFolder} aciklama={ext?.path}>
          <Dugme simge={FolderOpen} onClick={() => invoke("open_extension_folder")}>{sp.extOpenFolder}</Dugme>
        </AyarSatiri>
        <AyarSatiri etiket={sp.extCopyPath}>
          <Dugme
            simge={kopyalandi ? Check : Copy}
            onClick={async () => {
              await invoke("copy_extension_path");
              setKopyalandi(true);
              setTimeout(() => setKopyalandi(false), 2000);
            }}
          >
            {kopyalandi ? sp.extCopied : sp.extCopyPath}
          </Dugme>
        </AyarSatiri>
      </AyarBolumu>
    </>
  );

  return (
    <AyarlarSayfasi
      dil={dil}
      uygulama={t.appTitle}
      simge={simge}
      surum={surum}
      tema={<TemaBolumu dil={dil} tema={s.theme || "system"} onDegis={(tema) => kaydet({ theme: tema as ThemeMode })} />}
      genel={
        <GenelBolumu
          dil={dil}
          onDil={(l) => kaydet({ language: l })}
          giristeBaslat={!!s.start_at_login}
          onGiristeBaslat={(v) => kaydet({ start_at_login: v })}
          ek={
            <>
              <AyarSatiri etiket={sp.downloadDir} aciklama={sp.downloadDirDesc}>
                <input
                  type="text"
                  className="tarus-input indir-ayar-giris is-genis"
                  aria-label={sp.downloadDir}
                  value={s.download_dir}
                  onChange={(e) => kaydet({ download_dir: e.target.value })}
                />
              </AyarSatiri>
              <AyarSatiri etiket={sp.segmentCount} aciklama={sp.segmentCountDesc}>
                <Secim
                  deger={String(s.segment_count)}
                  onDegis={(v) => kaydet({ segment_count: parseInt(v, 10) })}
                  etiket={sp.segmentCount}
                  secenekler={[
                    { value: "1", label: sp.segOne },
                    { value: "2", label: "2" },
                    { value: "4", label: "4" },
                    { value: "8", label: sp.segDefault },
                    { value: "16", label: sp.segMax },
                  ]}
                />
              </AyarSatiri>
              <AyarSatiri etiket={sp.maxConcurrent} aciklama={sp.maxConcurrentDesc}>
                <SayiGirisi deger={s.max_concurrent} en={1} çok={10} etiket={sp.maxConcurrent} onDegis={(n) => kaydet({ max_concurrent: n })} />
              </AyarSatiri>
              <AyarSatiri etiket={sp.port} aciklama={sp.portDesc}>
                <SayiGirisi deger={s.port} en={1024} çok={65535} etiket={sp.port} onDegis={(n) => kaydet({ port: n })} />
              </AyarSatiri>
            </>
          }
        />
      }
      ozel={[{ id: "eklenti", tur: "eklenti", ad: sp.tabExtension, icerik: eklentiIcerik }]}
      hakkinda={
        <HakkindaBolumu
          dil={dil}
          uygulama={t.appTitle}
          simge={simge}
          surum={surum}
          aciklama={t.settingsModal.aboutSubtitle}
          depoUrl={DEPO}
          sozlesmeUrl={`${DEPO}/blob/main/KULLANIM-SOZLESMESI.md`}
          ucuncuTaraf={UCUNCU_TARAF}
          onBaglanti={baglanti}
          guncelleme={
            <GuncellemeKarti
              dil={dil}
              durum={durum}
              otomatik={s.auto_update_check !== false}
              onOtomatik={(v) => kaydet({ auto_update_check: v })}
              onDenetle={() => { invoke("check_for_updates").catch(console.error); }}
              onYenidenBaslat={() => { invoke("restart_and_update").catch(console.error); }}
            />
          }
        />
      }
    />
  );
};
