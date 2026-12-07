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

// jsdom does not implement matchMedia, which the theme provider reads.
if (!window.matchMedia) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}
