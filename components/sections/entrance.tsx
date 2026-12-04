'use client';
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
export function Entrance({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1 }}
      whileInView={reduced ? {} : { y: [8, 0] }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.35 }}
    >
      {children}
    </motion.div>
  );
}
