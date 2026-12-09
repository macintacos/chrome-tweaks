# chrome-tweaks

Small tweaks to Chrome, packaged as a [WXT](https://wxt.dev) extension.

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
```

## License

[MIT](LICENSE)
