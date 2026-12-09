import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { OnboardingProgress } from './OnboardingProgress';

interface OnboardingControlsProps {
  total: number;
  currentIndex: number;
  ctaLabel: string;
  isFinal: boolean;
  onSelectSlide: (index: number) => void;
  onContinue: () => void;
}

export const OnboardingControls: React.FC<OnboardingControlsProps> = ({
  total,
  currentIndex,
  ctaLabel,
  isFinal,
  onSelectSlide,
  onContinue,
}) => {
  const prefersReduced = useReducedMotion();
  const labelWithoutArrow = ctaLabel.replace(/\s*→\s*$/, '');

  return (
    <div className="ht-ob-bottom">
      <OnboardingProgress
        total={total}
        currentIndex={currentIndex}
        onSelect={onSelectSlide}
      />

      <motion.button
        type="button"
        onClick={onContinue}
        className={`ht-ob-continue-btn ${isFinal ? 'is-final' : ''}`}
        whileTap={prefersReduced ? undefined : { scale: 0.98 }}
        animate={
          isFinal && !prefersReduced
            ? {
                boxShadow: [
                  '0 12px 26px rgba(23, 79, 82, 0.28), 0 0 0 2px rgba(241, 200, 121, 0.6)',
                  '0 14px 32px rgba(23, 79, 82, 0.36), 0 0 0 3px rgba(241, 200, 121, 0.95)',
                  '0 12px 26px rgba(23, 79, 82, 0.28), 0 0 0 2px rgba(241, 200, 121, 0.6)',
                ],
              }
            : undefined
        }
        transition={
          isFinal && !prefersReduced
            ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
            : undefined
        }
        aria-label={ctaLabel}
      >
        <span>{labelWithoutArrow}</span>
        <span className="ht-ob-cta-accent" aria-hidden="true">
          →
        </span>
      </motion.button>
    </div>
  );
};
