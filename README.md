# Better YouTube

A small browser extension that tweaks the YouTube layout. It only uses the
`storage` permission, makes no network requests, and has no background page.

## Settings

- Full-height theater and auto theater mode
- Hide comments or recommendations on the watch page
- Hide extra home feed rows, or show five videos per row
- Gray background in dark mode
- Hide the Create button, voice search, or collapsed sidebar

Settings apply immediately when you toggle them in the popup. The number in
the toolbar badge shows how many features are active.

## Install

Chrome:

1. Open `chrome://extensions`.
2. Turn on Developer mode.
3. Choose Load unpacked and select this folder.

Firefox:

1. Open `about:debugging#/runtime/this-firefox`.
2. Choose Load Temporary Add-on.
3. Select `manifest.json` in this folder.

Temporary add-ons in Firefox are removed when you restart the browser. Use
`about:debugging` again after a restart, or sign and install the extension
from addons.mozilla.org.

## Development

Run the checks:

```sh
node --test tests/extension.test.mjs
npx web-ext lint
```

The lint step validates the manifest against the Firefox extension schema.
Run it before loading the add-on in Firefox or Zen, because an invalid
manifest there only shows up as a generic "Extension is invalid" error.

Regenerate the icons in `icons/` after changing the mark in
`tools/generate-icons.py`:

```sh
python3 tools/generate-icons.py
```

The popup derives its setting keys from the checkbox IDs in
`popup/index.html`. `content/settings.js` has the same list hardcoded,
because content scripts cannot read the popup DOM. The tests check that
both lists match, so add new settings in both places.
