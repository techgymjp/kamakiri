// 15 言語のストア画像を作る：スクリーンショット（1920×1080・キャプション入り）とフィーチャーグラフィック（1024×500）
// 使い方: node scripts/store/compose.js <撮影した画面のフォルダ> <@fontsource の Noto フォントを入れたフォルダ> <出力先> [言語,言語…]
//   撮影した画面: <ゲームの言語>_1_special.png … _6_title.png と mantis_raw.png（scripts/store/capture.js で撮影）
//   キャプション: captions.json（1 枚 1 文）、フィーチャーグラフィックのタイトル: titles.json（Google Play に登録済みのタイトル）
//   出力を docs/store/play/<言語>/ に置き、techgymjp/play-publisher の「Upload store listing」で登録する
//   FEATURE_ONLY=1 を付けるとフィーチャーグラフィックだけ作る（撮影した画面は不要。mantis_raw.png は scripts/store/src にある）
//   フォント: npm install @fontsource/noto-sans @fontsource/noto-sans-jp @fontsource/noto-sans-kr @fontsource/noto-sans-tc @fontsource/noto-sans-thai @fontsource/noto-sans-arabic
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [shots, fontsDir, outDir, only] = process.argv.slice(2).map((a, i) => (i < 3 ? path.resolve(a) : a));
const here = __dirname;
const CAP = JSON.parse(fs.readFileSync(path.join(here, 'captions.json'), 'utf8'));
const TITLE = JSON.parse(fs.readFileSync(path.join(here, 'titles.json'), 'utf8'));
const SCENES = ['1_special', '2_fight', '3_win', '4_boss', '5_orchid', '6_title'];
// Google Play の言語コード → ゲームの言語コード（撮影した画面のファイル名の頭）
const GAME_LANG = { 'ja-JP': 'ja', 'en-US': 'en', 'es-419': 'es', 'pt-BR': 'pt', 'de-DE': 'de', 'fr-FR': 'fr', 'it-IT': 'it',
  'ko-KR': 'ko', 'zh-TW': 'zh-TW', id: 'id', 'ru-RU': 'ru', vi: 'vi', 'tr-TR': 'tr', th: 'th', ar: 'ar' };
const FAMILY = {
  'ja-JP': '"Noto Sans JP"', 'ko-KR': '"Noto Sans KR"', 'zh-TW': '"Noto Sans TC"',
  th: '"Noto Sans Thai","Noto Sans"', ar: '"Noto Sans Arabic","Noto Sans"',
};
const fam = l => `${FAMILY[l] || '"Noto Sans"'},sans-serif`;
const fs_ = p => 'file://' + path.join(fontsDir, 'node_modules/@fontsource', p);
const fontLinks = ['noto-sans/700.css', 'noto-sans/900.css', 'noto-sans-jp/900.css', 'noto-sans-kr/900.css', 'noto-sans-tc/900.css',
  'noto-sans-thai/700.css', 'noto-sans-thai/900.css', 'noto-sans-arabic/700.css', 'noto-sans-arabic/900.css']
  .map(f => `<link rel="stylesheet" href="${fs_(f)}">`).join('');
const head = (l, w, h) => `<!doctype html><html lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">${fontLinks}<style>
html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;font-family:${fam(l)}}em{font-style:normal;color:#b6ff5c}`;
const shotHtml = (l, img, cap) => head(l, 1920, 1080) + `
body{background:radial-gradient(ellipse at 50% 0%,#3d6e1a 0,#16260b 55%,#0b1306 100%)}
.cap{position:absolute;top:0;left:60px;right:60px;height:178px;display:flex;align-items:center;justify-content:center;text-align:center}
.cap span{color:#fff;font-size:72px;font-weight:900;line-height:1.15;text-shadow:0 5px 0 #14240a,0 0 30px rgba(166,255,77,.35);white-space:nowrap}
.shot{position:absolute;left:176px;top:178px;width:1568px;height:882px;border-radius:26px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.6),0 0 0 4px rgba(182,255,92,.55)}
.shot img{width:100%;height:100%;display:block}
</style></head><body><div class="cap"><span id="c">${cap}</span></div><div class="shot"><img src="${img}"></div></body></html>`;
const featHtml = (l, title) => head(l, 1024, 500) + `
body{background:#0d1208;position:relative}
.bg{position:absolute;top:0;width:820px;height:500px;background:url(${'file://' + path.join(shots, 'mantis_raw.png')}) 44% 30%/auto 560px no-repeat}
.fade{position:absolute;inset:0}
.t{position:absolute;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center}
h1{margin:0;color:#fff;font-weight:900;line-height:1.12;text-shadow:0 6px 0 #2d4a12,0 0 26px #9be04c;font-size:72px}
html[dir=ltr] .bg{right:-40px} html[dir=ltr] .fade{background:linear-gradient(90deg,#0d1208 0,#0d1208 30%,rgba(13,18,8,.75) 48%,rgba(13,18,8,0) 66%)}
html[dir=ltr] .t{left:60px}
html[dir=rtl] .bg{left:-40px;transform:scaleX(-1)} html[dir=rtl] .fade{background:linear-gradient(270deg,#0d1208 0,#0d1208 30%,rgba(13,18,8,.75) 48%,rgba(13,18,8,0) 66%)}
html[dir=rtl] .t{right:60px}
</style></head><body><div class="bg"></div><div class="fade"></div><div class="t"><h1 id="c">${title}</h1></div></body></html>`;
// 文字がはみ出さないよう、幅に合わせて文字を小さくする
async function fit(p, maxW, maxH) {
  await p.evaluate(async ([mw, mh]) => {
    const el = document.getElementById('c');
    // 文字幅を測る前に、この文に使うフォント（言語ごとに分かれた部分も）を読み込んでおく
    const fam = getComputedStyle(el).fontFamily;
    for (const w of [700, 900]) { try { await document.fonts.load(`${w} 72px ${fam}`, el.textContent); } catch (e) { /* 無視 */ } }
    await document.fonts.ready;
    let s = parseFloat(getComputedStyle(el).fontSize);
    // 1 行のキャプションは見た目の幅、折り返すタイトルは「長い語のはみ出し」と高さで判定する
    const over = () => el.tagName === 'H1'
      ? (el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().height > mh)
      : (el.getBoundingClientRect().width > mw || el.getBoundingClientRect().height > mh);
    while (over() && s > 20) { s -= 2; el.style.fontSize = s + 'px'; }
  }, [maxW, maxH]);
}
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const tmp = path.join(here, 'html'); fs.mkdirSync(tmp, { recursive: true });
  for (const l of Object.keys(CAP)) {
    if (only && !only.split(',').includes(l)) continue;
    const dir = path.join(outDir, l, 'screenshots');
    const src = GAME_LANG[l]; // その言語のゲーム画面（ゲームは 15 言語に対応）
    await p.setViewportSize({ width: 1920, height: 1080 });
    if (process.env.FEATURE_ONLY !== '1') fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; process.env.FEATURE_ONLY !== '1' && i < SCENES.length; i++) {
      const f = path.join(tmp, `${l}-${i}.html`);
      fs.writeFileSync(f, shotHtml(l, 'file://' + path.join(shots, `${src}_${SCENES[i]}.png`), CAP[l][i]));
      await p.goto('file://' + f); await fit(p, 1800, 170);
      await p.screenshot({ path: path.join(dir, `${SCENES[i].replace('_', '-')}.jpg`), type: 'jpeg', quality: 90 });
    }
    await p.setViewportSize({ width: 1024, height: 500 });
    if (!TITLE[l] || TITLE[l].startsWith('TODO')) { console.log('skip feature graphic (title unknown)', l); continue; }
    fs.mkdirSync(path.join(outDir, l), { recursive: true });
    const ff = path.join(tmp, `${l}-feat.html`);
    // アラビア語の中の英字（例: Mantis Fighter 3D:）は一まとまりの左から右の文字列として並べる
    const title = l === 'ar' ? TITLE[l].replace(/([A-Za-z0-9][A-Za-z0-9 .:\-]*[A-Za-z0-9:])/g, '<bdi dir="ltr">$1</bdi>') : TITLE[l];
    fs.writeFileSync(ff, featHtml(l, title));
    await p.goto('file://' + ff); await fit(p, 540, 420);
    await p.screenshot({ path: path.join(outDir, l, 'feature-graphic.png') });
    console.log('done', l);
  }
  await b.close();
})();
