import { Box, useTheme } from '@mui/material';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { debounce } from '../../utils/animationUtils';

export interface CarouselItem {
  id?: number;
  name: string;
  src: string;
  website?: string;
}

interface BaseCarouselProps {
  items: CarouselItem[];
  speed?: number;
  squareSize?: number;
  padding?: string;
  align?: 'center' | 'start' | 'end' | 'stretch';
}

const BaseCarousel: React.FC<BaseCarouselProps> = ({
  items = [],
  speed = 20,
  squareSize = 140,
  padding = '0 20px',
  align = 'center',
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';

  const containerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  const [totalWidth, setTotalWidth] = useState(0);
  const totalWidthRef = useRef(0);

  const [shouldAnimate, setShouldAnimate] = useState(false);
  const shouldAnimateRef = useRef(false);

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const [animationOffset, setAnimationOffset] = useState(0);
  const animationRef = useRef<number | null>(null);

  const lastTimeRef = useRef<number | null>(null);
  const offsetRef = useRef(0);

  const [, setLoadedImages] = useState(0);
  const isReadyRef = useRef(false);

  const expectedImageCount = useMemo(() => items.length, [items.length]);

  // Drag state
  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartOffsetRef = useRef(0);
  const resumeAnimationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleItemClick = useCallback((website?: string) => {
    if (website) {
      window.open(website, '_blank', 'noopener,noreferrer');
    }
  }, []);

  const displayItems = useMemo(() => {
    if (!items || items.length === 0) return [];
    if (!shouldAnimate) return items;
    return [...items, ...items, ...items];
  }, [items, shouldAnimate]);

  const startRAF = useCallback(() => {
    if (animationRef.current) return;

    const animate = (timestamp: number) => {
      if (!lastTimeRef.current) {
        lastTimeRef.current = timestamp;
        animationRef.current = requestAnimationFrame(animate);
        return;
      }

      const elapsed = timestamp - lastTimeRef.current;
      const pixelsPerMs = totalWidthRef.current / (speed * 1000);

      offsetRef.current =
        (offsetRef.current + elapsed * pixelsPerMs) % totalWidthRef.current;

      setAnimationOffset(offsetRef.current);

      lastTimeRef.current = timestamp;
      animationRef.current = requestAnimationFrame(animate);
    };

    lastTimeRef.current = null;
    animationRef.current = requestAnimationFrame(animate);
  }, [speed]);

  const stopRAF = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    lastTimeRef.current = null;
  }, []);

  const pauseAnimation = useCallback(() => {
    stopRAF();
  }, [stopRAF]);

  const resumeAnimation = useCallback(() => {
    if (resumeAnimationTimeoutRef.current) {
      clearTimeout(resumeAnimationTimeoutRef.current);
    }

    resumeAnimationTimeoutRef.current = setTimeout(() => {
      if (shouldAnimateRef.current && isReadyRef.current) {
        startRAF();
      }
    }, 100);
  }, [startRAF]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!shouldAnimateRef.current) return;
      isDraggingRef.current = true;
      setIsDragging(true);
      dragStartXRef.current = e.clientX;
      dragStartOffsetRef.current = offsetRef.current;
      pauseAnimation();
    },
    [pauseAnimation]
  );

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;

    const deltaX = e.clientX - dragStartXRef.current;
    const newOffset = dragStartOffsetRef.current - deltaX;

    const clampedOffset = Math.max(
      0,
      Math.min(newOffset, totalWidthRef.current)
    );

    offsetRef.current = clampedOffset;
    setAnimationOffset(clampedOffset);
  }, []);

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
    setIsDragging(false);
    resumeAnimation();
  }, [resumeAnimation]);

  const handleMouseLeave = useCallback(() => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      setIsDragging(false);
      resumeAnimation();
    }
  }, [resumeAnimation]);

  const resetAnimation = useCallback(() => {
    offsetRef.current = 0;
    setAnimationOffset(0);
    stopRAF();

    if (
      shouldAnimateRef.current &&
      isReadyRef.current &&
      totalWidthRef.current > 0
    ) {
      startRAF();
    }
  }, [startRAF, stopRAF]);

  const recalculateDimensions = useCallback(() => {
    if (!containerRef.current || !innerRef.current || items.length === 0)
      return;

    const containerWidth = containerRef.current.clientWidth;

    const originalFlexWrap = innerRef.current.style.flexWrap;
    const originalVisibility = innerRef.current.style.visibility;
    const originalPosition = innerRef.current.style.position;

    innerRef.current.style.flexWrap = 'nowrap';
    innerRef.current.style.visibility = 'hidden';
    innerRef.current.style.position = 'absolute';
    innerRef.current.style.width = 'auto';

    const itemsWidth = innerRef.current.scrollWidth;

    innerRef.current.style.flexWrap = originalFlexWrap;
    innerRef.current.style.visibility = originalVisibility;
    innerRef.current.style.position = originalPosition;
    innerRef.current.style.width = '';

    const originalItemsWidth = shouldAnimateRef.current
      ? itemsWidth / 3
      : itemsWidth;

    if (originalItemsWidth !== totalWidthRef.current) {
      totalWidthRef.current = originalItemsWidth;
      setTotalWidth(originalItemsWidth);
    }

    const newShouldAnimate =
      items.length >= 3 || originalItemsWidth > containerWidth;

    if (newShouldAnimate !== shouldAnimateRef.current) {
      shouldAnimateRef.current = newShouldAnimate;
      setShouldAnimate(newShouldAnimate);

      resetAnimation();
    }
  }, [items.length, resetAnimation]);

  const handleImageLoad = useCallback(() => {
    setLoadedImages((prev) => {
      const newCount = prev + 1;
      if (newCount >= expectedImageCount && !isReadyRef.current) {
        isReadyRef.current = true;
        setTimeout(recalculateDimensions, 50);
      }
      return newCount;
    });
  }, [expectedImageCount, recalculateDimensions]);

  const debouncedRecalculate = useMemo(
    () => debounce(recalculateDimensions, 100),
    [recalculateDimensions]
  );

  useEffect(() => {
    if (items.length === 0) return;
    setLoadedImages(0);
    isReadyRef.current = false;
  }, [items]);

  useEffect(() => {
    if (!containerRef.current || items.length === 0) return;

    const resizeObserver = new ResizeObserver(debouncedRecalculate);
    resizeObserver.observe(containerRef.current);

    window.addEventListener('resize', debouncedRecalculate);
    window.addEventListener('orientationchange', debouncedRecalculate);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', debouncedRecalculate);
      window.removeEventListener('orientationchange', debouncedRecalculate);
      stopRAF();
    };
  }, [items.length, debouncedRecalculate, stopRAF]);

  useEffect(() => {
    if (shouldAnimate && isReadyRef.current && totalWidthRef.current > 0) {
      startRAF();
    } else {
      stopRAF();
    }

    return () => {
      stopRAF();
    };
  }, [shouldAnimate, totalWidth, speed, startRAF, stopRAF]);

  useEffect(() => {
    return () => {
      if (resumeAnimationTimeoutRef.current) {
        clearTimeout(resumeAnimationTimeoutRef.current);
      }
    };
  }, []);

  return (
    <Box
      sx={{
        width: '100%',
        overflow: 'hidden',
        position: 'relative',
        backgroundColor: 'transparent',
        py: 1,
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none',
      }}
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
    >
      <Box
        ref={innerRef}
        sx={{
          display: 'flex',
          alignItems: align,
          justifyContent: shouldAnimate ? 'flex-start' : 'center',
          flexWrap: 'nowrap',
          width: shouldAnimate ? 'fit-content' : '100%',
          gap: 3,
          transform: shouldAnimate
            ? `translateX(-${animationOffset}px)`
            : 'none',
          willChange: shouldAnimate ? 'transform' : 'auto',
        }}
      >
        {displayItems.map((item, index) => {
          const cloneGroup = Math.floor(index / items.length);
          const originalIndex = index % items.length;
          const uniqueKey = shouldAnimate
            ? `item-${originalIndex}-clone-${cloneGroup}`
            : `item-${originalIndex}`;

          return (
            <Box
              key={uniqueKey}
              sx={{
                padding: padding,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: squareSize,
                maxWidth: squareSize,
                height: squareSize,
                flexShrink: 0,
              }}
            >
              <Box
                sx={{
                  transition: 'all 0.3s ease',
                  transform:
                    hoveredIndex === index ? 'scale(1.08)' : 'scale(1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: squareSize,
                  height: squareSize,
                  backgroundColor: isDarkMode
                    ? 'rgba(255, 255, 255, 0.05)'
                    : 'rgba(0, 0, 0, 0.02)',
                  borderRadius: 2,
                  cursor: item.website ? 'pointer' : 'default',
                  border: '1px solid',
                  borderColor: isDarkMode
                    ? 'rgba(255, 255, 255, 0.1)'
                    : 'rgba(0, 0, 0, 0.08)',
                  '&:hover': {
                    borderColor: isDarkMode
                      ? 'rgba(255, 255, 255, 0.2)'
                      : 'rgba(0, 0, 0, 0.15)',
                  },
                }}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => handleItemClick(item.website)}
                role={item.website ? 'button' : undefined}
                tabIndex={item.website ? 0 : undefined}
                aria-label={
                  item.website ? `Visit ${item.name} website` : undefined
                }
              >
                <img
                  src={item.src}
                  alt={item.name}
                  onLoad={handleImageLoad}
                  onError={handleImageLoad}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    padding: '12px',
                    opacity: hoveredIndex === index ? 1 : 0.85,
                    transition: 'opacity 0.3s ease',
                  }}
                />
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};

export default BaseCarousel;
