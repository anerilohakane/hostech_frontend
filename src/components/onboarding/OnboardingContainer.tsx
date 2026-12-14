import React, { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { IonIcon } from '@ionic/react';
import { checkmarkCircle, closeOutline, personOutline, star } from 'ionicons/icons';
import { AnimatePresence, MotionConfig, PanInfo, motion, useReducedMotion } from 'framer-motion';
import { ONBOARDING_SLIDES, OnboardingSlideData } from '../../data/onboardingData';
import { OnboardingSlide } from './OnboardingSlide';
import { OnboardingControls } from './OnboardingControls';
import '../../styles/onboarding.css';

interface OnboardingContainerProps {
  onComplete: () => void;
}

const SLIDE_TRANSITION = {
  duration: 0.48,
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

export const OnboardingContainer: React.FC<OnboardingContainerProps> = ({ onComplete }) => {
  const [[currentIndex, direction], setSlideState] = useState<[number, number]>([0, 1]);
  const [detailSlide, setDetailSlide] = useState<OnboardingSlideData | null>(null);
  const prefersReduced = useReducedMotion();

  const totalSlides = ONBOARDING_SLIDES.length;
  const activeSlide = ONBOARDING_SLIDES[currentIndex];
  const isLastSlide = currentIndex === totalSlides - 1;
  const isNativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

  const handleOpenDetails = useCallback(() => {
    if (isLastSlide) {
      onComplete();
      return;
    }
    setDetailSlide(activeSlide);
  }, [activeSlide, isLastSlide, onComplete]);

  const handleCloseDetails = useCallback(() => {
    setDetailSlide(null);
  }, []);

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

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (info.offset.x < -SWIPE_OFFSET_THRESHOLD || info.velocity.x < -SWIPE_VELOCITY_THRESHOLD) {
        handleSwipeNext();
      } else if (info.offset.x > SWIPE_OFFSET_THRESHOLD || info.velocity.x > SWIPE_VELOCITY_THRESHOLD) {
        handleSwipePrev();
      }
    },
    [handleSwipeNext, handleSwipePrev]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && detailSlide) {
        setDetailSlide(null);
        return;
      }
      if (detailSlide) return;
      if (event.key === 'ArrowRight') {
        handleSwipeNext();
      } else if (event.key === 'ArrowLeft') {
        handleSwipePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailSlide, handleSwipeNext, handleSwipePrev]);

  useEffect(() => {
    const handleHardwareBack = (event: Event) => {
      if (detailSlide) {
        event.preventDefault();
        setDetailSlide(null);
        return;
      }
      if (currentIndex > 0) {
        event.preventDefault();
        handleSwipePrev();
      }
    };
    window.addEventListener('hosttech:hardware-back', handleHardwareBack);
    return () => window.removeEventListener('hosttech:hardware-back', handleHardwareBack);
  }, [currentIndex, detailSlide, handleSwipePrev]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="ht-ob-screen"
        data-native-android={isNativeAndroid ? 'true' : 'false'}
        aria-label="HostTech Onboarding"
      >
        <div className="ht-ob-safe-top-cap" aria-hidden="true" />
        <div className="ht-ob-ambient-bg" aria-hidden="true">
          <div className="ht-ob-wave-tr" />
          <div className="ht-ob-wave-bl" />
        </div>

        <div className="ht-ob-shell">
          <header className="ht-ob-topbar">
            <motion.div
              className="ht-ob-brand"
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={prefersReduced ? { duration: 0 } : { duration: 0.4 }}
            >
              <span className="ht-ob-brand-mark" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M12 3L3.5 10H6.5V20H9.8V14.2H14.2V20H17.5V10H20.5L12 3Z" fill="#FFFFFF" />
                  <path d="M9.6 10.6H11.5V19H9.6V10.6Z" fill="#F2C982" />
                  <path d="M12.5 10.6H14.4V19H12.5V10.6Z" fill="#F2C982" />
                  <path d="M9.6 13.5H14.4V15.3H9.6V13.5Z" fill="#F2C982" />
                </svg>
              </span>
              <div className="ht-ob-brand-stack">
                <span className="ht-ob-brand-text">
                  Host<span>Tech</span>
                </span>
                <span className="ht-ob-brand-tagline">Manage • Stay • Grow</span>
              </div>
            </motion.div>

            {!isLastSlide ? (
              <motion.button
                type="button"
                className="ht-ob-skip-btn"
                onClick={onComplete}
                whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                aria-label="Skip onboarding and sign in"
              >
                <IonIcon icon={personOutline} aria-hidden="true" />
                <span>Sign In</span>
                <span aria-hidden="true">→</span>
              </motion.button>
            ) : (
              <span className="ht-ob-skip-placeholder" aria-hidden="true" />
            )}
          </header>

          <main className="ht-ob-stage">
            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
              <motion.div
                key={activeSlide.id}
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
                <OnboardingSlide slide={activeSlide} onViewDetails={handleOpenDetails} />
              </motion.div>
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

        <AnimatePresence>
          {detailSlide && (
            <motion.div
              className="ht-ob-detail-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ht-ob-detail-title"
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={handleCloseDetails}
            >
              <motion.div
                className="ht-ob-detail-sheet"
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="ht-ob-detail-head">
                  <div>
                    <span className="ht-ob-detail-badge">
                      <IonIcon icon={star} aria-hidden="true" />
                      <span>{detailSlide.details.badge}</span>
                    </span>
                    <h2 id="ht-ob-detail-title">{detailSlide.details.heading}</h2>
                  </div>
                  <button
                    type="button"
                    className="ht-ob-detail-close"
                    onClick={handleCloseDetails}
                    aria-label="Close details"
                  >
                    <IonIcon icon={closeOutline} aria-hidden="true" />
                  </button>
                </div>

                <p className="ht-ob-detail-summary">{detailSlide.details.summary}</p>

                <div className="ht-ob-detail-grid">
                  {detailSlide.details.features.map((f) => (
                    <div key={f.label} className="ht-ob-detail-stat">
                      <span>{f.label}</span>
                      <strong>{f.value}</strong>
                    </div>
                  ))}
                </div>

                <ul className="ht-ob-detail-list">
                  {detailSlide.details.points.map((pt) => (
                    <li key={pt}>
                      <IonIcon icon={checkmarkCircle} aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>

                <div className="ht-ob-detail-actions">
                  <button
                    type="button"
                    className="ht-ob-detail-secondary"
                    onClick={() => {
                      handleCloseDetails();
                      handleContinue();
                    }}
                  >
                    {isLastSlide ? 'Get Started →' : 'Next Slide →'}
                  </button>
                  <button
                    type="button"
                    className="ht-ob-detail-primary"
                    onClick={() => {
                      handleCloseDetails();
                      onComplete();
                    }}
                  >
                    Sign In →
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};
