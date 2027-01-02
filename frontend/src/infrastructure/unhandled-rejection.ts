export type UnhandledRejectionHandler = (event: PromiseRejectionEvent) => void;

const defaultHandler: UnhandledRejectionHandler = (event) => {
  event.preventDefault();
  // Reload so the user is not left on a broken UI with no path to recover.
  window.location.reload();
};

export function registerUnhandledRejectionHandler(
  onUnhandledRejection: UnhandledRejectionHandler = defaultHandler
): void {
  window.addEventListener("unhandledrejection", (event) => {
    onUnhandledRejection(event as PromiseRejectionEvent);
  });
}
