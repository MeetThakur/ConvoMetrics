import { useEffect, useState } from 'react';

/** Where the page's text column starts, so labels on a full-width tide line up with the headline above it. */
export function usePageInset() {
  const [inset, setInset] = useState(20);
  useEffect(() => {
    const read = () => {
      const w = document.documentElement.clientWidth;
      setInset(w < 768 ? 20 : Math.max(40, (w - 1216) / 2 + 40));
    };
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);
  return inset;
}
