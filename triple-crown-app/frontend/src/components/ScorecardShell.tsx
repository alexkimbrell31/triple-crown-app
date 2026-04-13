'use client';

import { useState, useCallback } from 'react';
import { Box } from '@mui/material';
import HoleView from './HoleView';
import HoleFooterNav from './HoleFooterNav';
import FrontNineSummary from './FrontNineSummary';
import FullRoundSummary from './FullRoundSummary';

interface ScorecardShellProps {
  pars: number[]; // 18-element par array
}

// Tab index mapping (20 total):
// 0-8   = Holes 1-9
// 9     = Front-nine summary
// 10-18 = Holes 10-18
// 19    = Full-round summary
function tabToHoleIndex(tab: number): number | null {
  if (tab <= 8) return tab;
  if (tab === 9) return null;
  if (tab <= 18) return tab - 1;
  return null;
}

export default function ScorecardShell({ pars }: ScorecardShellProps) {
  const [scores, setScores] = useState<(number | null)[]>(Array(18).fill(null));
  const [activeTab, setActiveTab] = useState(0);

  const holeIndex = tabToHoleIndex(activeTab);

  const handleIncrement = useCallback(() => {
    if (holeIndex === null) return;
    setScores((prev) => {
      const next = [...prev];
      next[holeIndex] = (next[holeIndex] ?? 0) + 1;
      return next;
    });
  }, [holeIndex]);

  const handleDecrement = useCallback(() => {
    if (holeIndex === null) return;
    setScores((prev) => {
      const next = [...prev];
      const current = next[holeIndex];
      if (current === null) return prev; // still un-entered, do nothing
      if (current <= 1) {
        next[holeIndex] = null; // back to un-entered
      } else {
        next[holeIndex] = current - 1;
      }
      return next;
    });
  }, [holeIndex]);

  const handleTabChange = useCallback((tab: number) => {
    setActiveTab(tab);
  }, []);

  // Determine which view to render
  const renderContent = () => {
    // Front-nine summary
    if (activeTab === 9) {
      return <FrontNineSummary pars={pars} scores={scores} />;
    }

    // Full-round summary
    if (activeTab === 19) {
      return <FullRoundSummary pars={pars} scores={scores} />;
    }

    // Hole view
    if (holeIndex !== null) {
      return (
        <HoleView
          holeNumber={holeIndex + 1}
          par={pars[holeIndex]}
          score={scores[holeIndex]}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
        />
      );
    }

    return null;
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: 'calc(100vh - 64px)', // subtract AppBar height
        pb: '64px', // room for fixed footer nav
      }}
    >
      {/* Main content area */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {renderContent()}
      </Box>

      {/* Footer hole navigation */}
      <HoleFooterNav
        activeTab={activeTab}
        scores={scores}
        onTabChange={handleTabChange}
      />
    </Box>
  );
}
