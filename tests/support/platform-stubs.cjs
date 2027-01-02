// Stands in for every native module the screens import. Component stubs record their current props.
const React = require("react");
const { useLocalSearchParams } = require("expo-router/build/hooks/useLocalSearchParams");

const mountedComponents = new Map();
const scrolledOffsets = [];

function stubComponent(name) {
  return function StubComponent(props) {
    const instance = React.useRef({}).current;
    React.useLayoutEffect(() => {
      mountedComponents.set(instance, { name, props });
    });
    React.useLayoutEffect(() => () => mountedComponents.delete(instance), [instance]);
    React.useImperativeHandle(props.ref, () => ({ measureInWindow: (report) => report(0, 0, 0, 0), scrollToOffset: ({ offset }) => scrolledOffsets.push(offset) }), []);
    const children = typeof props.children === "function" ? props.children({ pressed: false }) : props.children;
    return React.createElement("div", null, children);
  };
}

const RouteContext = React.createContext(null);
const toasts = [];
const recordToast = (kind) => (message, options) => toasts.push({ kind, message, ...options });
const dismissToast = (id) => {
  const shownIndex = toasts.findIndex((shownToast) => shownToast.id === id);
  if (shownIndex !== -1) toasts.splice(shownIndex, 1);
};
const router = {};
const secureItems = new Map();
const imageLibrary = { pick: async () => ({ canceled: true, assets: null }) };

const Stack = Object.assign(stubComponent("Stack"), { Screen: ({ options }) => options?.headerRight?.() ?? null, Protected: stubComponent("Protected") });
const Tabs = Object.assign(stubComponent("Tabs"), { Screen: stubComponent("TabsScreen") });

const components = {};
for (const name of ["View", "Text", "Image", "TextInput", "Pressable", "ScrollView", "ActivityIndicator", "Switch", "Modal", "KeyboardAwareScrollView", "KeyboardStickyView", "KeyboardProvider", "GestureHandlerRootView", "Toaster", "Redirect", "RNHostView", "HeaderBackButton"]) {
  components[name] = stubComponent(name);
}

const FlatListProps = stubComponent("FlatList");
function FlatList(props) {
  const rows = props.data.map((item, index) => React.createElement(React.Fragment, { key: item.key ?? item.id }, props.renderItem({ item, index })));
  return React.createElement(FlatListProps, props, props.ListHeaderComponent, rows, props.ListFooterComponent);
}

const SortableGridProps = stubComponent("SortableGrid");
function SortableGrid(props) {
  const rows = props.data.map((item, index) => React.createElement(React.Fragment, { key: props.keyExtractor(item) }, props.renderItem({ item, index })));
  return React.createElement(SortableGridProps, props, rows);
}

const focusEffects = new Set();
function useFocusEffect(effect) {
  React.useEffect(() => {
    const focusEffect = { effect, cleanUp: effect() };
    focusEffects.add(focusEffect);
    return () => {
      focusEffects.delete(focusEffect);
      focusEffect.cleanUp?.();
    };
  }, [effect]);
}
function leaveAndComeBack() {
  for (const focusEffect of focusEffects) {
    focusEffect.cleanUp?.();
    focusEffect.cleanUp = focusEffect.effect();
  }
}

const appStateListeners = new Set();
const AppState = {
  currentState: "active",
  addEventListener(eventName, listener) {
    appStateListeners.add(listener);
    return { remove: () => appStateListeners.delete(listener) };
  },
  change(nextState) {
    AppState.currentState = nextState;
    for (const listener of appStateListeners) listener(nextState);
  },
};

module.exports = {
  __esModule: true,
  default: Object.assign(stubComponent("Icon"), { Grid: SortableGrid, Handle: ({ children }) => children }),
  ...components,
  FlatList,
  BottomSheet: ({ isPresented, children }) => (isPresented ? children : null),
  Stack,
  Tabs,
  mountedComponents,
  scrolledOffsets,
  RouteContext,
  router,
  secureItems,
  imageLibrary,
  launchImageLibraryAsync: (options) => imageLibrary.pick(options),
  getItemAsync: async (key) => secureItems.get(key) ?? null,
  setItemAsync: async (key, item) => void secureItems.set(key, item),
  deleteItemAsync: async (key) => void secureItems.delete(key),
  toasts,
  toast: Object.assign(recordToast("message"), { error: recordToast("error"), success: recordToast("success"), dismiss: dismissToast }),
  Platform: { OS: process.env.TEST_PLATFORM ?? "web", select: (choices) => choices[process.env.TEST_PLATFORM ?? "web"] ?? choices.default },
  StyleSheet: { create: (styles) => styles, flatten: (style) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean)), absoluteFill: {}, hairlineWidth: 1 },
  Alert: { alert() {} },
  Keyboard: { dismiss() {} },
  AppState,
  useWindowDimensions: () => ({ width: 400, height: 800 }),
  useLocalSearchParams,
  useRoute: () => React.useContext(RouteContext),
  useRouter: () => router,
  useFocusEffect,
  leaveAndComeBack,
  useBottomTabBarHeight: () => 0,
  useAnimatedRef: () => React.useRef(null),
  useFonts: () => [true, null],
  FontDisplay: {},
};
