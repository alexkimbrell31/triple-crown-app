'use client';

import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

interface HoleRangeSummaryProps {
  /** Section title (e.g. "Front Nine Summary", "Back Nine Summary"). */
  title: string;
  /** Already-sliced par array covering just the holes in this range. */
  pars: number[];
  /** 1-based hole number of the first hole in the range (used to slice player scores). */
  startHole: number;
  players: { id: string; name: string }[];
  scoresByPlayer: Record<string, (number | null)[]>;
}

const CELL_SIZE = 24;
const NAME_COL_WIDTH = 84;

function underParColor(diff: number): string {
  if (diff >= 3) return '#81c784';
  if (diff === 2) return '#a5d6a7';
  return '#c8e6c9';
}

function overParColor(diff: number): string {
  if (diff >= 3) return '#ef9a9a';
  if (diff === 2) return '#f5b7b7';
  return '#ffcdd2';
}

function scoreCellSx(score: number | null, par: number) {
  const base = {
    width: CELL_SIZE,
    height: CELL_SIZE,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    mx: 'auto',
  };
  if (score === null) return base;
  const diff = Math.abs(score - par);
  if (score < par) {
    return { ...base, bgcolor: underParColor(diff), borderRadius: '50%' };
  }
  if (score > par) {
    return { ...base, bgcolor: overParColor(diff), borderRadius: 0 };
  }
  return base;
}

export default function HoleRangeSummary({
  title,
  pars,
  startHole,
  players,
  scoresByPlayer,
}: HoleRangeSummaryProps) {
  const totalPar = pars.reduce((a, b) => a + b, 0);
  const sliceStart = startHole - 1;
  const sliceEnd = sliceStart + pars.length;

  return (
    <Box sx={{ px: 1, py: 3 }}>
      <Typography variant="h5" fontWeight="bold" textAlign="center" gutterBottom>
        {title}
      </Typography>

      <TableContainer component={Paper} elevation={2} sx={{ mt: 2, overflowX: 'hidden' }}>
        <Table size="small" sx={{ tableLayout: 'fixed' }}>
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.100' }}>
              <TableCell sx={{ fontWeight: 700, fontSize: 11, px: 0.5, width: NAME_COL_WIDTH }}>
                Player
              </TableCell>
              {pars.map((_, i) => (
                <TableCell key={i} align="center" sx={{ fontWeight: 700, fontSize: 11, px: 0 }}>
                  {startHole + i}
                </TableCell>
              ))}
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: 11, px: 0.5, width: 32 }}>
                Tot
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {/* Par row */}
            <TableRow>
              <TableCell sx={{ fontWeight: 600, fontSize: 11, color: 'text.secondary', px: 0.5 }}>
                Par
              </TableCell>
              {pars.map((p, i) => (
                <TableCell key={i} align="center" sx={{ fontSize: 11, px: 0 }}>
                  {p}
                </TableCell>
              ))}
              <TableCell align="center" sx={{ fontWeight: 600, fontSize: 11, px: 0.5 }}>
                {totalPar}
              </TableCell>
            </TableRow>

            {/* One row per player */}
            {players.map(p => {
              const pScores = scoresByPlayer[p.id] ?? [];
              const rangeScores = pScores.slice(sliceStart, sliceEnd);
              const totalScore = rangeScores.reduce((sum: number, s) => sum + (s ?? 0), 0);
              const allEntered =
                rangeScores.length === pars.length && rangeScores.every(s => s !== null);

              return (
                <TableRow key={p.id}>
                  <TableCell
                    sx={{
                      fontWeight: 600,
                      fontSize: 11,
                      px: 0.5,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: NAME_COL_WIDTH,
                    }}
                    title={p.name}
                  >
                    {p.name}
                  </TableCell>
                  {pars.map((par, i) => {
                    const s = rangeScores[i] ?? null;
                    return (
                      <TableCell key={i} align="center" sx={{ px: 0 }}>
                        <Box sx={scoreCellSx(s, par)}>
                          <Typography
                            variant="body2"
                            fontWeight={600}
                            sx={{ color: 'black', fontSize: 11, lineHeight: 1 }}
                          >
                            {s !== null ? s : '-'}
                          </Typography>
                        </Box>
                      </TableCell>
                    );
                  })}
                  <TableCell align="center" sx={{ fontWeight: 700, fontSize: 11, px: 0.5 }}>
                    {allEntered ? totalScore : '-'}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
