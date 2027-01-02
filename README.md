# CookHub

**レシピのための GitHub**

CookHub は、GitHub の「リポジトリ」「フォーク」「プルリクエスト」「コミット」という考え方を、エンジニアではない一般家庭のユーザーでも迷わず使えるレベルまで簡略化してレシピに応用したプラットフォームです。

## 解決したい課題

現在のレシピサービスでは、レシピの改良が可視化されていません。

- レシピの改良の履歴が残らず、「誰が何を、なぜ変えたか」が失われる
- 良い改良案が元レシピの作者に届かず、レシピが最善の形に収束しない
- 過去バージョンに戻したいときの手段がない
- 複数人でひとつのレシピを育てていく共同作業がしづらい

## コンセプト

GitHub の概念をそのまま持ち込むのではなく、日常語の操作に置き換えています。

| GitHub の概念 | CookHub での対応（ユーザーに見える言葉） |
| --- | --- |
| リポジトリ | レシピ（材料・手順・写真をまとめたもの） |
| コミット | 変更履歴（自動で記録され、ユーザーは意識しない） |
| フォーク | 「アレンジする」ボタンで自分用にコピー |
| プルリクエスト | 「作者に送る」ボタンでアレンジを提案 |
| マージ | 作者が「取り込む」を押すだけで反映 |
| Star | 「いいね」相当。人気度の指標 |

## 主要機能

- **レシピ制作画面** — 材料・必須環境を記入し、ブロック状のUIで手順を組み立てる
- **アレンジ（フォーク）** — 既存レシピをワンタップで複製し、自分のバリエーションとして育てる。環境・人数に合わせた移植と、自由なアレンジの2種類がある
- **改良提案（プルリク相当）** — フォーク先の変更点を元レシピ作者に送信し、Before/Afterの差分を並べて表示
- **履歴・差分表示** — 過去のバージョンをいつでも閲覧・比較・復元できる
- **家系図ビュー** — 1つのレシピからどれだけ派生が生まれたかをツリー表示
- **作った報告** — レシピを作った人が、写真やひとことを作者に届けられる
- **アレンジしよう** — 地元や全国の郷土料理、しばらく見ていないレシピをホームにランダムに並べ、その場でアレンジを始められる

詳細な要件は PRD を参照してください。

## 技術スタック

- [Expo](https://expo.dev) / React Native
- [expo-router](https://docs.expo.dev/router/introduction) によるファイルベースルーティング
- TypeScript

## セットアップ

1. 依存関係をインストール

   ```bash
   pnpm install
   ```

2. アプリを起動

   ```bash
   npx expo start
   ```

出力されるオプションから、以下のいずれかでアプリを開けます。

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go)

画面のコードは `src/app` 配下にあります。

### 接続先

API の URL は `EXPO_PUBLIC_API_BASE_URL` で切り替えられます（未指定なら本番の API）。

```bash
EXPO_PUBLIC_API_BASE_URL=http://localhost:3001 npx expo start
```

ユーザーがアップロードした画像は、`EXPO_PUBLIC_IMAGE_BASE_URL` に書いた場所のものだけを表示します。
API の `S3_PUBLIC_URL`（未指定なら `<S3_ENDPOINT>/<S3_BUCKET>`）と同じ値にしてください。
未指定だと画像は読み込まれず、代わりの画像が出ます。Web 版は、値を変えたら書き出し直してください。

```bash
EXPO_PUBLIC_IMAGE_BASE_URL=http://127.0.0.1:9000/cookhub-images npx expo start
```

Web 版はトークンを保存せず、API が発行する httpOnly Cookie でログイン状態を保ちます。
そのため API 側の `CORS_ORIGINS` に Web 版のオリジンを登録しておく必要があります。

### その他

- Lint: `npm run lint`（`expo lint`）
- API の型: `npm run api-types`（隣に置いた `CookHub-Backend` の `api/openapi.yaml` から `src/lib/api-schema.d.ts` を作り直す。API の仕様を変えたら動かす）
- テスト: `npm test`（`node:test`。表示用の計算処理 `src/lib/recipe-format.ts`・`src/lib/units.ts` と、入力の検証 `src/lib/form-schemas.ts` を確認）
