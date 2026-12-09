# chrome-tweaks

**Browser Tweaks** is a Chrome extension, built with [WXT](https://wxt.dev), that collects
small tweaks to Chrome. It needs **Chrome 150 or later**.

## Tweaks

### Copy Link

Right-click a tab in the tab strip and choose **Copy Link** to copy that tab's URL to the
clipboard. There's no popup or notification: the menu item is the whole UI. Chrome shows
the extension's icon next to the item, and extensions can't hide it. Chrome 150 is the
first version that lets extensions add items to this menu.

It uses three permissions and no host access:

- `contextMenus` adds the menu item.
- `offscreen` lets it write to the clipboard. The service worker has no DOM, so a hidden
  offscreen document does the copy.
- `clipboardWrite` lets that document's copy through; without it, Chrome blocks the write.
  Chrome shows it at install as "Modify data you copy and paste".

The URL comes from the click event's `pageUrl`, so it doesn't need the `tabs` permission.

## Build and install

```sh
mise run build   # runs `wxt build`; output goes to .output/chrome-mv3
```

Then load it in Chrome:

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the `.output/chrome-mv3` folder.

After a rebuild, click the reload button on the extension's card.

## Dev mode

```sh
mise run dev     # runs `wxt`
```

WXT builds into `.output/chrome-mv3-dev`, opens a Chrome window with the extension loaded,
and reloads it when files change. That Chrome must be version 150 or later. If WXT finds
an older one, point it at a newer build with `binaries: { chrome: "/path/to/chrome" }` in
a `web-ext.config.ts`. Dev builds also request `tabs` and `scripting`, which WXT uses for
hot reload. Production builds don't.

## Icons

`node scripts/generate-icons.mjs` draws the grey chain-link icon and writes
`public/icon/{16,32,48,128}.png`. WXT finds icons there and adds them to the manifest.

The Chrome Web Store listing's images live in `store/`: the store icon, the small promo
tile, and the screenshot. `mise run store-images` renders each from
[`store/images.html`](store/images.html) with headless Chrome.

## Development

Tooling is pinned with [mise](https://mise.jdx.dev); git hooks run through
[hk](https://hk.jdx.dev).

```sh
mise run setup      # install tools and dependencies, register git hooks
mise run dev        # open the extension in Chrome, reloading on change
mise run build      # build into .output/chrome-mv3
mise run format     # format every file
mise run lint       # lint and type-check
mise run test       # run the test suite
mise run preflight  # format-check, lint, and test
mise run release <patch|minor|major> [--notes-file <path>]  # see Releases
```

## Releases

In Claude Code, run `/release-chrome-tweaks [patch|minor|major]`. The skill computes the
next version, writes the release notes, asks you once to confirm both, then runs the
release below and reports the GitHub Release.

`mise run release <bump> [--notes-file <path>]` runs `gh workflow run` on
[`.github/workflows/release.yml`](.github/workflows/release.yml). On main, the workflow
checks the store secrets, runs preflight, bumps `package.json`, and zips the extension. It
then commits the bump to main through GitHub's API (so the commit is signed), tags it
`vX.Y.Z`, submits the zip to the Chrome Web Store with `wxt submit`, and creates the
GitHub Release with your notes, or with GitHub's generated notes when you pass none.

Only the repository owner can run it. It uses the `chrome-web-store` environment, which
allows only main and holds four secrets: `CHROME_EXTENSION_ID`, `CHROME_PUBLISHER_ID`,
`CHROME_SERVICE_ACCOUNT_CLIENT_EMAIL`, and `CHROME_SERVICE_ACCOUNT_PRIVATE_KEY`. The
workflow uses the Chrome Web Store's v2 API with the Google Cloud service account linked
to the publisher.

To rotate the key, create a new JSON key for the service account in Google Cloud, set
`CHROME_SERVICE_ACCOUNT_PRIVATE_KEY` in the environment to its `private_key`, then delete
the old key.

## License

[MIT](LICENSE)
