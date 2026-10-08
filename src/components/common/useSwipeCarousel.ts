import { useState, useRef, useCallback, useEffect } from 'react';

interface UseSwipeCarouselOptions {
  totalItems: number;
  swipeThreshold?: number;
  transitionDuration?: number;
}

export type TransitionDirection = 'none' | 'next' | 'prev' | 'reset';

export function useSwipeCarousel({
  totalItems,
  swipeThreshold = 45,
  transitionDuration = 260
}: UseSwipeCarouselOptions) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionDirection, setTransitionDirection] = useState<TransitionDirection>('none');

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const isDraggingRef = useRef(false);
  const isHorizontalRef = useRef<boolean | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const targetIndexRef = useRef<number | null>(null);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const goToNext = useCallback(() => {
    if (isTransitioning || totalItems <= 1) return;
    setIsTransitioning(true);
    setTransitionDirection('next');

    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }

    transitionTimerRef.current = window.setTimeout(() => {
      setActiveIndex((prev) => {
        const next = targetIndexRef.current !== null 
          ? targetIndexRef.current 
          : (prev + 1) % totalItems;
        targetIndexRef.current = null;
        return next;
      });
      setTransitionDirection('none');
      setDragOffset(0);
      setIsTransitioning(false);
      transitionTimerRef.current = null;
    }, transitionDuration);
  }, [isTransitioning, totalItems, transitionDuration]);

  const goToPrev = useCallback(() => {
    if (isTransitioning || totalItems <= 1) return;
    setIsTransitioning(true);
    setTransitionDirection('prev');

    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }

    transitionTimerRef.current = window.setTimeout(() => {
      setActiveIndex((prev) => {
        const prevIdx = targetIndexRef.current !== null 
          ? targetIndexRef.current 
          : (prev - 1 + totalItems) % totalItems;
        targetIndexRef.current = null;
        return prevIdx;
      });
      setTransitionDirection('none');
      setDragOffset(0);
      setIsTransitioning(false);
      transitionTimerRef.current = null;
    }, transitionDuration);
  }, [isTransitioning, totalItems, transitionDuration]);

  const goToIndex = useCallback(
    (index: number) => {
      if (index === activeIndex || isTransitioning || totalItems <= 1) return;
      targetIndexRef.current = index;
      if (index > activeIndex) {
        goToNext();
      } else {
        goToPrev();
      }
    },
    [activeIndex, isTransitioning, totalItems, goToNext, goToPrev]
  );

  // Touch handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    if (isTransitioning || totalItems <= 1) return;
    const touch = e.touches[0];
    startXRef.current = touch.clientX;
    startYRef.current = touch.clientY;
    isDraggingRef.current = true;
    isHorizontalRef.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingRef.current || isTransitioning || totalItems <= 1) return;
    const touch = e.touches[0];
    const diffX = touch.clientX - startXRef.current;
    const diffY = touch.clientY - startYRef.current;

    // Detect gesture direction on first significant movement
    if (isHorizontalRef.current === null) {
      if (Math.abs(diffX) > 6 || Math.abs(diffY) > 6) {
        if (Math.abs(diffX) >= Math.abs(diffY)) {
          isHorizontalRef.current = true;
        } else {
          isHorizontalRef.current = false;
          isDraggingRef.current = false;
          return;
        }
      }
    }

    if (isHorizontalRef.current === true) {
      setIsDragging(true);
      setDragOffset(diffX);
    }
  };

  const handleTouchEnd = () => {
    if (!isDraggingRef.current && !isDragging) return;
    isDraggingRef.current = false;
    setIsDragging(false);

    if (isHorizontalRef.current === true) {
      if (dragOffset < -swipeThreshold) {
        goToNext();
      } else if (dragOffset > swipeThreshold) {
        goToPrev();
      } else {
        // Snap back
        setTransitionDirection('reset');
        setDragOffset(0);
        if (transitionTimerRef.current !== null) {
          window.clearTimeout(transitionTimerRef.current);
        }
        transitionTimerRef.current = window.setTimeout(() => {
          setTransitionDirection('none');
          transitionTimerRef.current = null;
        }, 180);
      }
    }
    isHorizontalRef.current = null;
  };

  // Pointer / Mouse drag handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || isTransitioning || totalItems <= 1) return;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    isDraggingRef.current = true;
    isHorizontalRef.current = null;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || isTransitioning || totalItems <= 1) return;
    const diffX = e.clientX - startXRef.current;
    const diffY = e.clientY - startYRef.current;

    if (isHorizontalRef.current === null) {
      if (Math.abs(diffX) > 6 || Math.abs(diffY) > 6) {
        if (Math.abs(diffX) >= Math.abs(diffY)) {
          isHorizontalRef.current = true;
        } else {
          isHorizontalRef.current = false;
          isDraggingRef.current = false;
          return;
        }
      }
    }

    if (isHorizontalRef.current === true) {
      setIsDragging(true);
      setDragOffset(diffX);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDraggingRef.current && !isDragging) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (isHorizontalRef.current === true) {
      if (dragOffset < -swipeThreshold) {
        goToNext();
      } else if (dragOffset > swipeThreshold) {
        goToPrev();
      } else {
        setTransitionDirection('reset');
        setDragOffset(0);
        if (transitionTimerRef.current !== null) {
          window.clearTimeout(transitionTimerRef.current);
        }
        transitionTimerRef.current = window.setTimeout(() => {
          setTransitionDirection('none');
          transitionTimerRef.current = null;
        }, 180);
      }
    }
    isHorizontalRef.current = null;
  };

  const handlePointerCancel = (e: React.PointerEvent) => {
    handlePointerUp(e);
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToPrev();
    } else if (e.key === 'Home') {
      e.preventDefault();
      goToIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goToIndex(totalItems - 1);
    }
  };

  // Calculate track style based on current state
  const getTrackStyle = (): React.CSSProperties => {
    if (totalItems <= 1) {
      return {
        transform: 'translateX(0%)',
        transition: 'none'
      };
    }

    if (isDragging) {
      return {
        transform: `translateX(calc(-33.333333% + ${dragOffset}px))`,
        transition: 'none',
        cursor: 'grabbing'
      };
    }

    if (transitionDirection === 'next') {
      return {
        transform: 'translateX(-66.666667%)',
        transition: `transform ${transitionDuration}ms cubic-bezier(0.22, 1, 0.36, 1)`
      };
    }

    if (transitionDirection === 'prev') {
      return {
        transform: 'translateX(0%)',
        transition: `transform ${transitionDuration}ms cubic-bezier(0.22, 1, 0.36, 1)`
      };
    }

    if (transitionDirection === 'reset') {
      return {
        transform: 'translateX(-33.333333%)',
        transition: 'transform 180ms ease-out'
      };
    }

    return {
      transform: 'translateX(-33.333333%)',
      transition: 'none'
    };
  };

  // 3-slot buffer indices
  const prevIndex = totalItems > 0 ? (activeIndex - 1 + totalItems) % totalItems : 0;
  const nextIndex = totalItems > 0 ? (activeIndex + 1) % totalItems : 0;

  return {
    activeIndex,
    prevIndex,
    nextIndex,
    isDragging,
    isTransitioning,
    goToNext,
    goToPrev,
    goToIndex,
    getTrackStyle,
    gestureProps: {
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
      onTouchCancel: handleTouchEnd,
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
      onKeyDown: handleKeyDown
    }
  };
}
