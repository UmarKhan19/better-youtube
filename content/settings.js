const { storage } = globalThis.browser ?? globalThis.chrome;
// Keep in sync with the checkbox IDs in popup/index.html (enforced by tests/extension.test.mjs).
const settingKeys = [
  "full-height-theater",
  "auto-theater-mode",
  "hide-comments",
  "hide-recommendations",
  "hide-misc-content",
  "five-column-grid",
  "dark-gray-theme",
  "hide-create-button",
  "hide-voice-search",
  "hide-collapsed-sidebar",
];
const settings = new Map();

let theaterVideoId = null;
let theaterApplied = false;
let theaterClicked = false;
let theaterTimeout;
const theaterObserver = new MutationObserver(enterTheater);
let observedPlayerWidth = 0;
const playerResizeObserver = new ResizeObserver(([{ target, contentRect: { width } }]) => {
  if (width === observedPlayerWidth) return;
  observedPlayerWidth = width;
  if (!width) return;
  requestAnimationFrame(() => {
    if (settings.get("hide-recommendations") && target.isConnected) resizePlayer();
  });
});

function watchVideoId() {
  if (location.pathname !== "/watch") return null;
  return new URLSearchParams(location.search).get("v");
}

function stopWaitingForTheater() {
  theaterObserver.disconnect();
  clearTimeout(theaterTimeout);
}

function enterTheater() {
  const watch = document.querySelector("ytd-watch-flexy[video-id]:not([hidden])");
  if (watch?.getAttribute("video-id") !== theaterVideoId || watchVideoId() !== theaterVideoId) return;

  if (watch.matches("[theater], [fullscreen]")) {
    theaterApplied = true;
    stopWaitingForTheater();
    return;
  }

  const button = watch.querySelector("button.ytp-size-button");
  if (!button || theaterClicked) return;

  theaterClicked = true;
  button.click();
}

function updateAutoTheater(retry = false) {
  const videoId = settings.get("auto-theater-mode") ? watchVideoId() : null;
  if (videoId !== theaterVideoId) {
    theaterVideoId = videoId;
    theaterApplied = false;
    theaterClicked = false;
  }
  if (theaterApplied) return;

  stopWaitingForTheater();
  if (!videoId) return;
  if (retry) theaterClicked = false;

  // Navigation can finish on either side of the initial wait for the controls.
  theaterObserver.observe(document, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["video-id", "hidden", "theater", "fullscreen"],
  });
  theaterTimeout = setTimeout(stopWaitingForTheater, 15000);
  enterTheater();
}

function resizePlayer() {
  // YouTube recalculates the video and controls on a window resize.
  window.dispatchEvent(new Event("resize"));
}

function observePlayerSize() {
  playerResizeObserver.disconnect();
  observedPlayerWidth = 0;
  if (!settings.get("hide-recommendations") || !watchVideoId()) return;

  const player = document.querySelector("ytd-watch-flexy[video-id]:not([hidden]) #player-container-outer");
  if (player) playerResizeObserver.observe(player);
}

function applySettings() {
  const enabled = settingKeys.filter((key) => settings.get(key));
  const root = document.documentElement;
  const recommendationsWereHidden = root.matches('[data-better-youtube~="hide-recommendations"]');
  if (enabled.length) {
    root.setAttribute("data-better-youtube", enabled.join(" "));
  } else {
    root.removeAttribute("data-better-youtube");
  }
  updateAutoTheater();

  const hideRecommendations = enabled.includes("hide-recommendations");
  if (recommendationsWereHidden !== hideRecommendations) {
    observePlayerSize();
    if (!hideRecommendations && watchVideoId()) resizePlayer();
  }
}

window.addEventListener("yt-navigate-finish", () => updateAutoTheater(), true);
window.addEventListener("yt-player-updated", () => {
  // The size button can appear before YouTube connects its click handler.
  queueMicrotask(() => updateAutoTheater(true));
}, true);
window.addEventListener("yt-navigate-finish", observePlayerSize, true);
storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;

  const changedKeys = settingKeys.filter((key) => Object.hasOwn(changes, key));
  if (!changedKeys.length) return;

  for (const key of changedKeys) settings.set(key, changes[key].newValue === true);
  applySettings();
});

storage.local.get(settingKeys).then((savedSettings) => {
  for (const key of settingKeys) {
    // Keep changes delivered while the initial read was pending.
    if (!settings.has(key)) settings.set(key, savedSettings[key] === true);
  }
  applySettings();
}).catch((error) => {
  console.error("Better YouTube could not load settings", error);
});
