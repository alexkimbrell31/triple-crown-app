'use client';

import { useRef, useEffect } from 'react';
import { Box, Button } from '@mui/material';

interface HoleFooterNavProps {
  activeTab: number;              // 0–19
  scores: (number | null)[];      // length-18 score array
  onTabChange: (tab: number) => void;
}

/**
 * 20 tabs mapped as:
 *   Index  0-8   = Holes 1-9
 *   Index  9     = Front-Nine Summary ("F9")
 *   Index 10-18  = Holes 10-18
 *   Index 19     = Full-Round Summary ("Full")
 */
function tabLabel(index: number): string {
  if (index <= 8) return String(index + 1);
  if (index === 9) return 'F9';
  if (index <= 18) return String(index);
  return 'Full';
}

export default function HoleFooterNav({
  activeTab,
  scores,
  onTabChange,
}: HoleFooterNavProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  // Auto-scroll the active tab into view when it changes
  useEffect(() => {
    if (activeRef.current && containerRef.current) {
      activeRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeTab]);

  /** Return a small dot colour to indicate whether a hole has a score entered */
  function dotColor(index: number): string | undefined {
    // Summary tabs don't get a dot
    if (index === 9 || index === 19) return undefined;
    const holeIdx = index <= 8 ? index : index - 1; // map tab index → scores[] index
    return scores[holeIdx] !== null ? '#4caf50' : undefined;
  }

  return (
    <Box
      ref={containerRef}
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        bgcolor: 'white',
        borderTop: '1px solid',
        borderColor: 'grey.300',
        display: 'flex',
        overflowX: 'auto',
        px: 1,
        py: 1,
        gap: 0.5,
        zIndex: 1100,
        // Hide scrollbar but keep scrolling
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' },
      }}
    >
      {Array.from({ length: 20 }, (_, i) => {
        const isActive = i === activeTab;
        const dot = dotColor(i);
        const isSummary = i === 9 || i === 19;

        return (
          <Button
            key={i}
            ref={isActive ? activeRef : undefined}
            onClick={() => onTabChange(i)}
            variant={isActive ? 'contained' : 'text'}
            size="small"
            sx={{
              minWidth: isSummary ? 52 : 40,
              height: 40,
              px: isSummary ? 1.5 : 1,
              flexShrink: 0,
              fontWeight: isActive ? 700 : 500,
              fontSize: isSummary ? 12 : 14,
              borderRadius: 2,
              position: 'relative',
              bgcolor: isActive ? 'primary.main' : 'transparent',
              color: isActive ? 'white' : 'text.primary',
              '&:hover': {
                bgcolor: isActive ? 'primary.dark' : 'grey.100',
              },
            }}
          >
            {tabLabel(i)}
            {/* Small dot indicator for scored holes */}
            {dot && !isActive && (
              <Box
                sx={{
                  position: 'absolute',
                  bottom: 2,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  bgcolor: dot,
                }}
              />
            )}
          </Button>
        );
      })}
    </Box>
  );
}
