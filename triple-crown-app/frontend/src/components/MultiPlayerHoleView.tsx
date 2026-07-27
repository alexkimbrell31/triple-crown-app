'use client';

import { Box, Button, IconButton, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import SyncIcon from '@mui/icons-material/Sync';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { HoleSyncStatus } from '@/hooks/useHoleScoreSync';

export interface MultiPlayerHoleRow {
  id: string;
  name: string;
  /** Current stroke count for this hole (null = unentered). */
  score: number | null;
  /** Running total strokes across all entered holes. */
  strokesSoFar: number;
  /** Running score-to-par across all entered holes (negative = under). */
  toPar: number;
  syncStatus?: HoleSyncStatus;
}

interface MultiPlayerHoleViewProps {
  holeNumber: number;
  par: number;
  rows: MultiPlayerHoleRow[];
  onIncrement: (playerId: string) => void;
  onDecrement: (playerId: string) => void;
  onRetry: (playerId: string) => void;
}

function formatToPar(toPar: number): string {
  if (toPar > 0) return `+${toPar}`;
  if (toPar < 0) return `${toPar}`; // already has minus sign
  return 'E';
}

function InlineSyncStatus({
  status,
  onRetry,
}: {
  status: HoleSyncStatus | undefined;
  onRetry: () => void;
}) {
  if (!status || status === 'idle') return null;
  if (status === 'saved') {
    return (
      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25, color: 'success.main' }}>
        <CheckCircleIcon sx={{ fontSize: 14 }} />
        <Typography variant="caption">Saved</Typography>
      </Box>
    );
  }
  if (status === 'pending' || status === 'saving') {
    return (
      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25, color: 'warning.main' }}>
        <SyncIcon sx={{ fontSize: 14 }} />
        <Typography variant="caption">{status === 'saving' ? 'Saving…' : 'Pending'}</Typography>
      </Box>
    );
  }
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25, color: 'error.main' }}>
      <ErrorOutlineIcon sx={{ fontSize: 14 }} />
      <Typography variant="caption">Save failed</Typography>
      <Button size="small" onClick={onRetry} sx={{ minWidth: 0, px: 0.5, py: 0, fontSize: 11 }}>
        Retry
      </Button>
    </Box>
  );
}

export default function MultiPlayerHoleView({
  holeNumber,
  par,
  rows,
  onIncrement,
  onDecrement,
  onRetry,
}: MultiPlayerHoleViewProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, py: 2, px: 2, gap: 2 }}>
      {/* Header: Hole N · Par P */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          borderBottom: '1px solid',
          borderColor: 'grey.200',
          pb: 1.5,
        }}
      >
        <Box>
          <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
            Hole
          </Typography>
          <Typography variant="h4" fontWeight="bold" sx={{ lineHeight: 1 }}>
            {holeNumber}
          </Typography>
        </Box>
        <Box
          sx={{
            px: 1.5,
            py: 0.5,
            border: '1px solid',
            borderColor: 'grey.300',
            borderRadius: 4,
          }}
        >
          <Typography variant="body2" fontWeight={600}>
            Par {par}
          </Typography>
        </Box>
      </Box>

      {/* Player rows */}
      <Stack spacing={1.5}>
        {rows.map(row => {
          const isUnEntered = row.score === null;
          const toParLabel = formatToPar(row.toPar);
          const toParColor =
            row.toPar < 0 ? 'success.main' : row.toPar > 0 ? 'error.main' : 'text.secondary';

          return (
            <Box
              key={row.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                bgcolor: 'background.paper',
                borderRadius: 2,
                boxShadow: 1,
                p: 1.5,
              }}
            >
              {/* Left: name + running total */}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  fontWeight={700}
                  noWrap
                  title={row.name}
                  sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
                >
                  {row.name}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.25 }}>
                  <Typography variant="caption" sx={{ color: toParColor, fontWeight: 600 }}>
                    {toParLabel}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ({row.strokesSoFar})
                  </Typography>
                  <InlineSyncStatus
                    status={row.syncStatus}
                    onRetry={() => onRetry(row.id)}
                  />
                </Box>
              </Box>

              {/* Right: − score + */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <IconButton
                  aria-label={`Decrement score for ${row.name}`}
                  onClick={() => onDecrement(row.id)}
                  disabled={isUnEntered}
                  sx={{
                    width: 48,
                    height: 48,
                    bgcolor: isUnEntered ? 'grey.200' : '#f4511e',
                    color: isUnEntered ? 'grey.500' : 'white',
                    '&:hover': {
                      bgcolor: isUnEntered ? 'grey.200' : '#d84315',
                    },
                    '&.Mui-disabled': {
                      bgcolor: 'grey.200',
                      color: 'grey.400',
                    },
                  }}
                >
                  <RemoveIcon />
                </IconButton>

                <Typography
                  variant="h5"
                  fontWeight="bold"
                  sx={{
                    minWidth: 32,
                    textAlign: 'center',
                    userSelect: 'none',
                    color: isUnEntered ? 'grey.400' : 'text.primary',
                  }}
                >
                  {isUnEntered ? '–' : row.score}
                </Typography>

                <IconButton
                  aria-label={`Increment score for ${row.name}`}
                  onClick={() => onIncrement(row.id)}
                  sx={{
                    width: 48,
                    height: 48,
                    bgcolor: '#f4511e',
                    color: 'white',
                    '&:hover': {
                      bgcolor: '#d84315',
                    },
                  }}
                >
                  <AddIcon />
                </IconButton>
              </Box>
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}
