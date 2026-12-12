const form = document.getElementById("settings");
const activeFeatures = document.getElementById("active-features");
const settingsError = document.getElementById("settings-error");
const settingsSaved = document.getElementById("settings-saved");
const retryButton = document.getElementById("retry-load");
const resetButton = document.getElementById("reset-settings");
const controls = [...form.elements];
const switches = controls.filter((control) => control.type === "checkbox");
// Keep in sync with settingKeys in content/settings.js (enforced by tests/extension.test.mjs).
const settingKeys = switches.map((input) => input.id);
const api = globalThis.browser ?? globalThis.chrome;
const storage = api.storage.local;
const actionApi = api.action ?? api.browserAction;
const lastWriteForInput = new WeakMap();
let savedSettings;
let pendingResult = Promise.resolve();
let badgeColorSet = false;
let resetArmed = false;
let resetTimer;

document.getElementById("ext-version").textContent = `v${api.runtime.getManifest().version}`;

function setActiveBadge(count) {
  if (!actionApi?.setBadgeText) return;
  try {
    actionApi.setBadgeText({ text: count > 0 ? String(count) : "" })?.catch?.(() => {});
    if (count > 0 && !badgeColorSet) {
      badgeColorSet = true;
      actionApi.setBadgeBackgroundColor?.({ color: "#b3002b" })?.catch?.(() => {});
    }
  } catch {
    // The toolbar badge is best-effort; the popup count is the source of truth.
  }
}

function updateActiveFeatures() {
  const count = switches.filter((input) => input.checked).length;
  const label = count === 1 ? "feature" : "features";
  activeFeatures.value = `${count} ${label} active`;
  setActiveBadge(count);
}

function savedChecked(input) {
  const value = savedSettings[input.id];
  return typeof value === "boolean" ? value : input.defaultChecked;
}

function reportStorageError(action, error) {
  const message = action === "load" ? settingsError.parentElement.dataset.loadError : "Could not save settings. Try again.";
  settingsSaved.textContent = "";
  retryButton.hidden = action !== "load";
  settingsError.textContent = message;
  console.error(message, error);
}

function enableSwitchTransitions() {
  // Flush styles so initial checked states settle before transitions turn on.
  void document.body.offsetWidth;
  document.body.classList.add("is-ready");
}

async function loadSettings(focusFirst = false) {
  document.body.classList.remove("is-ready");
  try {
    savedSettings = await storage.get(settingKeys);
    for (const input of switches) input.checked = savedChecked(input);
    updateActiveFeatures();
    for (const control of controls) control.disabled = false;
    retryButton.hidden = true;
    enableSwitchTransitions();
    if (focusFirst) switches[0]?.focus();
  } catch (error) {
    activeFeatures.value = "";
    setActiveBadge(0);
    reportStorageError("load", error);
    enableSwitchTransitions();
  }
}

function saveSettings(inputs, write) {
  const values = Object.fromEntries(inputs.map((input) => [input.id, input.checked]));
  updateActiveFeatures();
  settingsError.textContent = "";
  retryButton.hidden = true;
  settingsSaved.textContent = "Saving…";

  // Send writes before the popup can close, then reconcile their results in click order.
  const result = write(values).then(
    () => ({ ok: true }),
    (error) => ({ ok: false, error }),
  );
  const operation = pendingResult.then(async () => {
    const { ok, error } = await result;
    if (ok) {
      Object.assign(savedSettings ??= {}, values);
      if (pendingResult === operation) settingsSaved.textContent = "Saved";
      return;
    }

    const affected = inputs.filter((input) => lastWriteForInput.get(input) === operation);
    if (!affected.length) return;
    for (const input of affected) input.checked = savedChecked(input);
    updateActiveFeatures();
    reportStorageError("save", error);
  });
  for (const input of inputs) lastWriteForInput.set(input, operation);
  pendingResult = operation;
}

function disarmReset() {
  resetArmed = false;
  clearTimeout(resetTimer);
  resetButton.textContent = "Reset";
  resetButton.classList.remove("is-confirming");
}

form.addEventListener("change", (event) => {
  const input = event.target;
  if (!switches.includes(input)) return;

  saveSettings([input], (values) => storage.set(values));
});

form.addEventListener("reset", (event) => {
  event.preventDefault();
  for (const input of switches) input.checked = input.defaultChecked;
  saveSettings(switches, () => storage.remove(settingKeys));
  disarmReset();
});

resetButton.addEventListener("click", (event) => {
  if (!resetArmed) {
    // First click only arms the button. The form reset event fires on the second click.
    event.preventDefault();
    resetArmed = true;
    resetButton.textContent = "Confirm reset?";
    resetButton.classList.add("is-confirming");
    resetTimer = setTimeout(disarmReset, 4000);
  }
});

retryButton.addEventListener("click", () => {
  retryButton.hidden = true;
  settingsError.textContent = "";
  settingsSaved.textContent = "";
  activeFeatures.value = "Loading settings…";
  for (const control of controls) control.disabled = true;
  disarmReset();
  loadSettings(true);
});

loadSettings();
