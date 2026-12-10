import { useSyncExternalStore } from "react";

type Screen = "main" | "game";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
const screenPaths: Record<Screen, string> = {
  main: `${basePath}/main`,
  game: `${basePath}/game`
};

function getScreen(): Screen {
  const pathname = window.location.pathname.replace(/\/+$/, "");
  return pathname === screenPaths.game ? "game" : "main";
}

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

export function initializeScreenRoute() {
  const pathname = screenPaths[getScreen()];
  if (window.location.pathname !== pathname) {
    window.history.replaceState(
      window.history.state,
      "",
      `${pathname}${window.location.search}${window.location.hash}`
    );
  }
}

export function navigateToScreen(screen: Screen) {
  const pathname = screenPaths[screen];
  if (window.location.pathname === pathname) return;

  window.history.pushState(null, "", pathname);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function useScreenRoute(): Screen {
  return useSyncExternalStore(subscribe, getScreen);
}
