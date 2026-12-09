import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface OnboardingProgressProps {
  total: number;
  currentIndex: number;
  onSelect: (index: number) => void;
}

export const OnboardingProgress: React.FC<OnboardingProgressProps> = ({
  total,
  currentIndex,
  onSelect,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <div
      className="ht-ob-progress-row"
      role="tablist"
      aria-label={`Onboarding slide ${currentIndex + 1} of ${total}`}
    >
      {Array.from({ length: total }, (_, index) => {
        const isActive = index === currentIndex;
        return (
          <button
            key={index}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={`Go to slide ${index + 1}`}
            className="ht-ob-dot-btn"
            onClick={() => onSelect(index)}
          >
            <motion.span
              className="ht-ob-dot-pill"
              initial={false}
              animate={{
                width: isActive ? 26 : 8,
                backgroundColor: isActive ? '#174F52' : '#CBD6D4',
              }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 380, damping: 28 }
              }
            />
          </button>
        );
      })}
    </div>
  );
};
