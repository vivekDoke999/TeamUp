
import api from "@/lib/api";

let backendReady = false;
let readinessPromise: Promise<boolean> | null = null;

const MAX_WAIT_TIME = 120_000; // 2 minutes
const RETRY_INTERVAL = 2_500; // 2.5 seconds

export function waitForBackend(): Promise<boolean> {
  if (backendReady) {
    return Promise.resolve(true);
  }

  // Reuse an existing health-check process.
  if (readinessPromise) {
    return readinessPromise;
  }

  readinessPromise = (async () => {
    const deadline = Date.now() + MAX_WAIT_TIME;

    while (Date.now() < deadline) {
      try {
        const response = await api.get("/health", {
          timeout: 10_000,
        });

        if (response.status === 200) {
          backendReady = true;
          return true;
        }
      } catch {
        // Render may still be waking up.
      }

      await new Promise((resolve) =>
        setTimeout(resolve, RETRY_INTERVAL)
      );
    }

    return false;
  })().finally(() => {
    readinessPromise = null;
  });

  return readinessPromise;
}
