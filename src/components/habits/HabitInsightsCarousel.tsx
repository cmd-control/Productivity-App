import React from 'react';
import { Flame } from 'lucide-react';
import { HabitInsightCard } from '../../types/habits';
import { useSwipeCarousel } from '../common/useSwipeCarousel';
import './HabitInsightsCarousel.css';

interface HabitInsightsCarouselProps {
  cards: HabitInsightCard[];
}

export const HabitInsightsCarousel: React.FC<HabitInsightsCarouselProps> = ({ cards }) => {
  const {
    activeIndex,
    prevIndex,
    nextIndex,
    isDragging,
    goToIndex,
    getTrackStyle,
    gestureProps
  } = useSwipeCarousel({
    totalItems: cards.length,
    swipeThreshold: 45,
    transitionDuration: 260
  });

  if (!cards || cards.length === 0) return null;

  const activeCard = cards[activeIndex] || cards[0];
  const prevCard = cards[prevIndex] || cards[0];
  const nextCard = cards[nextIndex] || cards[0];

  // Render an individual habit insight card inside a slide
  const renderCard = (card: HabitInsightCard, isCurrent: boolean) => (
    <div
      className={`habit-insights-card ${isCurrent ? 'is-active' : ''}`}
      aria-hidden={!isCurrent}
    >
      {/* Top Header: Centered/Left Title */}
      <div className="habit-insights-card-header">
        <h3 className="habit-insights-card-title">{card.title}</h3>
      </div>

      {/* Big numbers */}
      <div className="habit-insights-metric-row">
        <div className="habit-insights-number-group">
          <span className="habit-insights-completed-num">{card.completedCount}</span>
          <span className="habit-insights-total-num"> / {card.totalCount}</span>
        </div>
        <span className="habit-insights-metric-caption">rituals completed today</span>
      </div>

      {/* Progress Bar */}
      <div className="habit-insights-progress-track">
        <div
          className="habit-insights-progress-bar"
          style={{ width: `${Math.min(card.percentageDone, 100)}%` }}
        />
      </div>

      {/* Bottom Footer: Note on Left & % Done Pill on Right */}
      <div className="habit-insights-card-footer">
        <div className="habit-insights-footer-note">
          <Flame size={13} className="habit-flame-icon" />
          <span>{card.statusNote}</span>
        </div>
        <div className="habit-insights-done-pill">
          <span>{card.percentageDone}% Done</span>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="habit-insights-carousel-wrapper"
      role="region"
      aria-roledescription="carousel"
      aria-label="Habits quick insights overview"
    >
      {/* Swipeable Viewport */}
      <div
        className={`habit-insights-carousel-viewport ${isDragging ? 'is-dragging' : ''}`}
        tabIndex={0}
        aria-label="Swipe left or right, or use arrow keys to navigate habit insights"
        {...gestureProps}
      >
        <div className="habit-insights-carousel-track" style={getTrackStyle()}>
          {/* Slot -1: Previous Card */}
          <div
            className="habit-insights-carousel-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${prevIndex + 1} of ${cards.length}: ${prevCard.title}`}
          >
            {renderCard(prevCard, false)}
          </div>

          {/* Slot 0: Current Active Card */}
          <div
            className="habit-insights-carousel-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${activeIndex + 1} of ${cards.length}: ${activeCard.title}`}
          >
            {renderCard(activeCard, true)}
          </div>

          {/* Slot +1: Next Card */}
          <div
            className="habit-insights-carousel-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${nextIndex + 1} of ${cards.length}: ${nextCard.title}`}
          >
            {renderCard(nextCard, false)}
          </div>
        </div>
      </div>

      {/* Pagination Dots */}
      <div className="habit-insights-pagination" role="tablist" aria-label="Habit insight slide dots">
        {cards.map((card, idx) => (
          <button
            key={card.id}
            role="tab"
            aria-selected={idx === activeIndex}
            className={`habit-insights-dot ${idx === activeIndex ? 'active' : ''}`}
            onClick={() => goToIndex(idx)}
            aria-label={`Go to slide ${idx + 1}: ${card.title}`}
          />
        ))}
      </div>
    </div>
  );
};
