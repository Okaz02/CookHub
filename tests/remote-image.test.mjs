import test from "node:test";
import assert from "node:assert/strict";
import { act, loadFromApp, mount, mountedProps, platform, React, requireFromApp, serveApi } from "./support/app-harness.mjs";

const IMAGE_BASE_URL = "https://img.example.com/cookhub-images";
const UPLOADED_PATH = "/images/7/3f2b8c1e-5d4a-4b6f-9c0d-1a2b3c4d5e6f";
const PLACEHOLDER = "placeholder.png";

function loadRemoteImage(imageBaseUrl) {
  if (imageBaseUrl === undefined) delete process.env.EXPO_PUBLIC_IMAGE_BASE_URL;
  else process.env.EXPO_PUBLIC_IMAGE_BASE_URL = imageBaseUrl;
  for (const modulePath of Object.keys(requireFromApp.cache)) if (/\/src\/(lib|components)\//.test(modulePath)) delete requireFromApp.cache[modulePath];
  return loadFromApp("components/ui/RemoteImage.tsx").RemoteImage;
}

async function shownSource(RemoteImage, uri, placeholder = PLACEHOLDER) {
  const screen = await mount(React.createElement(RemoteImage, { uri, placeholder }));
  const [image] = mountedProps("Image");
  await screen.unmount();
  return image?.source;
}

test("アップロードした画像は表示する", async () => {
  for (const imageBaseUrl of [IMAGE_BASE_URL, `${IMAGE_BASE_URL}/`, "http://127.0.0.1:9000/cookhub-images"]) {
    const RemoteImage = loadRemoteImage(imageBaseUrl);
    for (const extension of ["jpg", "png", "gif", "webp"]) {
      const uri = `${imageBaseUrl.replace(/\/$/, "")}${UPLOADED_PATH}.${extension}`;
      assert.deepEqual(await shownSource(RemoteImage, uri), { uri });
    }
  }
});

test("アップロードした画像でない URL は読み込まず、代わりの画像を出す", async () => {
  const RemoteImage = loadRemoteImage(IMAGE_BASE_URL);
  const file = `${UPLOADED_PATH}.png`;
  for (const uri of [
    "https://attacker.example/a.png",
    `https://attacker.example/cookhub-images${file}`,
    `http://img.example.com/cookhub-images${file}`,
    `https://img.example.com.attacker.example/cookhub-images${file}`,
    `https://img.example.com@attacker.example/cookhub-images${file}`,
    `${IMAGE_BASE_URL}@attacker.example${file}`,
    `//img.example.com/cookhub-images${file}`,
    `https://img.example.com/another-bucket${file}`,
    `${IMAGE_BASE_URL}/images/../../another-bucket/a.png`,
    `${IMAGE_BASE_URL}${file}?viewer=1`,
    `${IMAGE_BASE_URL}${UPLOADED_PATH}.svg`,
    "data:image/png;base64,AAAA",
  ]) {
    assert.equal(await shownSource(RemoteImage, uri), PLACEHOLDER, uri);
    assert.equal(await shownSource(RemoteImage, uri, null), undefined, uri);
  }
});

test("画像の置き場所が設定されていなければ、どの URL も読み込まない", async () => {
  for (const unset of [undefined, ""]) {
    const RemoteImage = loadRemoteImage(unset);
    for (const uri of [`${IMAGE_BASE_URL}${UPLOADED_PATH}.png`, `${UPLOADED_PATH}.png`, "https://attacker.example/a.png"]) assert.equal(await shownSource(RemoteImage, uri), PLACEHOLDER, uri);
  }
});

test("読めなかった画像は代わりの画像にし、画面に戻ったときにもう一度読む", async () => {
  const RemoteImage = loadRemoteImage(IMAGE_BASE_URL);
  const uri = `${IMAGE_BASE_URL}${UPLOADED_PATH}.png`;
  const screen = await mount(React.createElement(RemoteImage, { uri, placeholder: PLACEHOLDER }));
  const image = () => mountedProps("Image")[0];
  await act(() => image().onError());
  const afterFailure = image().source;
  await act(() => platform.leaveAndComeBack());
  const afterReturn = image().source;
  await screen.unmount();
  assert.deepEqual([afterFailure, afterReturn], [PLACEHOLDER, { uri }]);
});

test("ユーザーの一覧は、他人が決めた外部のアイコンを読み込まない", async () => {
  loadRemoteImage(IMAGE_BASE_URL);
  const { UserList } = loadFromApp("components/user/UserList.tsx");
  serveApi(() => undefined);
  const uploaded = `${IMAGE_BASE_URL}${UPLOADED_PATH}.png`;
  const users = [{ user_id: 1, username: "tracker", avatar_url: "https://attacker.example/a.png" }, { user_id: 7, username: "mika", avatar_url: uploaded }];
  const screen = await mount(React.createElement(UserList, { users }));
  const remoteUris = mountedProps("Image").map(({ source }) => source.uri).filter(Boolean);
  await screen.unmount();
  assert.deepEqual(remoteUris, [uploaded]);
});
