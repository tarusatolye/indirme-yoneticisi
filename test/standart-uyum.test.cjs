const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

function kaynaklar(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return kaynaklar(p);
    return /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

test('arayüzde yerel select, alert ve confirm kullanılmaz', () => {
  const kaba = [];
  for (const f of kaynaklar(path.join(__dirname, '..', 'src'))) {
    // Yorum satırları sayılmaz (kit dosyaları «yerel <select> yok» diye anar).
    const s = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    if (/<select[\s>]/.test(s)) kaba.push(`${f}: <select>`);
    if (/\b(window\.)?(alert|confirm)\(/.test(s)) kaba.push(`${f}: alert/confirm`);
  }
  assert.deepEqual(kaba, []);
});

test('modal perdesi sabit bg-black yerine tema zemininden (--bg) gelir', () => {
  const kaba = [];
  for (const f of kaynaklar(path.join(__dirname, '..', 'src', 'components'))) {
    const s = fs.readFileSync(f, 'utf8');
    if (/fixed inset-0[^"`']*\bbg-black\//.test(s)) kaba.push(`${f}: bg-black perde`);
  }
  assert.deepEqual(kaba, []);
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'styles', 'app.css'), 'utf8');
  assert.match(css, /\.indir-perde\s*{[^}]*var\(--bg\)/);
});

test('arayüz metninde uzun tire, büyük harf CSS ve gizli satır işlemi yok', () => {
  const kaba = [];
  for (const f of kaynaklar(path.join(__dirname, '..', 'src'))) {
    const s = fs.readFileSync(f, 'utf8');
    if (/["'>]—["'<]/.test(s)) kaba.push(`${f}: uzun tire`);
    if (/\buppercase\b/.test(s)) kaba.push(`${f}: uppercase`);
    if (/opacity-0[^"`']*group-hover:opacity-100/.test(s)) kaba.push(`${f}: satır işlemi gizli`);
  }
  assert.deepEqual(kaba, []);
});

test('index.html ikon seti ve sabit başlık standarda uyar', () => {
  const kok = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(kok, 'index.html'), 'utf8');
  assert.match(html, /<title>İndirme Yöneticisi<\/title>/);
  const ikonlar = [
    [/<link rel="icon" href="\/favicon\.ico" sizes="48x48"/, 'favicon.ico'],
    [/<link rel="icon" type="image\/svg\+xml" sizes="any" href="\/favicon\.svg"/, 'favicon.svg'],
    [/<link rel="icon" type="image\/png" sizes="32x32" href="\/favicon-32\.png"/, 'favicon-32.png'],
    [/<link rel="apple-touch-icon" sizes="180x180" href="\/apple-touch-icon\.png"/, 'apple-touch-icon.png'],
  ];
  for (const [desen, dosya] of ikonlar) {
    assert.match(html, desen);
    assert.ok(fs.existsSync(path.join(kok, 'public', dosya)), `public/${dosya} yok`);
  }
});

test('sürüm numarası yalnız package.json\'da yazılır; eklenti manifesti onunla aynıdır', () => {
  const root = path.join(__dirname, '..');
  const { version } = require('../package.json');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'Extension', 'manifest.json'), 'utf8'));
  assert.equal(manifest.version, version, 'npm run build Extension/manifest.json sürümünü eşitler');
  const kaba = [];
  for (const f of [...kaynaklar(path.join(root, 'src')), path.join(root, 'electron', 'server.cjs')]) {
    if (/['"`>]v?\.?\d+\.\d+\.\d+['"`<]/.test(fs.readFileSync(f, 'utf8'))) kaba.push(f);
  }
  assert.deepEqual(kaba, []);
});

test('eklenti manifesti hem Chrome (service_worker) hem Firefox (background.scripts + gecko id) için geçerlidir', () => {
  const root = path.join(__dirname, '..');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'Extension', 'manifest.json'), 'utf8'));
  assert.equal(manifest.background.service_worker, 'background.js');
  assert.deepEqual(manifest.background.scripts, ['background.js']);
  assert.ok(manifest.browser_specific_settings.gecko.id);
});

test('tema: varsayılan sistem, açık palet tanımlı, nötr renkler sabit hex değil', () => {
  const kok = path.join(__dirname, '..');
  assert.match(fs.readFileSync(path.join(kok, 'electron', 'main.cjs'), 'utf8'), /theme: 'system'/);
  // Gri sınıflar (bg-n181a1e …) tema token'larına (--bg, --card, --ovl-*, --text, --muted) bağlıdır; ayrı açık palet yok.
  const cfg = fs.readFileSync(path.join(kok, 'tailwind.config.js'), 'utf8');
  assert.match(cfg, /n181a1e: 'var\(--bg\)'/);
  assert.ok(!/:root\[data-theme='light'\]/.test(fs.readFileSync(path.join(kok, 'src', 'styles', 'app.css'), 'utf8')));
  const kaba = [];
  for (const f of kaynaklar(path.join(kok, 'src'))) {
    if (/\b(bg|text|border)-\[#(181a1e|8e95a5|343a46)\]/.test(fs.readFileSync(f, 'utf8'))) kaba.push(f);
  }
  assert.deepEqual(kaba, []);
});

test('Ayarlar ana pencerede sayfa: kit kopyası, ayrı pencere yok, anında kayıt', () => {
  const kok = path.join(__dirname, '..');
  const oku = (...p) => fs.readFileSync(path.join(kok, ...p), 'utf8');
  // Eski modal, Kaydet/Vazgeç ve ayrı pencere yok.
  assert.ok(!fs.existsSync(path.join(kok, 'src', 'components', 'SettingsModal.tsx')));
  assert.ok(!fs.existsSync(path.join(kok, 'ayarlar.html')));
  assert.ok(!/SettingsModal/.test(oku('src', 'App.tsx')));
  assert.ok(!/settingsModal\.(save|cancel)/.test(oku('src', 'AyarlarGorunumu.tsx')));
  const main = oku('electron', 'main.cjs');
  assert.ok(!/openSettingsWindow|open_settings|settingsWindow/.test(main));
  assert.ok(!/ayarlar\.html/.test(oku('vite.config.ts')));
  // Kit dosyaları ve kabuk bağımlılıkları yerinde.
  for (const f of ['AyarlarSayfasi', 'AyarBolumu', 'AyarSatiri', 'Anahtar', 'Secim', 'Dugme', 'SekmeSimgeleri', 'TemaBolumu',
    'GenelBolumu', 'GuncellemeKarti', 'HakkindaBolumu']) {
    assert.ok(fs.existsSync(path.join(kok, 'src', 'components', 'ayarlar', `${f}.tsx`)), `${f}.tsx yok`);
  }
  for (const f of ['src/components/ayarlar/ayarlar.i18n.ts', 'src/components/ayarlar/index.ts', 'src/styles/tarus-masaustu-ayarlar.css',
    'src/components/ui/Combobox.tsx', 'src/utils/turkce.ts']) {
    assert.ok(fs.existsSync(path.join(kok, f)), `${f} yok`);
  }
  // Ana pencere: dişli düğmesi ve yan menü öğesi sayfayı açar, içerik AyarlarGorunumu olur.
  const app = oku('src', 'App.tsx');
  assert.match(app, /sayfaAyarlarMi \? <AyarlarGorunumu/);
  assert.match(app, /onClick=\{\(\) => setSayfa\(YAN_AYARLAR\)\}/);
  // Sekmeler: Tema ilk (kit), Genel, eklenti, Hakkında + güncelleme kartı; anında kayıt.
  const sayfa = oku('src', 'AyarlarGorunumu.tsx');
  assert.match(sayfa, /tur: "eklenti"/);
  assert.match(sayfa, /<HakkindaSayfasi/);
  assert.ok(!/hakkinda=\{/.test(sayfa), 'Hakkında artık Ayarlar sekmesi değil');
  assert.match(sayfa, /<GuncellemeKarti/);
  assert.match(sayfa, /invoke\("save_settings"/);
});

test('güncelleme durumu electron-updater olaylarından üretilir', () => {
  const main = fs.readFileSync(path.join(__dirname, '..', 'electron', 'main.cjs'), 'utf8');
  for (const olay of ['checking-for-update', 'update-available', 'update-not-available', 'download-progress', 'update-downloaded']) {
    assert.match(main, new RegExp(`autoUpdater\\.on\\('${olay}'`), olay);
  }
  assert.match(main, /case 'get_update_state'/);
  assert.match(main, /auto_update_check === false/);
});

test('modallar Escape ile kapanır, ikon düğmelerinin erişilebilir adı var', () => {
  const kok = path.join(__dirname, '..');
  const app = fs.readFileSync(path.join(kok, 'src', 'App.tsx'), 'utf8');
  for (const durum of ['isAddOpen', 'isExtensionOpen', '!!detailItem']) {
    assert.match(app, new RegExp(`useEscape\\(${durum.replace('!', '!')}`), durum);
  }
  // Kenar çubuğu, araç çubuğu ve modal kapat düğmeleri aria-label taşır.
  const araclar = (app.match(/aria-label=|etiket=/g) || []).length;
  assert.ok(araclar >= 8, `App.tsx aria-label sayısı ${araclar}`);
  for (const f of ['AddDownloadModal', 'ExtensionModal', 'SegmentsModal']) {
    assert.match(fs.readFileSync(path.join(kok, 'src', 'components', `${f}.tsx`), 'utf8'), /<SimgeDugmesi[^>]*etiket=/, f);
  }
});

test('ikonlar (büyük boş durum ikonu hariç) 16 px', () => {
  const kaba = [];
  for (const f of kaynaklar(path.join(__dirname, '..', 'src', 'components'))) {
    if (/components[\\/]ui[\\/]/.test(f)) continue; // kabuk kopyası
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/<([A-Z]\w+) size=\{(\d+)\}/g)) {
      if (m[2] !== '16' && !(m[1] === 'FileText' && m[2] === '42') && !(m[1] === 'Plus' && m[2] === '10')) kaba.push(`${path.basename(f)}: ${m[1]} ${m[2]}`);
    }
  }
  assert.deepEqual(kaba, []);
});

test('ana pencere ortak UygulamaKabugu ve BosDurum kullanır, uygulama rengi tanımlı', () => {
  const kok = path.join(__dirname, '..');
  const oku = (...p) => fs.readFileSync(path.join(kok, ...p), 'utf8');
  const app = oku('src', 'App.tsx');
  assert.match(app, /<UygulamaKabugu/);
  assert.match(app, /<BosDurum/);
  assert.ok(!/<(header|footer|aside)\b/.test(app), 'elle yazılmış başlık/alt çubuk kalmamalı');
  assert.match(app, /<YanMenu/);
  assert.ok(!fs.existsSync(path.join(kok, 'src', 'components', 'Sidebar.tsx')), 'elle yazılmış yan menü kalmamalı');
  // İkon düğmeleri SimgeDugmesi (etiket zorunlu), ham araç çubuğu düğmesi yok.
  assert.match(app, /<SimgeDugmesi[^>]*etiket=/);
  assert.match(oku('src', 'marka.json'), /"renk":\s*"#[0-9a-fA-F]{6}"/);
  assert.match(oku('src', 'main.tsx'), /--uygulama-renk/);
  assert.match(oku('src', 'main.tsx'), /tarus-masaustu-ayarlar\.css[\s\S]*app\.css/);
  // Boş durum metinleri (TR + EN) i18n'de.
  const i18n = oku('src', 'i18n.ts');
  for (const k of ['İndirme Yok', 'Sonuç Bulunamadı', 'No Downloads', 'No Results Found']) assert.ok(i18n.includes(k), k);
});

test('kit dışı dosyalarda sabit renk yok: yalnız tema token\'ları; kabukta ikinci başlık satırı çizilmez', () => {
  const kok = path.join(__dirname, '..');
  const yurut = (d, cikti = []) => {
    for (const ad of fs.readdirSync(d, { withFileTypes: true })) {
      const yol = path.join(d, ad.name);
      if (ad.isDirectory()) yurut(yol, cikti); else if (/\.(tsx?|css)$/.test(ad.name)) cikti.push(yol);
    }
    return cikti;
  };
  const kit = (y) => /components[\\/]ayarlar[\\/]|ui[\\/]Combobox|styles[\\/]tarus/.test(y);
  const sabit = /#[0-9a-fA-F]{3,8}\b(?![^\n]*\*\/)|\brgba?\(|\bhsla?\(|-(blue|red|green|amber|emerald|yellow|gray|slate)-\d{2,3}\b|text-\[#|bg-\[#/;
  const kaba = [];
  for (const y of yurut(path.join(kok, 'src'))) {
    if (kit(y)) continue;
    const metin = fs.readFileSync(y, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    metin.split('\n').forEach((s, i) => { if (sabit.test(s) && !/--uygulama-renk:/.test(s)) kaba.push(`${path.relative(kok, y)}:${i + 1}`); });
  }
  assert.deepEqual(kaba, []);
  assert.match(fs.readFileSync(path.join(kok, 'src', 'styles', 'app.css'), 'utf8'), /\.indir-kabuk > \.tarus-kabuk-baslik \{ display: none/);
});

test('kit denetimi (scripts/denetim.mjs) 0 ihlal verir', () => {
  const { spawnSync } = require('child_process');
  const kok = path.join(__dirname, '..');
  const r = spawnSync('node', [path.join(kok, 'scripts', 'denetim.mjs'), kok], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout);
});
