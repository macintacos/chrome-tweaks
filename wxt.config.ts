import { defineConfig } from "wxt";

export default defineConfig({
  imports: false,
  manifest: {
    name: "Browser Tweaks",
    description: "Small tweaks to Chrome.",
    // The "tab" context menu (contextMenus ContextType "tab") landed in Chrome 150.
    minimum_chrome_version: "150",
    // Without clipboardWrite, Chrome blocks execCommand("copy") in the offscreen document.
    permissions: ["contextMenus", "offscreen", "clipboardWrite"],
  },
});
