# Google Play のストア画像（techgymjp/play-publisher の「Upload store listing」が読む場所）

- パッケージ名：`jp.techgym.kamakiri`
- スクリーンショット：`<言語>/screenshots/1-special.jpg` 〜 `6-title.jpg`（1920×1080、名前順に登録される）
  - 15 言語：ja-JP, en-US, es-419, pt-BR, de-DE, fr-FR, it-IT, ko-KR, zh-TW, id, ru-RU, vi, tr-TR, th, ar（各 6 枚）
  - ゲーム画面は、それぞれの言語のゲームの画面（ゲームは 15 言語に対応）
- フィーチャーグラフィック：`<言語>/feature-graphic.png`（1024×500、15 言語すべて）
  - タイトルは `scripts/store/titles.json`。ja-JP・en-US は Google Play に登録済みのタイトル、
    ほかの 13 言語は英語のタイトル（Mantis Fighter 3D: Bug Battle）を訳したもの
  - 作り直し：`FEATURE_ONLY=1 node scripts/store/compose.js scripts/store/src <Noto フォントを入れたフォルダ> docs/store/play`
- アイコンと掲載文はここに置かない（登録済みのものを変えないため）
- 画像の作り直し：`scripts/store/capture.js` で各言語のゲーム画面を撮影し、`scripts/store/compose.js` でキャプションを付ける
  （キャプションは `scripts/store/captions.json`）。撮影には Noto フォントを読み込ませる（`scripts/store/fontinject.js`）
