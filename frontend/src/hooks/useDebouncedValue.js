import { useEffect, useState } from 'react';

// Debounces free-text filter/search inputs so each keystroke doesn't fire a server request —
// the actual filtering/sorting/pagination all happens server-side, so this is the one place
// client-side timing matters.
export function useDebouncedValue(value, delayMs = 350) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
