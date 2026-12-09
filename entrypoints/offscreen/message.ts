/** Messages the background sends to the offscreen document. */
export type OffscreenMessage = { type: "copy-to-clipboard"; text: string };

export function isOffscreenMessage(message: unknown): message is OffscreenMessage {
  return (
    typeof message === "object" &&
    message !== null &&
    "type" in message &&
    message.type === "copy-to-clipboard" &&
    "text" in message &&
    typeof message.text === "string"
  );
}
