import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { registerServiceWorker } from "./register-service-worker";

type Listener = (...args: unknown[]) => void;

function createMockRegistration(options?: {
  waiting?: { postMessage: ReturnType<typeof vi.fn> } | null;
  installing?: {
    state: string;
    addEventListener: ReturnType<typeof vi.fn>;
  } | null;
}) {
  const listeners = new Map<string, Listener[]>();

  return {
    waiting: options?.waiting ?? null,
    installing: options?.installing ?? null,
    addEventListener: vi.fn((event: string, listener: Listener) => {
      const list = listeners.get(event) ?? [];
      list.push(listener);
      listeners.set(event, list);
    }),
    emit(event: string) {
      for (const listener of listeners.get(event) ?? []) {
        listener();
      }
    },
  };
}

describe("registerServiceWorker", () => {
  const originalServiceWorker = Object.getOwnPropertyDescriptor(navigator, "serviceWorker");

  beforeEach(() => {
    vi.stubEnv("PROD", true);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    if (originalServiceWorker) {
      Object.defineProperty(navigator, "serviceWorker", originalServiceWorker);
    } else {
      Reflect.deleteProperty(navigator, "serviceWorker");
    }
  });

  it("returns unsupported when serviceWorker API is unavailable", () => {
    Reflect.deleteProperty(navigator, "serviceWorker");

    const onWaiting = vi.fn();
    expect(registerServiceWorker(onWaiting)).toBe("unsupported");
    expect(onWaiting).not.toHaveBeenCalled();
  });

  it("returns unsupported outside production builds", () => {
    vi.stubEnv("PROD", false);
    const register = vi.fn();
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: { register, controller: null },
    });

    const onWaiting = vi.fn();
    expect(registerServiceWorker(onWaiting)).toBe("unsupported");
    expect(register).not.toHaveBeenCalled();
  });

  it("registers /sw.js and calls onWaiting for an already-waiting worker", async () => {
    const postMessage = vi.fn();
    const registration = createMockRegistration({ waiting: { postMessage } });
    const register = vi.fn().mockResolvedValue(registration);

    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: { register, controller: {} },
    });

    const onWaiting = vi.fn();
    expect(registerServiceWorker(onWaiting)).toBe("registered");
    expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/" });

    await vi.waitFor(() => {
      expect(onWaiting).toHaveBeenCalledTimes(1);
    });

    const controller = onWaiting.mock.calls[0][0];
    controller.applyUpdate();
    expect(postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
  });

  it("notifies onWaiting when an updated worker finishes installing", async () => {
    const stateListeners: Listener[] = [];
    const installing = {
      state: "installing",
      addEventListener: vi.fn((event: string, listener: Listener) => {
        if (event === "statechange") {
          stateListeners.push(listener);
        }
      }),
    };
    const postMessage = vi.fn();
    const registration = createMockRegistration({ installing });
    const register = vi.fn().mockResolvedValue(registration);

    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: { register, controller: {} },
    });

    const onWaiting = vi.fn();
    registerServiceWorker(onWaiting);

    await vi.waitFor(() => {
      expect(registration.addEventListener).toHaveBeenCalledWith(
        "updatefound",
        expect.any(Function),
      );
    });

    registration.emit("updatefound");
    installing.state = "installed";
    registration.waiting = { postMessage };
    for (const listener of stateListeners) {
      listener();
    }

    expect(onWaiting).toHaveBeenCalledTimes(1);
    onWaiting.mock.calls[0][0].applyUpdate();
    expect(postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
  });

  it("swallows registration rejections safely", async () => {
    const register = vi.fn().mockRejectedValue(new Error("blocked"));
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: { register, controller: null },
    });

    const onWaiting = vi.fn();
    expect(registerServiceWorker(onWaiting)).toBe("registered");
    await Promise.resolve();
    expect(onWaiting).not.toHaveBeenCalled();
  });
});
