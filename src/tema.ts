import type { ThemeMode } from "./types";

// Tema kimlikleri kabuğun `.theme-<id>` sınıflarıdır (Ayarlar kiti TemaBolumu ile aynı).
const ACIK_TEMALAR: ThemeMode[] = ["modern", "sage", "sand"];
const TEMA_SINIFLARI = ["karanlik", "modern", "sage", "ocean", "forest", "sunset", "violet", "sand"].map((t) => `theme-${t}`);

/** Eski kayıtlardaki "light" / "dark" değerlerini yeni kimliklere çevirir. */
export const temaNormallestir = (t: unknown): ThemeMode => {
  if (t === "light") return "modern";
  if (t === "dark") return "karanlik";
  const gecerli = ["system", "karanlik", "modern", "sage", "ocean", "forest", "sunset", "violet", "sand"];
  return gecerli.includes(t as string) ? (t as ThemeMode) : "system";
};

/**
 * Temayı <html>'e uygular: kabuk `.theme-<id>` sınıfı (Ayarlar kiti token'ları) + `data-theme`
 * (ana penceredeki Tailwind gri rampası: açık aileler "light", ötekiler "dark").
 * Sistem seçiliyken işletim sistemi temasını izler; dönen işlev dinleyiciyi kaldırır.
 */
export const temaUygula = (tema: ThemeMode | undefined): (() => void) => {
  const mq = window.matchMedia("(prefers-color-scheme: light)");
  const uygula = () => {
    const mod = temaNormallestir(tema);
    const kimlik: ThemeMode = mod === "system" ? (mq.matches ? "modern" : "karanlik") : mod;
    const kok = document.documentElement;
    kok.classList.remove(...TEMA_SINIFLARI);
    kok.classList.add(`theme-${kimlik}`);
    kok.dataset.theme = ACIK_TEMALAR.includes(kimlik) ? "light" : "dark";
  };
  uygula();
  mq.addEventListener("change", uygula);
  return () => mq.removeEventListener("change", uygula);
};
