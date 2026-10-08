import React from 'react';
import { Clock } from 'lucide-react';
import { InsightCardData } from '../../types/tasks';
import { useSwipeCarousel } from '../common/useSwipeCarousel';
import './QuickInsightsCarousel.css';

interface QuickInsightsCarouselProps {
  cards: InsightCardData[];
}

export const QuickInsightsCarousel: React.FC<QuickInsightsCarouselProps> = ({ cards }) => {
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

  // Render an individual card inside a slide
  const renderCard = (card: InsightCardData, isCurrent: boolean) => (
    <div
      className={`insights-card ${isCurrent ? 'is-active' : ''}`}
      aria-hidden={!isCurrent}
    >
      {/* Top Header: Centered Title */}
      <div className="insights-card-header">
        <h3 className="insights-card-title">{card.title}</h3>
      </div>

      {/* Big numbers */}
      <div className="insights-metric-row">
        <div className="insights-number-group">
          <span className="insights-completed-num">{card.completedCount}</span>
          <span className="insights-total-num"> / {card.totalCount}</span>
        </div>
        <span className="insights-metric-caption">tasks completed</span>
      </div>

      {/* Progress Bar */}
      <div className="insights-progress-track">
        <div
          className="insights-progress-bar"
          style={{ width: `${Math.min(card.percentageDone, 100)}%` }}
        />
      </div>

      {/* Bottom Footer: Note on Left & % Done Pill on Right */}
      <div className="insights-card-footer">
        <div className="insights-footer-note">
          <Clock size={13} className="insights-clock-icon" />
          <span>{card.statusNote}</span>
        </div>
        <div className="insights-done-pill">
          <span>{card.percentageDone}% Done</span>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="insights-carousel-wrapper"
      role="region"
      aria-roledescription="carousel"
      aria-label="Tasks quick insights overview"
    >
      {/* Swipeable Viewport */}
      <div
        className={`insights-carousel-viewport ${isDragging ? 'is-dragging' : ''}`}
        tabIndex={0}
        aria-label="Swipe left or right, or use arrow keys to navigate insight cards"
        {...gestureProps}
      >
        <div className="insights-carousel-track" style={getTrackStyle()}>
          {/* Slot -1: Previous Card */}
          <div
            className="insights-carousel-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${prevIndex + 1} of ${cards.length}: ${prevCard.title}`}
          >
            {renderCard(prevCard, false)}
          </div>

          {/* Slot 0: Current Active Card */}
          <div
            className="insights-carousel-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${activeIndex + 1} of ${cards.length}: ${activeCard.title}`}
          >
            {renderCard(activeCard, true)}
          </div>

          {/* Slot +1: Next Card */}
          <div
            className="insights-carousel-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${nextIndex + 1} of ${cards.length}: ${nextCard.title}`}
          >
            {renderCard(nextCard, false)}
          </div>
        </div>
      </div>

      {/* Pagination Dots */}
      <div className="insights-pagination" role="tablist" aria-label="Insight slide dots">
        {cards.map((card, idx) => (
          <button
            key={card.id}
            role="tab"
            aria-selected={idx === activeIndex}
            className={`insights-dot ${idx === activeIndex ? 'active' : ''}`}
            onClick={() => goToIndex(idx)}
            aria-label={`Go to slide ${idx + 1}: ${card.title}`}
          />
        ))}
      </div>
    </div>
  );
};
