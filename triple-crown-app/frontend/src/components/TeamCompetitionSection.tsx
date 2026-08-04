'use client';

import {
  Alert,
  Box,
  Chip,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { TeamMatchupResult, TeamStandings, TeamStandingsSportBreakdown } from '@/types';

interface TeamCompetitionSectionProps {
  standings: TeamStandings | null;
  loading: boolean;
  error: Error | null;
}

function formatToPar(toPar: number): string {
  if (toPar === 0) return 'E';
  return toPar > 0 ? `+${toPar}` : `${toPar}`;
}

function formatPoints(points: number): string {
  return Number.isInteger(points) ? points.toString() : points.toFixed(1);
}

export default function TeamCompetitionSection({
  standings,
  loading,
  error,
}: TeamCompetitionSectionProps) {
  // Hide the section entirely until the tournament has teams + matchups configured.
  if (!standings) {
    if (error) {
      return (
        <Box sx={{ mt: 4 }}>
          <Alert severity="warning">Team standings unavailable: {error.message}</Alert>
        </Box>
      );
    }
    if (loading) return null;
    return null;
  }

  const { teamA, teamB, sports, maxPoints } = standings;

  return (
    <Box sx={{ mt: 5 }}>
      <Typography variant="h6" fontWeight="bold" sx={{ mb: 1 }}>
        Team Competition
      </Typography>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          divider={<Divider orientation="vertical" flexItem />}
          alignItems="center"
          justifyContent="center"
        >
          <TeamScoreCell name={teamA.name} color={teamA.color} points={teamA.points} />
          <Typography variant="body2" color="text.secondary">
            of {formatPoints(maxPoints)} points
          </Typography>
          <TeamScoreCell name={teamB.name} color={teamB.color} points={teamB.points} />
        </Stack>
      </Paper>

      <Stack spacing={2}>
        {sports.map(sport => (
          <SportBreakdown
            key={sport.eventId}
            sport={sport}
            teamAColor={teamA.color}
            teamBColor={teamB.color}
          />
        ))}
      </Stack>
    </Box>
  );
}

function TeamScoreCell({ name, color, points }: { name: string; color: string; points: number }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Box
        sx={{
          width: 14,
          height: 14,
          borderRadius: '50%',
          bgcolor: color,
          border: '1px solid rgba(0,0,0,0.15)',
        }}
      />
      <Typography variant="h6" fontWeight={700}>
        {name}
      </Typography>
      <Typography variant="h5" fontWeight={800} sx={{ ml: 1 }}>
        {formatPoints(points)}
      </Typography>
    </Box>
  );
}

function SportBreakdown({
  sport,
  teamAColor,
  teamBColor,
}: {
  sport: TeamStandingsSportBreakdown;
  teamAColor: string;
  teamBColor: string;
}) {
  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
        <Typography variant="subtitle1" fontWeight={700}>
          {sport.eventName}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {formatPoints(sport.teamAPoints)} &ndash; {formatPoints(sport.teamBPoints)}{' '}
          <Box component="span" sx={{ color: 'text.disabled' }}>
            / {sport.maxPoints}
          </Box>
        </Typography>
      </Stack>
      <Divider sx={{ mb: 1 }} />
      <Stack spacing={1}>
        {sport.matchups.map(m => (
          <MatchupRow key={m.matchupId} matchup={m} teamAColor={teamAColor} teamBColor={teamBColor} />
        ))}
      </Stack>
    </Paper>
  );
}

function MatchupRow({
  matchup,
  teamAColor,
  teamBColor,
}: {
  matchup: TeamMatchupResult;
  teamAColor: string;
  teamBColor: string;
}) {
  const isProvisional = matchup.status === 'in-progress';
  const isNotStarted = matchup.status === 'not-started';

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '1fr auto 1fr',
        alignItems: 'center',
        gap: 1,
        py: 0.5,
      }}
    >
      <MatchupSide
        players={matchup.teamA.players.map(p => p.userName)}
        strokes={matchup.teamA.strokes}
        holesPlayed={matchup.teamA.holesPlayed}
        toPar={matchup.teamA.toPar}
        color={teamAColor}
        pointsAwarded={matchup.pointsA}
        isLeader={matchup.leader === 'A'}
        provisional={isProvisional}
        notStarted={isNotStarted}
        align="right"
      />
      <Typography variant="caption" color="text.disabled" sx={{ px: 1 }}>
        #{matchup.matchupNumber}
      </Typography>
      <MatchupSide
        players={matchup.teamB.players.map(p => p.userName)}
        strokes={matchup.teamB.strokes}
        holesPlayed={matchup.teamB.holesPlayed}
        toPar={matchup.teamB.toPar}
        color={teamBColor}
        pointsAwarded={matchup.pointsB}
        isLeader={matchup.leader === 'B'}
        provisional={isProvisional}
        notStarted={isNotStarted}
        align="left"
      />
    </Box>
  );
}

interface MatchupSideProps {
  players: string[];
  strokes: number;
  holesPlayed: number;
  toPar: number;
  color: string;
  pointsAwarded: number;
  isLeader: boolean;
  provisional: boolean;
  notStarted: boolean;
  align: 'left' | 'right';
}

function MatchupSide({
  players,
  strokes,
  holesPlayed,
  toPar,
  color,
  pointsAwarded,
  isLeader,
  provisional,
  notStarted,
  align,
}: MatchupSideProps) {
  const showPoints = pointsAwarded > 0;
  return (
    <Box sx={{ textAlign: align, minWidth: 0 }}>
      <Typography
        variant="body2"
        fontWeight={isLeader ? 700 : 500}
        sx={{
          borderLeft: align === 'left' ? `3px solid ${color}` : undefined,
          borderRight: align === 'right' ? `3px solid ${color}` : undefined,
          pl: align === 'left' ? 1 : 0,
          pr: align === 'right' ? 1 : 0,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {players.join(' + ')}
      </Typography>
      <Stack
        direction="row"
        spacing={1}
        justifyContent={align === 'right' ? 'flex-end' : 'flex-start'}
        alignItems="center"
        sx={{ mt: 0.25 }}
      >
        {notStarted ? (
          <Typography variant="caption" color="text.disabled">
            not started
          </Typography>
        ) : (
          <>
            <Typography variant="caption" color="text.secondary">
              {strokes} ({formatToPar(toPar)}), thru {holesPlayed}
            </Typography>
            {showPoints && (
              <Chip
                size="small"
                label={`${formatPoints(pointsAwarded)} pt${provisional ? ' (prov)' : ''}`}
                sx={{
                  bgcolor: provisional ? 'action.hover' : color,
                  color: provisional ? 'text.secondary' : 'white',
                  fontStyle: provisional ? 'italic' : 'normal',
                  fontWeight: 700,
                }}
              />
            )}
          </>
        )}
      </Stack>
    </Box>
  );
}
