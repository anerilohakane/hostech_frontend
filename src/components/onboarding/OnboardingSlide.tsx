import React from 'react';
import { motion, PanInfo, useReducedMotion } from 'framer-motion';
import { OnboardingSlideData } from '../../data/onboardingData';
import { OnboardingIllustration } from './OnboardingIllustration';

interface OnboardingSlideProps {
  slide: OnboardingSlideData;
  direction: number;
  onSwipeNext: () => void;
  onSwipePrev: () => void;
}

const SLIDE_TRANSITION = {
  duration: 0.26,
  ease: [0.22, 1, 0.36, 1] as const,
};

const SWIPE_OFFSET_THRESHOLD = 55;
const SWIPE_VELOCITY_THRESHOLD = 380;

const slideVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 48 : -48,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -48 : 48,
    opacity: 0,
  }),
};

export const OnboardingSlide: React.FC<OnboardingSlideProps> = ({
  slide,
  direction,
  onSwipeNext,
  onSwipePrev,
}) => {
  const prefersReduced = useReducedMotion();

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -SWIPE_OFFSET_THRESHOLD || info.velocity.x < -SWIPE_VELOCITY_THRESHOLD) {
      onSwipeNext();
    } else if (info.offset.x > SWIPE_OFFSET_THRESHOLD || info.velocity.x > SWIPE_VELOCITY_THRESHOLD) {
      onSwipePrev();
    }
  };

  return (
    <motion.div
      className="ht-ob-slide-frame"
      custom={direction}
      variants={prefersReduced ? undefined : slideVariants}
      initial={prefersReduced ? { opacity: 1 } : 'enter'}
      animate={prefersReduced ? { opacity: 1 } : 'center'}
      exit={prefersReduced ? { opacity: 1 } : 'exit'}
      transition={prefersReduced ? { duration: 0.01 } : SLIDE_TRANSITION}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.2}
      onDragEnd={handleDragEnd}
    >
      <OnboardingIllustration kind={slide.id} />

      <div className="ht-ob-content">
        <motion.span
          className="ht-ob-eyebrow"
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.36, delay: 0.04 }}
        >
          {slide.eyebrow}
        </motion.span>

        <motion.h1
          className="ht-ob-title"
          initial={prefersReduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.42, delay: 0.09 }}
        >
          {slide.title}
        </motion.h1>

        {slide.subtitle && (
          <motion.p
            className="ht-ob-subtitle"
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.42, delay: 0.14 }}
          >
            {slide.subtitle}
          </motion.p>
        )}

        <motion.p
          className="ht-ob-desc"
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.44, delay: 0.18 }}
        >
          {slide.description}
        </motion.p>
      </div>
    </motion.div>
  );
};
