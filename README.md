# Better YouTube

<img src="icons/icon-128.png" align="right" width="96" height="96" alt="Better YouTube icon">

Better YouTube hides comments, the up-next sidebar, Shorts shelves, and other parts of YouTube you would rather not see. Ten switches in the popup control what changes, and each one applies without a reload.

- `storage` is the only permission. The extension makes no network requests and has no background page.
- Full-height theater and automatic theater mode, plus switches for comments and the up-next sidebar.
- Five videos per row on the home feed, with extra rows such as Shorts shelves hidden.
- Chrome and Firefox. Firefox needs version 140 or newer, and Firefox for Android needs version 142 or newer.

[![CI](https://github.com/UmarKhan19/better-youtube/actions/workflows/ci.yml/badge.svg)](https://github.com/UmarKhan19/better-youtube/actions/workflows/ci.yml)

<p align="center">
  <img src="media/popup.png" alt="The Better YouTube popup, with switches grouped under Watch page, Feed, and Appearance" width="432">
</p>

## Before and after

Real YouTube pages at 1440 x 900 in Chrome. Each pair shows the same page with a setting off and on, switched live without a reload.

[![Before and after: theater mode, watch page, home feed, voice search, and collapsed sidebar](media/before-after/overview.webp)](media/before-after/overview.webp)

Full-size pairs are in [`media/before-after/`](media/before-after).

## Installation

Clone the repo or download it as a ZIP and unpack it somewhere you will find it again.

```sh
git clone https://github.com/UmarKhan19/better-youtube.git
```

### Chrome

1. Open `chrome://extensions`.
2. Turn on Developer mode.
3. Click Load unpacked and choose the repo folder.

### Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Choose Load Temporary Add-on.
3. Select `manifest.json` in the repo folder.

Firefox removes temporary add-ons when the browser restarts. Repeat these steps after a restart, or sign the add-on to keep it installed.

## Usage

Open YouTube and click the Better YouTube icon in the toolbar. Flip the switches you want. YouTube applies each change right away. The toolbar badge and the popup footer both count how many switches are on.

The Reset button in the footer turns every switch off. It takes a second click to confirm, and cancels itself after four seconds.

### Settings

| Setting | What it does |
| --- | --- |
| Full-height theater | Fills the window height with the player in theater mode, below the top bar |
| Auto theater mode | Opens watch pages in theater mode |
| Hide comments | Removes the comments under the video |
| Hide recommendations | Hides the up-next sidebar and gives the player the width back. Playlists, chat, and open panels keep the sidebar |
| Hide misc. content | Hides extra home rows, such as Shorts shelves |
| Five videos per row | Shows five videos per row on the home feed |
| Gray background in dark mode | Uses `#222` instead of pure black in dark mode |
| Hide Create button | Hides the Create button in the top bar |
| Hide voice search | Hides voice search in the top bar |
| Hide collapsed sidebar | Hides the mini sidebar when it is collapsed |

## How it works

The content script reads your saved switches and writes the active ones to a `data-better-youtube` attribute on the `<html>` element. The stylesheets in `content/` match on that attribute and hide or resize the page.

Auto theater mode is the only part that clicks anything. It waits for the player controls, presses the theater button, and does not switch theater back on after you turn it off by hand.

## Development

Install the dev tools once:

```sh
npm ci
```

Run the tests, the manifest lint, and the store build from the repo root:

```sh
npm test
npm run lint
npm run build
```

`npm test` runs the Node test suite. `npm run lint` runs `web-ext lint`; run it before loading the add-on in Firefox or Zen, because a bad manifest there fails with a generic "Extension is invalid" error and the lint names the actual problem.

Regenerate the icons after changing the mark in `tools/generate-icons.py`. The script needs Pillow.

```sh
python3 tools/generate-icons.py
```

`npm run build` runs `tools/build-zip.sh`. The script reads the version from `manifest.json` and writes `dist/better-youtube-v<version>.zip`, with `manifest.json` at the ZIP root as AMO and the Chrome Web Store expect. It packs only `manifest.json`, `content/`, `icons/`, and `popup/`; tests, tools, and media stay out.

The popup reads its setting keys from the checkbox IDs in `popup/index.html`. Content scripts cannot read the popup DOM, so `content/settings.js` keeps its own list. To add a setting, add the checkbox to the popup, add the key to `settingKeys`, and wire it up in the content script or a stylesheet. The tests fail if the two lists drift apart.

## Contributing

Found a bug, or a page element you want hidden? Open [an issue](https://github.com/UmarKhan19/better-youtube/issues). Pull requests are welcome; read [CONTRIBUTING.md](CONTRIBUTING.md) for setup, the checks, and the review process.

Please report security issues privately as described in [SECURITY.md](SECURITY.md).

## Privacy

Settings stay in local extension storage. The extension makes no network requests. Read [PRIVACY.md](PRIVACY.md).

Built by [UmarKhan19](https://github.com/UmarKhan19).

## License

[MIT](LICENSE)
