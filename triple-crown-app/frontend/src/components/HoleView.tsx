'use client';

import { Box, Typography, IconButton } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';

interface HoleViewProps {
  holeNumber: number;
  par: number;
  score: number | null;          // null = un-entered ("–")
  onIncrement: () => void;
  onDecrement: () => void;
}

export default function HoleView({
  holeNumber,
  par,
  score,
  onIncrement,
  onDecrement,
}: HoleViewProps) {
  const isUnEntered = score === null;

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
        gap: 2,
        py: 4,
      }}
    >
      {/* Hole label */}
      <Typography variant="overline" fontSize={16} color="text.secondary">
        Hole {holeNumber}
      </Typography>

      {/* Par label */}
      <Typography variant="h6" color="text.secondary">
        Par {par}
      </Typography>

      {/* Score + controls row */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          mt: 2,
        }}
      >
        {/* Decrement */}
        <IconButton
          onClick={onDecrement}
          disabled={isUnEntered}
          sx={{
            width: 64,
            height: 64,
            border: '2px solid',
            borderColor: isUnEntered ? 'grey.300' : 'primary.main',
            color: isUnEntered ? 'grey.400' : 'primary.main',
            '&:hover': {
              bgcolor: isUnEntered ? 'transparent' : 'primary.50',
            },
          }}
        >
          <RemoveIcon fontSize="large" />
        </IconButton>

        {/* Score display */}
        <Box
          sx={{
            width: 100,
            height: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            bgcolor: 'grey.100',
          }}
        >
          <Typography
            variant="h2"
            fontWeight="bold"
            sx={{ color: 'black', userSelect: 'none' }}
          >
            {isUnEntered ? '–' : score}
          </Typography>
        </Box>

        {/* Increment */}
        <IconButton
          onClick={onIncrement}
          sx={{
            width: 64,
            height: 64,
            border: '2px solid',
            borderColor: 'primary.main',
            color: 'primary.main',
            '&:hover': {
              bgcolor: 'primary.50',
            },
          }}
        >
          <AddIcon fontSize="large" />
        </IconButton>
      </Box>

      {/* Score-to-par label */}
      {!isUnEntered && (
        <Typography
          variant="body1"
          fontWeight={600}
          sx={{
            mt: 1,
            color:
              score < par
                ? 'success.main'
                : score > par
                ? 'error.main'
                : 'text.secondary',
          }}
        >
          {score < par
            ? `${par - score} under par`
            : score > par
            ? `${score - par} over par`
            : 'Even par'}
        </Typography>
      )}
    </Box>
  );
}
