import { randomFillSync } from "node:crypto";
import "@testing-library/jest-dom/vitest";

// jsdom does not implement WebCrypto, which Tauri's mockIPC helper needs.
if (!globalThis.crypto?.getRandomValues) {
  Object.defineProperty(globalThis, "crypto", {
    value: {
      getRandomValues: (buffer: NodeJS.ArrayBufferView) =>
        randomFillSync(buffer),
    },
  });
}
