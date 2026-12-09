import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import type { OffscreenMessage } from "./offscreen/message";

const MENU_ID = "copy-tab-link";
const OFFSCREEN_PATH = "/offscreen.html";

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(async () => {
    await browser.contextMenus.removeAll();
    // "all" doesn't cover "tab". Keep exactly one item: early Chrome 150 builds crashed when an
    // extension registered more than one "tab" item, and submenus aren't supported there yet.
    browser.contextMenus.create({ id: MENU_ID, title: "Copy Link", contexts: ["tab"] });
  });

  // An extension gets one offscreen document and each copy closes it, so overlapping copies
  // would close it under each other: run them one at a time.
  let lastCopy = Promise.resolve();

  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId !== MENU_ID) return;

    // pageUrl is the right-clicked tab's last committed URL and needs no "tabs" permission;
    // tab.url and tab.pendingUrl are only filled in when the extension has that permission.
    const url = info.pageUrl || tab?.url || tab?.pendingUrl;
    if (!url) {
      console.warn("Copy Tab Link: the right-clicked tab has no URL", tab);
      return;
    }

    lastCopy = lastCopy
      .then(() => copyToClipboard(url))
      .catch((error) => console.error("Copy Tab Link: copy failed", error));
  });
});

/** Writes `text` to the clipboard through the offscreen document (service workers have no DOM). */
async function copyToClipboard(text: string): Promise<void> {
  if (!(await hasOffscreenDocument())) {
    await browser.offscreen.createDocument({
      url: OFFSCREEN_PATH,
      reasons: ["CLIPBOARD"],
      justification: "Copy the right-clicked tab's URL to the clipboard.",
    });
  }

  try {
    const copied = await browser.runtime.sendMessage<OffscreenMessage, boolean>({
      type: "copy-to-clipboard",
      text,
    });
    if (!copied) console.error("Copy Tab Link: execCommand('copy') returned false");
  } finally {
    await browser.offscreen.closeDocument();
  }
}

async function hasOffscreenDocument(): Promise<boolean> {
  const contexts = await browser.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [browser.runtime.getURL(OFFSCREEN_PATH)],
  });
  return contexts.length > 0;
}
