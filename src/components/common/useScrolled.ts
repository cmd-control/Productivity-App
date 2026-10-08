import { useState, useCallback } from 'react';

/**
 * Custom hook to track whether a container is scrolled past a given threshold.
 * Used for dynamic frosted glass sticky headers.
 */
export function useScrolled(threshold: number = 8) {
  const [isScrolled, setIsScrolled] = useState(false);

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLElement>) => {
      const scrolled = e.currentTarget.scrollTop > threshold;
      setIsScrolled((prev) => (prev !== scrolled ? scrolled : prev));
    },
    [threshold]
  );

  return { isScrolled, handleScroll };
}
