# Monaco Diff Editor - VSCode風差分ツール

Monaco Editorを使用してVSCodeライクな差分表示ツールを実装したプロジェクトです。

## 機能

- **並列差分表示**: 元のコードと変更後のコードを左右に並べて表示
- **シンタックスハイライト**: JavaScript、TypeScript、HTML、CSS、JSON、Python、Java、C#をサポート
- **VSCode風UI**: ダークテーマでVSCodeに近い見た目
- **インタラクティブ**: 言語の切り替え、サンプルデータの読み込み
- **差分の可視化**: 追加・削除・変更された行を色分けして表示

## 使用方法

1. プロジェクトを起動:
   ```bash
   npm run serve
   ```

2. ブラウザで http://localhost:8080 にアクセス

3. 操作:
   - 「サンプル差分を読み込み」: 各言語のサンプルコードを表示
   - 言語切り替え: ドロップダウンから対象言語を選択
   - 「クリア」: エディターの内容をクリア

## ファイル構成

- `index.html`: メインのHTMLファイル
- `script.js`: Monaco Diff Editorの初期化とロジック
- `package.json`: プロジェクト設定と依存関係

## 特徴

- Monaco EditorのDiff Editorを活用
- 複数プログラミング言語のサンプル差分を内蔵
- レスポンシブデザイン
- VSCodeライクなダークテーマ