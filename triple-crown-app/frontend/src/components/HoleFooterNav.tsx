'use client';

import { useEffect, useRef } from 'react';
import { Box, Button } from '@mui/material';

/**
 * Aggregated per-hole indicator state across all players being scored.
 *
 *   empty   – no player has scored the hole yet
 *   partial – at least one but not all players have a score entered
 *   saved   – every player has a saved score for the hole
 *   pending – at least one player has a pending/saving write
 *   error   – at least one player's write has errored
 */
export type HoleIndicator = 'empty' | 'partial' | 'saved' | 'pending' | 'error';

interface HoleFooterNavProps {
  activeTab: number;                    // 0–19
  holeIndicators: HoleIndicator[];      // length-18 array, hole 1 at index 0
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

function tabToHoleIdx(tabIndex: number): number | null {
  if (tabIndex === 9 || tabIndex === 19) return null;
  return tabIndex <= 8 ? tabIndex : tabIndex - 1;
}

function dotColorFor(indicator: HoleIndicator): string | undefined {
  switch (indicator) {
    case 'error':
      return '#f44336';
    case 'pending':
      return '#ff9800';
    case 'saved':
      return '#4caf50';
    case 'partial':
      return '#9e9e9e';
    case 'empty':
    default:
      return undefined;
  }
}

export default function HoleFooterNav({
  activeTab,
  holeIndicators,
  onTabChange,
}: HoleFooterNavProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (activeRef.current && containerRef.current) {
      activeRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeTab]);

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
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' },
      }}
    >
      {Array.from({ length: 20 }, (_, i) => {
        const isActive = i === activeTab;
        const holeIdx = tabToHoleIdx(i);
        const dot =
          holeIdx !== null ? dotColorFor(holeIndicators[holeIdx] ?? 'empty') : undefined;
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
