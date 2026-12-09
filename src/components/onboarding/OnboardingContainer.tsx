import React, { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { ONBOARDING_SLIDES } from '../../data/onboardingData';
import { OnboardingSlide } from './OnboardingSlide';
import { OnboardingControls } from './OnboardingControls';
import '../../styles/onboarding.css';

interface OnboardingContainerProps {
  onComplete: () => void;
}

export const OnboardingContainer: React.FC<OnboardingContainerProps> = ({ onComplete }) => {
  const [[currentIndex, direction], setSlideState] = useState<[number, number]>([0, 1]);
  const prefersReduced = useReducedMotion();

  const totalSlides = ONBOARDING_SLIDES.length;
  const activeSlide = ONBOARDING_SLIDES[currentIndex];
  const isLastSlide = currentIndex === totalSlides - 1;
  const isNativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

  const goToSlide = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= totalSlides || nextIndex === currentIndex) return;
      setSlideState([nextIndex, nextIndex > currentIndex ? 1 : -1]);
    },
    [currentIndex, totalSlides]
  );

  const handleContinue = useCallback(() => {
    if (isLastSlide) {
      onComplete();
      return;
    }
    setSlideState(([idx]) => {
      if (idx >= totalSlides - 1) return [idx, 1];
      return [idx + 1, 1];
    });
  }, [isLastSlide, onComplete, totalSlides]);

  const handleSwipeNext = useCallback(() => {
    setSlideState(([idx]) => {
      if (idx >= totalSlides - 1) return [idx, 1];
      return [idx + 1, 1];
    });
  }, [totalSlides]);

  const handleSwipePrev = useCallback(() => {
    setSlideState(([idx]) => {
      if (idx <= 0) return [idx, -1];
      return [idx - 1, -1];
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        handleSwipeNext();
      } else if (event.key === 'ArrowLeft') {
        handleSwipePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSwipeNext, handleSwipePrev]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="ht-ob-screen"
        data-native-android={isNativeAndroid ? 'true' : 'false'}
        aria-label="HostTech Onboarding"
      >
        <div className="ht-ob-safe-top-cap" aria-hidden="true" />
        <div className="ht-ob-ambient-bg" aria-hidden="true" />

        <div className="ht-ob-shell">
          <header className="ht-ob-topbar">
            <motion.div
              className="ht-ob-brand"
              initial={prefersReduced ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={prefersReduced ? { duration: 0 } : { duration: 0.4 }}
            >
              <span className="ht-ob-brand-mark" aria-hidden="true">
                H
              </span>
              <span className="ht-ob-brand-text">
                Host<span>Tech</span>
              </span>
            </motion.div>

            {!isLastSlide ? (
              <motion.button
                type="button"
                className="ht-ob-skip-btn"
                onClick={onComplete}
                whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                aria-label="Skip onboarding and go to login"
              >
                <span>Skip</span>
                <span aria-hidden="true">→</span>
              </motion.button>
            ) : (
              <span className="ht-ob-skip-placeholder" aria-hidden="true" />
            )}
          </header>

          <main className="ht-ob-stage">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <OnboardingSlide
                key={activeSlide.id}
                slide={activeSlide}
                direction={direction}
                onSwipeNext={handleSwipeNext}
                onSwipePrev={handleSwipePrev}
              />
            </AnimatePresence>
          </main>

          <OnboardingControls
            total={totalSlides}
            currentIndex={currentIndex}
            ctaLabel={activeSlide.ctaLabel}
            isFinal={isLastSlide}
            onSelectSlide={goToSlide}
            onContinue={handleContinue}
          />
        </div>
      </div>
    </MotionConfig>
  );
};
