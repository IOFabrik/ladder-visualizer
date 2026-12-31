/** A window stays responsive when long work stops this often. */
const TURN_MS = 30;

/** Returns a function that lets the browser draw and handle input when the last turn was long ago. */
export function browserTurns(): () => Promise<void> {
  let last = performance.now();
  return async () => {
    if (performance.now() - last < TURN_MS) return;
    // A browser delays timers in a hidden window by a second. It does not delay messages.
    const { port1, port2 } = new MessageChannel();
    await new Promise(resolve => { port1.onmessage = resolve; port2.postMessage(undefined); });
    port1.close();
    last = performance.now();
  };
}
