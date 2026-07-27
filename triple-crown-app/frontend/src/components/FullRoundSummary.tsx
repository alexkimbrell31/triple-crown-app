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

interface FullRoundSummaryProps {
  pars: number[];
  players: { id: string; name: string }[];
  scoresByPlayer: Record<string, (number | null)[]>;
}

const CELL_SIZE = 22;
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

function NineHoleTable({
  label,
  pars,
  players,
  scoresByPlayer,
  startHole,
}: {
  label: string;
  pars: number[];
  players: { id: string; name: string }[];
  scoresByPlayer: Record<string, (number | null)[]>;
  startHole: number;
}) {
  const totalPar = pars.reduce((a, b) => a + b, 0);
  const sliceStart = startHole - 1;
  const sliceEnd = sliceStart + pars.length;

  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
        {label}
      </Typography>
      <TableContainer component={Paper} elevation={1} sx={{ overflowX: 'hidden' }}>
        <Table size="small" sx={{ tableLayout: 'fixed' }}>
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.100' }}>
              <TableCell sx={{ fontWeight: 700, fontSize: 10, px: 0.5, width: NAME_COL_WIDTH }}>
                Player
              </TableCell>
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

            {/* One row per player */}
            {players.map(p => {
              const allScores = scoresByPlayer[p.id] ?? [];
              const nineScores = allScores.slice(sliceStart, sliceEnd);
              const totalScore = nineScores.reduce((sum: number, s) => sum + (s ?? 0), 0);
              const allEntered = nineScores.length === pars.length && nineScores.every(s => s !== null);

              return (
                <TableRow key={p.id}>
                  <TableCell
                    sx={{
                      fontWeight: 600,
                      fontSize: 10,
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
                    const s = nineScores[i] ?? null;
                    return (
                      <TableCell key={i} align="center" sx={{ px: 0 }}>
                        <Box sx={scoreCellSx(s, par)}>
                          <Typography
                            variant="body2"
                            fontWeight={600}
                            sx={{ color: 'black', fontSize: 10, lineHeight: 1 }}
                          >
                            {s !== null ? s : '-'}
                          </Typography>
                        </Box>
                      </TableCell>
                    );
                  })}
                  <TableCell align="center" sx={{ fontWeight: 700, fontSize: 10, px: 0.5 }}>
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

export default function FullRoundSummary({
  pars,
  players,
  scoresByPlayer,
}: FullRoundSummaryProps) {
  const frontPars = pars.slice(0, 9);
  const backPars = pars.slice(9, 18);

  return (
    <Box sx={{ px: 1, py: 3 }}>
      <Typography variant="h5" fontWeight="bold" textAlign="center" gutterBottom>
        Full Round Scorecard
      </Typography>

      <NineHoleTable
        label="Front Nine"
        pars={frontPars}
        players={players}
        scoresByPlayer={scoresByPlayer}
        startHole={1}
      />
      <NineHoleTable
        label="Back Nine"
        pars={backPars}
        players={players}
        scoresByPlayer={scoresByPlayer}
        startHole={10}
      />
    </Box>
  );
}
