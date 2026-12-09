import { browser } from "wxt/browser";
import { isOffscreenMessage } from "./message";

// navigator.clipboard.writeText needs a focused document, and an offscreen document never has
// focus, so copy the old way: select a textarea's contents and execCommand("copy").
const textarea = document.body.appendChild(document.createElement("textarea"));

browser.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (!isOffscreenMessage(message)) return;

  textarea.value = message.text;
  textarea.select();
  sendResponse(document.execCommand("copy"));
});
