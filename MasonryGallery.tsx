'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';

interface ImageItem {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  colspan?: number; // Number of columns to span
}

interface MasonryGalleryProps {
  images: ImageItem[];
  columns?: number;
  gap?: number;
  className?: string;
}

const MasonryGallery: React.FC<MasonryGalleryProps> = ({
  images,
  columns = 3,
  gap = 16,
  className = '',
}) => {
  const [columnHeights, setColumnHeights] = useState<number[]>([]);
  const [imagePositions, setImagePositions] = useState<
    Array<{ x: number; y: number; width: number; height: number }>
  >([]);
  const [containerWidth, setContainerWidth] = useState(0);
  const [containerRef, setContainerRef] = useState<HTMLDivElement | null>(null);

  // Calculate responsive columns based on screen size
  const getResponsiveColumns = useCallback((width: number): number => {
    if (width < 640) return 1; // mobile
    if (width < 768) return 2; // tablet
    if (width < 1024) return Math.min(columns, 3); // small desktop
    return columns; // large desktop
  }, [columns]);

  // Calculate layout
  const calculateLayout = useCallback(() => {
    if (!containerRef || images.length === 0) return;

    const containerWidth = containerRef.offsetWidth;
    const responsiveColumns = getResponsiveColumns(containerWidth);
    const columnWidth = (containerWidth - gap * (responsiveColumns - 1)) / responsiveColumns;

    // Initialize column heights
    const heights = new Array(responsiveColumns).fill(0);
    const positions: Array<{ x: number; y: number; width: number; height: number }> = [];

    images.forEach((image) => {
      // Get colspan, ensuring it doesn't exceed available columns
      const colspan = Math.min(image.colspan || 1, responsiveColumns);
      
      // Find the best starting column for this colspan
      let bestStartColumn = 0;
      let minHeight = Infinity;
      
      // Check each possible starting position for the colspan
      for (let startCol = 0; startCol <= responsiveColumns - colspan; startCol++) {
        // Find the maximum height among the columns this image would span
        let maxHeightInSpan = 0;
        for (let col = startCol; col < startCol + colspan; col++) {
          maxHeightInSpan = Math.max(maxHeightInSpan, heights[col]);
        }
        
        // Use this position if it results in a lower maximum height
        if (maxHeightInSpan < minHeight) {
          minHeight = maxHeightInSpan;
          bestStartColumn = startCol;
        }
      }
      
      // Calculate dimensions
      const imageWidth = columnWidth * colspan + gap * (colspan - 1);
      const aspectRatio = image.height / image.width;
      const imageHeight = imageWidth * aspectRatio;
      
      // Calculate position
      const x = bestStartColumn * (columnWidth + gap);
      const y = minHeight;

      positions.push({
        x,
        y,
        width: imageWidth,
        height: imageHeight,
      });

      // Update heights for all spanned columns
      for (let col = bestStartColumn; col < bestStartColumn + colspan; col++) {
        heights[col] = y + imageHeight + gap;
      }
    });

    setColumnHeights(heights);
    setImagePositions(positions);
    setContainerWidth(containerWidth);
  }, [images, gap, getResponsiveColumns, containerRef]);

  // Handle resize
  useEffect(() => {
    if (!containerRef) return;

    const resizeObserver = new ResizeObserver(() => {
      calculateLayout();
    });

    resizeObserver.observe(containerRef);
    calculateLayout();

    return () => {
      resizeObserver.disconnect();
    };
  }, [calculateLayout, containerRef]);

  // Get container height
  const containerHeight = Math.max(...columnHeights) - gap;

  return (
    <div
      ref={setContainerRef}
      className={`relative w-full ${className}`}
      style={{ height: containerHeight > 0 ? `${containerHeight}px` : 'auto' }}
    >
      {images.map((image, index) => {
        const position = imagePositions[index];
        if (!position) return null;

        return (
          <div
            key={image.id}
            className="absolute transition-all duration-300 ease-in-out overflow-hidden rounded-lg shadow-md hover:shadow-xl hover:scale-[1.02] cursor-pointer"
            style={{
              left: `${position.x}px`,
              top: `${position.y}px`,
              width: `${position.width}px`,
              height: `${position.height}px`,
            }}
          >
            <Image
              src={image.src}
              alt={image.alt}
              fill
              className="object-cover"
              sizes={`(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, ${100 / columns}vw`}
              loading="lazy"
            />
          </div>
        );
      })}
    </div>
  );
};

export default MasonryGallery;
