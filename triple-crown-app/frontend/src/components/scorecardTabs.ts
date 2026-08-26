/**
 * Shared tab-layout descriptors for the scorecard shell + footer nav.
 *
 * Layout rules:
 * - `front9` summary tab shown when numHoles > 9 (skipped for tiny rounds where
 *   it'd duplicate the Full summary).
 * - `back9` summary tab shown when numHoles > 18 (skipped for 18-hole rounds
 *   where it'd duplicate the back half of Full).
 *
 * Concrete examples:
 *   18 holes → [1..9][F9][10..18][Full]                (20 tabs, unchanged)
 *   21 holes → [1..9][F9][10..18][B9][19..21][Full]    (24 tabs)
 *   15 holes → [1..9][F9][10..15][Full]                (17 tabs)
 *   9 holes  → [1..9][Full]                            (10 tabs)
 */

export type TabDescriptor =
  | { kind: 'hole'; holeNumber: number }
  | { kind: 'front9' }
  | { kind: 'back9' }
  | { kind: 'full' };

export function buildTabs(numHoles: number): TabDescriptor[] {
  const tabs: TabDescriptor[] = [];
  const showFront9 = numHoles > 9;
  const showBack9 = numHoles > 18;

  for (let hole = 1; hole <= numHoles; hole++) {
    tabs.push({ kind: 'hole', holeNumber: hole });
    if (hole === 9 && showFront9) tabs.push({ kind: 'front9' });
    if (hole === 18 && showBack9) tabs.push({ kind: 'back9' });
  }
  tabs.push({ kind: 'full' });
  return tabs;
}

export function tabLabel(tab: TabDescriptor): string {
  switch (tab.kind) {
    case 'hole':
      return String(tab.holeNumber);
    case 'front9':
      return 'F9';
    case 'back9':
      return 'B9';
    case 'full':
      return 'Full';
  }
}
