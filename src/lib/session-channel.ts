import { usesCookieSession } from "./api";

// "signedIn" can mean another account: the cookie is shared by every tab.
export type SessionChange = "signedIn" | "signedOut";

// The other tabs of the same browser share the session cookie but not this tab's React state.
export function openSessionChannel(onChangeInOtherTab: (sessionChange: SessionChange) => void) {
  if (!usesCookieSession || typeof BroadcastChannel === "undefined") return null;
  const channel = new BroadcastChannel("cookhub-session");
  channel.onmessage = (messageEvent: MessageEvent<SessionChange>) => onChangeInOtherTab(messageEvent.data);
  return {
    announce: (sessionChange: SessionChange) => channel.postMessage(sessionChange),
    close: () => channel.close(),
  };
}
