# Contributing

Thanks for taking the time to improve Better YouTube. The project is small on purpose: plain JavaScript, plain CSS, no build step, and one `storage` permission. Keep changes in that spirit.

## Before you start

Open an issue for a bug or a new hide toggle. It is easier to agree on the behavior before writing code. Small fixes, like a broken selector or a typo, can go straight to a pull request.

Do not report security problems in a public issue. See [SECURITY.md](SECURITY.md).

## Setup

You need Node 20 or newer. Clone the repo and install the dev tools:

```sh
git clone https://github.com/UmarKhan19/better-youtube.git
cd better-youtube
npm ci
```

There is no build step for the extension itself. Load the repo folder as an unpacked extension in Chrome, or select `manifest.json` in `about:debugging` in Firefox.

## Checks

Run both checks before you open a pull request:

```sh
npm test
npm run lint
```

`npm test` runs the Node test suite in `tests/`. It checks that the popup switches and the content script setting list stay in sync, that the manifest files exist, and that the motion and accessibility rules still hold.

`npm run lint` runs `web-ext lint` against the manifest. Run it before loading the add-on in Firefox or Zen. A bad manifest there fails with a generic "Extension is invalid" error, and the lint names the real problem.

To build the store ZIP:

```sh
npm run build
```

The ZIP lands in `dist/`. Do not commit `dist/` or `node_modules/`.

## Adding a setting

A setting touches three places:

1. Add a checkbox to `popup/index.html`. Give it an `id`, `role="switch"`, and an `aria-describedby` that points at the description span. Put it in the right fieldset.
2. Add the same id to `settingKeys` in `content/settings.js`.
3. Wire the behavior in a content stylesheet or in the content script.

The tests fail if the popup ids and `settingKeys` drift apart. Add a test if the change has logic worth testing.

## Style

Match the code around you. The extension has no framework, no bundler, and no runtime dependencies. Keep it that way unless there is a strong reason.

- Use the existing CSS variables and motion tokens instead of hardcoded durations, easing, or colors.
- Keep selectors scoped to YouTube elements and the `data-better-youtube` attribute.
- Do not add permissions, network requests, analytics, or remote code. The extension only needs `storage`.
- Add a `prefers-reduced-motion` guard when you add motion.
- Keep the popup usable with a keyboard and a screen reader.

## Pull requests

- Keep one logical change per pull request.
- Use an imperative, short title, for example `Hide the Create button` or `Fix theater mode on Shorts`.
- Fill in the pull request template. Include before and after screenshots for anything visible.
- Update `README.md` when behavior or setup changes. Add a line to `CHANGELOG.md` for user-visible changes.
- Make sure `npm test` and `npm run lint` pass.

Every pull request needs a review from the code owner before it can merge. Pull requests are squash-merged, so the title becomes the commit message.

## License

By contributing, you agree that your changes are released under the [MIT License](LICENSE).
