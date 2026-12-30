// Stands in for every native module the screens import. Component stubs record their current props.
const React = require("react");
const { useLocalSearchParams } = require("expo-router/build/hooks/useLocalSearchParams");

const mountedComponents = new Map();

function stubComponent(name) {
  return function StubComponent(props) {
    const instance = React.useRef({}).current;
    React.useLayoutEffect(() => {
      mountedComponents.set(instance, { name, props });
    });
    React.useLayoutEffect(() => () => mountedComponents.delete(instance), [instance]);
    const children = typeof props.children === "function" ? props.children({ pressed: false }) : props.children;
    return React.createElement("div", null, children);
  };
}

const RouteContext = React.createContext(null);
const toasts = [];
const recordToast = (kind) => (message, options) => toasts.push({ kind, message, ...options });
const router = {};

const Stack = Object.assign(stubComponent("Stack"), { Screen: ({ options }) => options?.headerRight?.() ?? null });
const Tabs = Object.assign(stubComponent("Tabs"), { Screen: () => null });

const components = {};
for (const name of ["View", "Text", "Image", "TextInput", "Pressable", "ScrollView", "ActivityIndicator", "Switch", "Modal", "KeyboardAwareScrollView", "KeyboardStickyView", "KeyboardProvider", "GestureHandlerRootView", "Toaster", "Redirect", "RNHostView"]) {
  components[name] = stubComponent(name);
}

module.exports = {
  __esModule: true,
  default: stubComponent("Icon"),
  ...components,
  BottomSheet: ({ isPresented, children }) => (isPresented ? children : null),
  Stack,
  Tabs,
  mountedComponents,
  RouteContext,
  router,
  toasts,
  toast: Object.assign(recordToast("message"), { error: recordToast("error"), success: recordToast("success") }),
  Platform: { OS: process.env.TEST_PLATFORM ?? "web", select: (choices) => choices[process.env.TEST_PLATFORM ?? "web"] ?? choices.default },
  StyleSheet: { create: (styles) => styles, flatten: (style) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean)), absoluteFill: {}, hairlineWidth: 1 },
  Alert: { alert() {} },
  Keyboard: { dismiss() {} },
  useWindowDimensions: () => ({ width: 400, height: 800 }),
  useLocalSearchParams,
  useRoute: () => React.useContext(RouteContext),
  useRouter: () => router,
  useFocusEffect: (effect) => React.useEffect(effect, [effect]),
  useBottomTabBarHeight: () => 0,
};
