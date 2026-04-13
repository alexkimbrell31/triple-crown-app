'use client';

import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';

interface FullRoundSummaryProps {
  pars: number[];
  scores: (number | null)[];
}

const CELL_SIZE = 22;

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

function NineHoleTable({
  label,
  pars,
  scores,
  startHole,
}: {
  label: string;
  pars: number[];
  scores: (number | null)[];
  startHole: number;
}) {
  const totalPar = pars.reduce((a, b) => a + b, 0);
  const totalScore = scores.reduce((sum: number, s) => sum + (s ?? 0), 0);
  const allEntered = scores.every((s) => s !== null);

  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
        {label}
      </Typography>
      <TableContainer component={Paper} elevation={1} sx={{ overflowX: 'hidden' }}>
        <Table size="small" sx={{ tableLayout: 'fixed' }}>
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.100' }}>
              <TableCell sx={{ fontWeight: 700, fontSize: 10, px: 0.5, width: 32 }}>Hole</TableCell>
              {pars.map((_, i) => (
                <TableCell key={i} align="center" sx={{ fontWeight: 700, fontSize: 10, px: 0 }}>
                  {startHole + i}
                </TableCell>
              ))}
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: 10, px: 0.5, width: 28 }}>
                Tot
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {/* Par row */}
            <TableRow>
              <TableCell sx={{ fontWeight: 600, fontSize: 10, color: 'text.secondary', px: 0.5 }}>
                Par
              </TableCell>
              {pars.map((p, i) => (
                <TableCell key={i} align="center" sx={{ fontSize: 10, px: 0 }}>
                  {p}
                </TableCell>
              ))}
              <TableCell align="center" sx={{ fontWeight: 600, fontSize: 10, px: 0.5 }}>
                {totalPar}
              </TableCell>
            </TableRow>
            {/* Score row */}
            <TableRow>
              <TableCell sx={{ fontWeight: 600, fontSize: 10, px: 0.5 }}>Score</TableCell>
              {scores.map((s, i) => (
                <TableCell key={i} align="center" sx={{ px: 0 }}>
                  <Box sx={scoreCellSx(s, pars[i])}>
                    <Typography
                      variant="body2"
                      fontWeight={600}
                      sx={{ color: 'black', fontSize: 10, lineHeight: 1 }}
                    >
                      {s !== null ? s : '-'}
                    </Typography>
                  </Box>
                </TableCell>
              ))}
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: 10, px: 0.5 }}>
                {allEntered ? totalScore : '-'}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export default function FullRoundSummary({ pars, scores }: FullRoundSummaryProps) {
  const frontPars = pars.slice(0, 9);
  const backPars = pars.slice(9, 18);
  const frontScores = scores.slice(0, 9);
  const backScores = scores.slice(9, 18);

  const totalPar = pars.reduce((a, b) => a + b, 0);
  const totalScore = scores.reduce((sum: number, s) => sum + (s ?? 0), 0);
  const allEntered = scores.every((s) => s !== null);

  return (
    <Box sx={{ px: 1, py: 3 }}>
      <Typography variant="h5" fontWeight="bold" textAlign="center" gutterBottom>
        Full Round Scorecard
      </Typography>

      <NineHoleTable label="Front Nine" pars={frontPars} scores={frontScores} startHole={1} />
      <NineHoleTable label="Back Nine" pars={backPars} scores={backScores} startHole={10} />

      {/* Grand total */}
      <TableContainer component={Paper} elevation={2}>
        <Table size="small">
          <TableBody>
            <TableRow sx={{ bgcolor: 'grey.50' }}>
              <TableCell sx={{ fontWeight: 700, fontSize: 13 }}>Total</TableCell>
              <TableCell align="center" sx={{ fontSize: 13 }}>
                Par {totalPar}
              </TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: 13 }}>
                {allEntered ? totalScore : '-'}
              </TableCell>

            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
