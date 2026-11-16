"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { usePrefersReducedMotion } from "./reduced";

export interface PageTransitionProps {
  children?: ReactNode;
  className?: string;
}

/** Transition de page discrète : léger fondu (et micro-glissement) au montage. */
export function PageTransition({ children, className }: PageTransitionProps) {
  const reduced = usePrefersReducedMotion();
  if (reduced) {
    return (
      <div data-motion="off" className={className}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      data-motion="on"
      className={className}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
