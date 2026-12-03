/**
 * Minimal debounce, API-compatible with MUI's `debounce` (default 166ms wait,
 * `.clear()` to cancel a pending call). Lives in core so the domain-neutral D3
 * engine has no `@mui/material` dependency.
 */
export type Debounced<T extends (...args: never[]) => void> = ((
  ...args: Parameters<T>
) => void) & { clear: () => void };

export function debounce<T extends (...args: never[]) => void>(
  func: T,
  wait = 166,
): Debounced<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;

  function debounced(this: unknown, ...args: Parameters<T>): void {
    const later = () => {
      timeout = undefined;
      func.apply(this, args);
    };
    if (timeout !== undefined) clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  }

  debounced.clear = () => {
    if (timeout !== undefined) {
      clearTimeout(timeout);
      timeout = undefined;
    }
  };

  return debounced;
}
