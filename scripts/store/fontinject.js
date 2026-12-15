// ページに Noto フォント（検証用サーバー）を読み込ませる。ゲームの表示を実機の Android に近づけるため
module.exports = async function injectFonts(p) {
  await p.evaluate(async () => {
    const base = 'http://localhost:8125/node_modules/@fontsource/';
    for (const f of ['noto-sans/400', 'noto-sans/700', 'noto-sans/900', 'noto-sans-jp/400', 'noto-sans-jp/700', 'noto-sans-jp/900',
      'noto-sans-kr/400', 'noto-sans-kr/700', 'noto-sans-kr/900', 'noto-sans-tc/400', 'noto-sans-tc/700', 'noto-sans-tc/900',
      'noto-sans-thai/400', 'noto-sans-thai/700', 'noto-sans-thai/900', 'noto-sans-arabic/400', 'noto-sans-arabic/700', 'noto-sans-arabic/900']) {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + f + '.css'; document.head.appendChild(l);
    }
    const st = document.createElement('style');
    st.textContent = 'body{font-family:"Noto Sans","Noto Sans JP",sans-serif}html:lang(ja) body{font-family:"Noto Sans JP",sans-serif}';
    document.head.appendChild(st);
    await new Promise(r => setTimeout(r, 800));
    const txt = document.body.innerText;
    for (const fam of ['Noto Sans', 'Noto Sans JP', 'Noto Sans KR', 'Noto Sans TC', 'Noto Sans Thai', 'Noto Sans Arabic'])
      for (const w of [400, 700, 900]) { try { await document.fonts.load(`${w} 20px "${fam}"`, txt + '0123456789ABCabcكงก한國'); } catch (e) {} }
    await document.fonts.ready;
  });
};
