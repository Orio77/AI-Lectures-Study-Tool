import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface Props {
  index: number;
  total: number;
  narration: string;
}

export function Narration({ index, total, narration }: Props) {
  return (
    <div className="sim-narration">
      <div className="narration-step">Krok {index + 1} / {total}</div>
      <AnimatePresence mode="wait">
        <motion.p
          key={narration}
          className="narration-text"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
        >
          {narration}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
