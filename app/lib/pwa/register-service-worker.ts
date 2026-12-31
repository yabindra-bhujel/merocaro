export type ServiceWorkerRegistrationState = "unsupported" | "registered" | "failed";

export interface ServiceWorkerController {
  applyUpdate: () => void;
}

export function registerServiceWorker(
  onWaiting: (controller: ServiceWorkerController) => void,
): ServiceWorkerRegistrationState {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return "unsupported";
  }

  if (!import.meta.env.PROD) {
    return "unsupported";
  }

  void navigator.serviceWorker
    .register("/sw.js", { scope: "/" })
    .then((registration) => {
      if (registration.waiting) {
        onWaiting({
          applyUpdate: () => {
            registration.waiting?.postMessage({ type: "SKIP_WAITING" });
          },
        });
      }

      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        if (!installing) {
          return;
        }

        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            onWaiting({
              applyUpdate: () => {
                registration.waiting?.postMessage({ type: "SKIP_WAITING" });
              },
            });
          }
        });
      });
    })
    .catch(() => {
      // Registration can fail on insecure origins or restrictive embedders.
    });

  return "registered";
}
