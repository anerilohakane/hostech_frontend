import React from 'react';
import { IonIcon } from '@ionic/react';
import {
  bedOutline,
  cardOutline,
  constructOutline,
  flashOutline,
  peopleOutline,
  receiptOutline,
  shieldCheckmarkOutline,
  star,
  trendingUpOutline,
} from 'ionicons/icons';
import { motion, useReducedMotion } from 'framer-motion';
import { OnboardingMiniHighlight, OnboardingSlideData } from '../../data/onboardingData';
import { OnboardingIllustration } from './OnboardingIllustration';

interface OnboardingSlideProps {
  slide: OnboardingSlideData;
  onViewDetails?: () => void;
}

const HIGHLIGHT_ICONS: Record<OnboardingMiniHighlight['icon'], string> = {
  shield: shieldCheckmarkOutline,
  flash: flashOutline,
  trending: trendingUpOutline,
  bed: bedOutline,
  people: peopleOutline,
  card: cardOutline,
  receipt: receiptOutline,
  construct: constructOutline,
};

export const OnboardingSlide: React.FC<OnboardingSlideProps> = ({ slide, onViewDetails }) => {
  const prefersReduced = useReducedMotion();

  return (
    <>
      <OnboardingIllustration kind={slide.id} onViewDetails={onViewDetails} />

      <div className="ht-ob-content">
        <motion.span
          className="ht-ob-eyebrow"
          initial={prefersReduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.34, delay: 0.04 }}
        >
          <IonIcon icon={star} aria-hidden="true" />
          <span>{slide.eyebrow}</span>
        </motion.span>

        <motion.h1
          className="ht-ob-title"
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.4, delay: 0.09 }}
        >
          {slide.titlePrefix}
          <span className="ht-ob-title-accent">{slide.titleAccent}</span>
        </motion.h1>

        <motion.p
          className="ht-ob-desc"
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.4, delay: 0.14 }}
        >
          {slide.subtitle}
        </motion.p>

        <motion.div
          className="ht-ob-highlights-row"
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.4, delay: 0.18 }}
        >
          {slide.highlights.map((item, idx) => (
            <React.Fragment key={item.line1 + item.line2}>
              {idx > 0 && <span className="ht-ob-highlight-divider" aria-hidden="true" />}
              <div className="ht-ob-highlight-item">
                <span className="ht-ob-highlight-icon" aria-hidden="true">
                  <IonIcon icon={HIGHLIGHT_ICONS[item.icon]} />
                </span>
                <div className="ht-ob-highlight-text">
                  <div>{item.line1}</div>
                  <div>{item.line2}</div>
                </div>
              </div>
            </React.Fragment>
          ))}
        </motion.div>
      </div>
    </>
  );
};
