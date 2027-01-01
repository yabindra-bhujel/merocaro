import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ServiceWorkerController } from "~/lib/pwa/register-service-worker";

const registerServiceWorkerMock = vi.fn<
  (onWaiting: (controller: ServiceWorkerController) => void) => string
>(() => "registered");

vi.mock("~/lib/pwa/register-service-worker", () => ({
  registerServiceWorker: (onWaiting: (controller: ServiceWorkerController) => void) =>
    registerServiceWorkerMock(onWaiting),
}));

import { PwaProvider } from "./pwa-provider";

function dispatchInstallPrompt(outcome: "accepted" | "dismissed" = "accepted") {
  const prompt = vi.fn().mockResolvedValue(undefined);
  const event = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
  };
  event.prompt = prompt;
  event.userChoice = Promise.resolve({ outcome });
  act(() => {
    window.dispatchEvent(event);
  });
  return { event, prompt };
}

describe("PwaProvider", () => {
  beforeEach(() => {
    registerServiceWorkerMock.mockClear();
    window.localStorage.clear();
  });

  it("renders nothing when no update or install prompt is available", () => {
    const { container } = render(<PwaProvider />);
    expect(container).toBeEmptyDOMElement();
    expect(registerServiceWorkerMock).toHaveBeenCalledTimes(1);
  });

  it("shows update banner and applies update when clicked", async () => {
    const user = userEvent.setup();
    const applyUpdate = vi.fn();

    render(<PwaProvider />);

    const onWaiting = registerServiceWorkerMock.mock.calls[0]?.[0];
    expect(onWaiting).toBeDefined();

    act(() => {
      onWaiting!({ applyUpdate });
    });

    expect(screen.getByText(/new version of merocaro is ready/i)).toBeVisible();
    await user.click(screen.getByRole("button", { name: /^update$/i }));
    expect(applyUpdate).toHaveBeenCalledTimes(1);
  });

  it("shows install banner on beforeinstallprompt and calls prompt on Install", async () => {
    const user = userEvent.setup();
    render(<PwaProvider />);

    const { event, prompt } = dispatchInstallPrompt("accepted");
    expect(event.defaultPrevented).toBe(true);
    expect(screen.getByText(/install merocaro for offline use/i)).toBeVisible();

    await user.click(screen.getByRole("button", { name: /^install$/i }));
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/install merocaro for offline use/i)).not.toBeInTheDocument();
  });

  it("hides install banner when Not now is clicked", async () => {
    const user = userEvent.setup();
    render(<PwaProvider />);

    dispatchInstallPrompt("dismissed");
    expect(screen.getByText(/install merocaro for offline use/i)).toBeVisible();

    await user.click(screen.getByRole("button", { name: /not now/i }));
    expect(screen.queryByText(/install merocaro for offline use/i)).not.toBeInTheDocument();
  });
});
