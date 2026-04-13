'use client';

import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from '@mui/material';

interface FrontNineSummaryProps {
  pars: number[];                 // full 18-hole par array
  scores: (number | null)[];      // full 18-hole score array
}

const CELL_SIZE = 24;

function underParColor(diff: number): string {
  if (diff >= 3) return '#81c784'; // 3+ under (e.g. double eagle)
  if (diff === 2) return '#a5d6a7'; // 2 under (eagle)
  return '#c8e6c9';                // 1 under (birdie)
}

function overParColor(diff: number): string {
  if (diff >= 3) return '#ef9a9a'; // 3+ over (triple bogey+)
  if (diff === 2) return '#f5b7b7'; // 2 over (double bogey)
  return '#ffcdd2';                // 1 over (bogey)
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

export default function FrontNineSummary({ pars, scores }: FrontNineSummaryProps) {
  const frontPars = pars.slice(0, 9);
  const frontScores = scores.slice(0, 9);
  const totalPar = frontPars.reduce((a, b) => a + b, 0);
  const totalScore = frontScores.reduce((sum: number, s) => sum + (s ?? 0), 0);
  const allEntered = frontScores.every((s) => s !== null);

  return (
    <Box sx={{ px: 1, py: 3 }}>
      <Typography variant="h5" fontWeight="bold" textAlign="center" gutterBottom>
        Front Nine Summary
      </Typography>

      <TableContainer component={Paper} elevation={2} sx={{ mt: 2, overflowX: 'hidden' }}>
        <Table size="small" sx={{ tableLayout: 'fixed' }}>
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.100' }}>
              <TableCell sx={{ fontWeight: 700, fontSize: 11, px: 0.5, width: 36 }}>Hole</TableCell>
              {frontPars.map((_, i) => (
                <TableCell key={i} align="center" sx={{ fontWeight: 700, fontSize: 11, px: 0 }}>
                  {i + 1}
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
              {frontPars.map((p, i) => (
                <TableCell key={i} align="center" sx={{ fontSize: 11, px: 0 }}>
                  {p}
                </TableCell>
              ))}
              <TableCell align="center" sx={{ fontWeight: 600, fontSize: 11, px: 0.5 }}>
                {totalPar}
              </TableCell>
            </TableRow>

            {/* Score row */}
            <TableRow>
              <TableCell sx={{ fontWeight: 600, fontSize: 11, px: 0.5 }}>Score</TableCell>
              {frontScores.map((s, i) => (
                <TableCell key={i} align="center" sx={{ px: 0 }}>
                  <Box sx={scoreCellSx(s, frontPars[i])}>
                    <Typography
                      variant="body2"
                      fontWeight={600}
                      sx={{ color: 'black', fontSize: 11, lineHeight: 1 }}
                    >
                      {s !== null ? s : '-'}
                    </Typography>
                  </Box>
                </TableCell>
              ))}
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: 11, px: 0.5 }}>
                {allEntered ? totalScore : '-'}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>


    </Box>
  );
}
