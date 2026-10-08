import React from 'react';
import { Clock } from 'lucide-react';
import { NoteInsightCard } from '../../types/notes';
import { useSwipeCarousel } from '../common/useSwipeCarousel';
import './NotesInsightsCarousel.css';

interface NotesInsightsCarouselProps {
  cards: NoteInsightCard[];
}

export const NotesInsightsCarousel: React.FC<NotesInsightsCarouselProps> = ({ cards }) => {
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

  const renderCard = (card: NoteInsightCard, isCurrent: boolean) => (
    <div
      className={`notes-insights-card ${isCurrent ? 'is-active' : ''}`}
      aria-hidden={!isCurrent}
    >
      {/* Top Header: Title */}
      <div className="notes-insights-card-header">
        <h3 className="notes-insights-card-title">{card.title}</h3>
      </div>

      {/* Big numbers */}
      <div className="notes-insights-metric-row">
        <div className="insights-number-group">
          <span className="notes-insights-completed-num">{card.completedCount}</span>
          <span className="notes-insights-total-num"> / {card.totalCount}</span>
        </div>
        <span className="notes-insights-metric-caption">saved & organized</span>
      </div>

      {/* Progress Bar */}
      <div className="notes-insights-progress-track">
        <div
          className="notes-insights-progress-bar"
          style={{ width: `${Math.min(card.percentageDone, 100)}%` }}
        />
      </div>

      {/* Bottom Footer: Note on Left & % Done Pill on Right */}
      <div className="notes-insights-card-footer">
        <div className="notes-insights-footer-note">
          <Clock size={13} className="notes-insights-clock-icon" />
          <span>{card.statusNote}</span>
        </div>
        <div className="notes-insights-done-pill">
          <span>{card.percentageDone}% Focused</span>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="notes-insights-carousel-wrapper"
      role="region"
      aria-roledescription="carousel"
      aria-label="Notes quick insights overview"
    >
      {/* Swipeable Viewport */}
      <div
        className={`notes-insights-carousel-viewport ${isDragging ? 'is-dragging' : ''}`}
        tabIndex={0}
        aria-label="Swipe left or right, or use arrow keys to navigate insight cards"
        {...gestureProps}
      >
        <div className="notes-insights-carousel-track" style={getTrackStyle()}>
          {/* Slot -1: Previous Card */}
          <div
            className="notes-insights-carousel-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${prevIndex + 1} of ${cards.length}: ${prevCard.title}`}
          >
            {renderCard(prevCard, false)}
          </div>

          {/* Slot 0: Current Active Card */}
          <div
            className="notes-insights-carousel-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${activeIndex + 1} of ${cards.length}: ${activeCard.title}`}
          >
            {renderCard(activeCard, true)}
          </div>

          {/* Slot +1: Next Card */}
          <div
            className="notes-insights-carousel-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${nextIndex + 1} of ${cards.length}: ${nextCard.title}`}
          >
            {renderCard(nextCard, false)}
          </div>
        </div>
      </div>

      {/* Pagination Dots */}
      <div className="notes-insights-pagination" role="tablist" aria-label="Insight slide dots">
        {cards.map((card, idx) => (
          <button
            key={card.id}
            role="tab"
            aria-selected={idx === activeIndex}
            className={`notes-insights-dot ${idx === activeIndex ? 'active' : ''}`}
            onClick={() => goToIndex(idx)}
            aria-label={`Go to slide ${idx + 1}: ${card.title}`}
          />
        ))}
      </div>
    </div>
  );
};
