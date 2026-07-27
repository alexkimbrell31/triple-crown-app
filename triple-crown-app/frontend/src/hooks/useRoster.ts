import { useContext } from 'react';
import { RosterContext } from '@/contexts/RosterContext';

export function useRoster() {
  const context = useContext(RosterContext);
  if (!context) {
    throw new Error('useRoster must be used within RosterProvider');
  }
  return context;
}
