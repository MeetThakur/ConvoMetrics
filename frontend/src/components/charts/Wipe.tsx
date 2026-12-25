import React from 'react';
import { useInView } from '../../lib/motion';

/** Uncovers a chart from left to right, the way time runs, once it is in view. */
export const Wipe: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={`relative wipe ${seen ? 'is-seen' : ''}`}>
      {children}
    </div>
  );
};
