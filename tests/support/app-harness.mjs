// Runs the app's real screens, hooks and API client under node:test, without a device or a browser.
// Only the platform is replaced: native components, toasts, storage and the network.
// The router pieces that decide which screen stays mounted and which params it reads are expo-router's own.
import { createRequire, registerHooks } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT_URL = new URL("../../", import.meta.url);
const require = createRequire(new URL("package.json", ROOT_URL));
// Importing it would make node read its 9 MB once more to list its exports, for every test file.
const ts = require("typescript");
const SRC_URL = new URL("src/", ROOT_URL).href;
const STUBS_URL = new URL("./platform-stubs.cjs", import.meta.url).href;

const STUBBED_MODULES = new Set([
  "react-native",
  "react-native-keyboard-controller",
  "react-native-gesture-handler",
  "react-native-reanimated",
  "react-native-sortables",
  "@expo/ui",
  "expo-router",
  "expo-router/react-navigation",
  "expo-router/stack",
  "expo-router/tabs",
  "expo-clipboard",
  "expo-font",
  "expo-image-picker",
  "expo-linking",
  "expo-secure-store",
  "sonner-native",
]);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (STUBBED_MODULES.has(specifier) || specifier.startsWith("@expo/vector-icons")) return { url: STUBS_URL, shortCircuit: true };
    // metro.config.js leaves the same file out of the app.
    if (specifier.endsWith("/html_processor.js") && context.parentURL?.includes("/budoux/")) return { url: STUBS_URL, shortCircuit: true };
    if (specifier.startsWith(".") && context.parentURL?.startsWith(SRC_URL)) {
      for (const extension of ["", ".ts", ".tsx"]) {
        const url = new URL(specifier + extension, context.parentURL);
        if (/\.\w+$/.test(url.pathname) && existsSync(url)) return { url: url.href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (!url.startsWith("file:")) return nextLoad(url, context);
    if (/\.(png|ttf)$/.test(url)) return { format: "commonjs", source: `module.exports = ${JSON.stringify(url)};`, shortCircuit: true };
    if (!url.startsWith(SRC_URL) || !/\.tsx?$/.test(url)) return nextLoad(url, context);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      fileName: fileURLToPath(url),
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    });
    return { format: "commonjs", source: outputText, shortCircuit: true };
  },
});

// The few parts of a DOM that react-dom needs to mount a tree; tests read the stubs' props instead.
class FakeNode {
  constructor(nodeType, nodeName, ownerDocument) {
    Object.assign(this, { nodeType, nodeName, tagName: nodeName, ownerDocument, childNodes: [], parentNode: null, style: {}, namespaceURI: "http://www.w3.org/1999/xhtml" });
  }
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild() { return this.childNodes.at(-1) ?? null; }
  get nextSibling() { return this.parentNode?.childNodes[this.parentNode.childNodes.indexOf(this) + 1] ?? null; }
  set textContent(text) { this.childNodes = []; this.nodeValue = text; }
  insertBefore(child, before) {
    child.parentNode?.removeChild(child);
    this.childNodes.splice(before ? this.childNodes.indexOf(before) : this.childNodes.length, 0, child);
    child.parentNode = this;
    return child;
  }
  appendChild(child) { return this.insertBefore(child, null); }
  removeChild(child) {
    this.childNodes.splice(this.childNodes.indexOf(child), 1);
    child.parentNode = null;
    return child;
  }
  setAttribute() {}
  removeAttribute() {}
  addEventListener() {}
  removeEventListener() {}
}

const document = new FakeNode(9, "#document", null);
document.createElement = document.createElementNS = (...names) => new FakeNode(1, names.at(-1), document);
document.createTextNode = (text) => Object.assign(new FakeNode(3, "#text", document), { nodeValue: text });
document.createComment = (text) => Object.assign(new FakeNode(8, "#comment", document), { nodeValue: text });
document.documentElement = document.appendChild(document.createElement("html"));
document.body = document.documentElement.appendChild(document.createElement("body"));
document.activeElement = document.body;
document.defaultView = globalThis;
globalThis.document = document;
globalThis.window = globalThis;
globalThis.HTMLIFrameElement = class {};
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.__DEV__ = false;

// The API client keeps the fetch it finds when it is loaded, so this one stays and passes requests to the latest serveApi.
let answerRequest = () => Promise.reject(new Error("serveApi has not been called"));
globalThis.fetch = (request) => answerRequest(request);

export const React = require("react");
const { createRoot } = require("react-dom/client");
export const platform = require(fileURLToPath(STUBS_URL));

export const loadFromApp = (pathInSrc) => require(fileURLToPath(new URL(pathInSrc, SRC_URL)));
export const requireFromApp = require;

// Lets promises started by the app (requests, form validation) settle inside act().
export const act = (run = () => {}) =>
  React.act(async () => {
    await run();
    for (let turn = 0; turn < 20; turn++) await new Promise((resolve) => setImmediate(resolve));
  });

export async function mount(element) {
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(() => root.render(element));
  return { unmount: () => act(() => root.unmount()) };
}

// Everything a component stub shows right now, including screens kept mounted under the top one.
export const mountedProps = (componentName) => [...platform.mountedComponents.values()].filter((mounted) => mounted.name === componentName).map((mounted) => mounted.props);

export const inputWithPlaceholder = (placeholder) => mountedProps("TextInput").findLast((props) => props.placeholder === placeholder);

// Without the marks that only steer where a line may break.
const readable = (text) => String(text).replaceAll("\u00a0", " ").replaceAll("\u2060", "");

export const textIn = (node) => (Array.isArray(node) ? node.map(textIn).join("") : typeof node === "string" || typeof node === "number" ? readable(node) : node?.props ? textIn(node.props.children) : "");

export const shownTexts = () => mountedProps("Text").map(({ children }) => textIn(children));

// Everything on the page in reading order, also what components inside a Text add to it.
const domText = (node) => node.nodeValue || node.childNodes.map(domText).join("");
export const pageText = () => readable(domText(document.body));

export function buttonLabelled(label) {
  return mountedProps("Pressable").findLast((props) => props.accessibilityLabel === label || textIn(typeof props.children === "function" ? props.children({ pressed: false }) : props.children).includes(label));
}

// Answers the API client's fetch calls and keeps what was sent.
export function serveApi(answerFor) {
  const requests = [];
  answerRequest = async (apiRequest) => {
    const { method, headers } = apiRequest;
    const { pathname, searchParams } = new URL(apiRequest.url);
    const body = await apiRequest.text();
    const request = { method, path: pathname, searchParams, headers, body: body ? JSON.parse(body) : undefined };
    requests.push(request);
    const { status = 200, json } = (await answerFor(request)) ?? { status: 404, json: { error: "not found" } };
    return new Response(JSON.stringify(json), { status });
  };
  return requests;
}

// What the API answers for lists it sends in parts, 30 rows at a time.
export function answerInParts(lists, { searchParams }, answer = {}) {
  const offset = Number(searchParams.get("offset") ?? 0);
  const end = offset + Number(searchParams.get("limit") ?? 30);
  const [onlyList] = searchParams.getAll("list");
  const names = onlyList ? [onlyList] : Object.keys(lists);
  const perList = (valueOf) => Object.fromEntries(names.map((name) => [name, valueOf(lists[name])]));
  const totals = onlyList ? {} : { totals: perList((rows) => rows.length) };
  return { json: { data: { ...(onlyList ? {} : answer), ...perList((rows) => rows.slice(offset, end)) }, has_more: perList((rows) => rows.length > end), ...totals } };
}

// A stack navigator on expo-router's own StackRouter. It keeps every route of the stack mounted, as the web build does.
export function createTestStack(screens, initialRouteName, initialParams) {
  const { StackRouter } = require("expo-router/build/react-navigation/routers/StackRouter");
  const { LocalRouteParamsContext } = require("expo-router/build/Route");
  const routeNames = Object.keys(screens);
  const stackRouter = StackRouter({ initialRouteName });
  const routerOptions = { routeNames, routeGetIdList: {} };
  let setStackState;
  let stackState = {
    stale: false,
    type: "stack",
    key: "test-stack",
    index: 0,
    routeKeySeq: 0,
    routeNames,
    routes: [{ key: `${initialRouteName}-first`, name: initialRouteName, params: initialParams }],
  };

  function dispatch(type, name, params) {
    stackState = stackRouter.getStateForAction(stackState, { type, payload: { name, params } }, routerOptions).state;
    setStackState(stackState);
  }

  function TestStack() {
    const [shownState, setShownState] = React.useState(stackState);
    setStackState = setShownState;
    return shownState.routes.map((route) =>
      React.createElement(
        platform.RouteContext.Provider,
        { key: route.key, value: route },
        React.createElement(LocalRouteParamsContext.Provider, { value: route.params ?? {} }, React.createElement(screens[route.name]))
      )
    );
  }
  // What a Stack.Protected does when its guard changes: the router drops the screens that are no longer declared.
  function declareRoutes(declaredNames, replacement) {
    stackState = stackRouter.getStateForDeclaredRoutes(stackState, declaredNames, replacement);
    setStackState(stackState);
  }
  return { TestStack, dispatch, declareRoutes, routes: () => stackState.routes };
}
