import { useSyncExternalStore } from "react";

// Phone/tablet controls show on touch screens (finger is the main pointer).
// `?touch` forces them on a computer for testing; `?touch=off` hides them.
const forced = new URLSearchParams(location.search).get("touch");
const query =
  typeof matchMedia === "function" ? matchMedia("(pointer: coarse)") : null;

function read() {
  if (forced !== null) return forced !== "off" && forced !== "0";
  return !!query?.matches;
}

function subscribe(cb: () => void) {
  query?.addEventListener("change", cb);
  return () => query?.removeEventListener("change", cb);
}

/** True when the game should show the on-screen joystick and big buttons. */
export function useTouchUI() {
  return useSyncExternalStore(subscribe, read, () => false);
}
