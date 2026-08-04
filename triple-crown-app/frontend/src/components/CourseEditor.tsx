'use client';

import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  IconButton,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { Event } from '@/types';
import api from '@/services/api';

interface CourseEditorProps {
  event: Event;
  onSaved?: (event: Event) => void;
}

interface HoleDraft {
  par: string;
  yardage: string;
  strokeIndex: string;
  description: string;
  photoUrl: string;
}

const MIN_HOLES = 1;
const MAX_HOLES = 36;
const DEFAULT_HOLE_COUNT = 18;

const DEFAULT_PAR_BY_SPORT: Record<Event['type'], number> = {
  golf: 4,
  'disc-golf': 3,
  'putt-putt': 2,
};

const YARDAGE_UNIT_BY_SPORT: Record<Event['type'], string> = {
  golf: 'yards',
  'disc-golf': 'feet',
  'putt-putt': 'feet',
};

function emptyHole(defaultPar: number): HoleDraft {
  return {
    par: String(defaultPar),
    yardage: '',
    strokeIndex: '',
    description: '',
    photoUrl: '',
  };
}

function buildInitialHoles(event: Event): HoleDraft[] {
  const defaultPar = DEFAULT_PAR_BY_SPORT[event.type];
  const parsFromEvent = event.holePars ?? [];
  const holeCount = parsFromEvent.length > 0 ? parsFromEvent.length : DEFAULT_HOLE_COUNT;

  return Array.from({ length: holeCount }, (_, i) => {
    const par = parsFromEvent[i];
    return {
      par: par != null ? String(par) : String(defaultPar),
      yardage:
        event.holeYardages && event.holeYardages[i] != null
          ? String(event.holeYardages[i])
          : '',
      strokeIndex:
        event.holeStrokeIndex && event.holeStrokeIndex[i] != null
          ? String(event.holeStrokeIndex[i])
          : '',
      description: event.holeDescriptions?.[i] ?? '',
      photoUrl: event.holePhotoUrls?.[i] ?? '',
    };
  });
}

interface HoleErrors {
  par?: string;
  yardage?: string;
  strokeIndex?: string;
  photoUrl?: string;
}

function validateHoles(holes: HoleDraft[]): {
  perHole: HoleErrors[];
  formError: string | null;
} {
  const perHole: HoleErrors[] = holes.map(() => ({}));
  const n = holes.length;

  if (n < MIN_HOLES) {
    return { perHole, formError: `At least ${MIN_HOLES} hole is required.` };
  }
  if (n > MAX_HOLES) {
    return { perHole, formError: `No more than ${MAX_HOLES} holes are allowed.` };
  }

  const strokeIndexSeen = new Map<number, number>();

  holes.forEach((h, i) => {
    const err = perHole[i];

    const parNum = Number(h.par);
    if (h.par.trim() === '' || !Number.isFinite(parNum) || !Number.isInteger(parNum) || parNum < 1) {
      err.par = 'Positive integer required';
    }

    if (h.yardage.trim() !== '') {
      const y = Number(h.yardage);
      if (!Number.isFinite(y) || y < 0) {
        err.yardage = 'Must be \u2265 0';
      }
    }

    if (h.strokeIndex.trim() !== '') {
      const s = Number(h.strokeIndex);
      if (!Number.isInteger(s) || s < 1 || s > n) {
        err.strokeIndex = `1\u2013${n}`;
      } else {
        const prevIdx = strokeIndexSeen.get(s);
        if (prevIdx != null) {
          err.strokeIndex = 'Duplicate';
          perHole[prevIdx].strokeIndex = 'Duplicate';
        } else {
          strokeIndexSeen.set(s, i);
        }
      }
    }

    if (h.photoUrl.trim() !== '') {
      try {
        const url = new URL(h.photoUrl);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
          err.photoUrl = 'Must be http(s) URL';
        }
      } catch {
        err.photoUrl = 'Invalid URL';
      }
    }
  });

  const firstError = perHole.findIndex(e => Object.keys(e).length > 0);
  const formError =
    firstError >= 0 ? `Fix errors on hole ${firstError + 1}.` : null;

  return { perHole, formError };
}

export default function CourseEditor({ event, onSaved }: CourseEditorProps) {
  const [name, setName] = useState(event.name);
  const [holes, setHoles] = useState<HoleDraft[]>(() => buildInitialHoles(event));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const validation = useMemo(() => validateHoles(holes), [holes]);
  const nameError = name.trim() === '' ? 'Course name is required' : null;
  const canSave = !saving && !validation.formError && !nameError;

  const totalPar = useMemo(
    () =>
      holes.reduce((sum, h) => {
        const p = Number(h.par);
        return Number.isFinite(p) ? sum + p : sum;
      }, 0),
    [holes]
  );

  const updateHole = (index: number, patch: Partial<HoleDraft>) => {
    setHoles(prev => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  };

  const addHole = () => {
    if (holes.length >= MAX_HOLES) return;
    setHoles(prev => [...prev, emptyHole(DEFAULT_PAR_BY_SPORT[event.type])]);
  };

  const removeHole = (index: number) => {
    if (holes.length <= MIN_HOLES) return;
    setHoles(prev => prev.filter((_, i) => i !== index));
  };

  const handleReset = () => {
    setName(event.name);
    setHoles(buildInitialHoles(event));
    setSaveError(null);
  };

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    setSaveError(null);
    try {
      const payload = {
        name: name.trim(),
        holePars: holes.map(h => Number(h.par)),
        holeYardages: holes.map(h =>
          h.yardage.trim() === '' ? null : Number(h.yardage)
        ),
        holeStrokeIndex: holes.map(h =>
          h.strokeIndex.trim() === '' ? null : Number(h.strokeIndex)
        ),
        holeDescriptions: holes.map(h => h.description),
        holePhotoUrls: holes.map(h => h.photoUrl.trim()),
      };
      const updated = await api.updateEventCourse(event.id, payload);
      setToast('Course saved');
      onSaved?.(updated);
    } catch (err) {
      setSaveError(
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
          (err as Error).message
      );
    } finally {
      setSaving(false);
    }
  };

  const yardageUnit = YARDAGE_UNIT_BY_SPORT[event.type];
  const perHoleErrors = validation.perHole;

  return (
    <Box>
      <Card variant="outlined" sx={{ mb: 2 }}>
        <CardContent>
          <TextField
            label="Course name"
            fullWidth
            value={name}
            onChange={e => setName(e.target.value)}
            error={Boolean(nameError)}
            helperText={nameError ?? ' '}
            size="small"
          />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {holes.length} hole{holes.length === 1 ? '' : 's'} &middot; Total par {totalPar}
          </Typography>
        </CardContent>
      </Card>

      {saveError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {saveError}
        </Alert>
      )}

      <Stack spacing={1.5}>
        {holes.map((hole, i) => {
          const errs = perHoleErrors[i] ?? {};
          return (
            <Card key={i} variant="outlined">
              <CardContent sx={{ pb: 1.5 }}>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  sx={{ mb: 1 }}
                >
                  <Typography variant="subtitle1" fontWeight={700}>
                    Hole {i + 1}
                  </Typography>
                  <Tooltip
                    title={
                      holes.length <= MIN_HOLES
                        ? 'A course must have at least one hole'
                        : 'Remove this hole'
                    }
                  >
                    <span>
                      <IconButton
                        aria-label={`Remove hole ${i + 1}`}
                        onClick={() => removeHole(i)}
                        disabled={holes.length <= MIN_HOLES}
                        size="small"
                      >
                        <DeleteOutlineIcon />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>

                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ mb: 1 }}
                >
                  <TextField
                    label="Par"
                    type="number"
                    size="small"
                    fullWidth
                    inputProps={{ inputMode: 'numeric', min: 1, step: 1 }}
                    value={hole.par}
                    onChange={e => updateHole(i, { par: e.target.value })}
                    error={Boolean(errs.par)}
                    helperText={errs.par ?? ' '}
                    required
                  />
                  <TextField
                    label={`Yardage (${yardageUnit})`}
                    type="number"
                    size="small"
                    fullWidth
                    inputProps={{ inputMode: 'numeric', min: 0, step: 1 }}
                    value={hole.yardage}
                    onChange={e => updateHole(i, { yardage: e.target.value })}
                    error={Boolean(errs.yardage)}
                    helperText={errs.yardage ?? ' '}
                  />
                </Stack>

                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1}
                  sx={{ mb: 1 }}
                >
                  <TextField
                    label="Stroke index"
                    type="number"
                    size="small"
                    fullWidth
                    inputProps={{ inputMode: 'numeric', min: 1, step: 1 }}
                    value={hole.strokeIndex}
                    onChange={e => updateHole(i, { strokeIndex: e.target.value })}
                    error={Boolean(errs.strokeIndex)}
                    helperText={errs.strokeIndex ?? ' '}
                  />
                  <TextField
                    label="Photo URL"
                    size="small"
                    fullWidth
                    value={hole.photoUrl}
                    onChange={e => updateHole(i, { photoUrl: e.target.value })}
                    error={Boolean(errs.photoUrl)}
                    helperText={errs.photoUrl ?? ' '}
                    placeholder="https://\u2026"
                  />
                </Stack>

                <TextField
                  label="Description"
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  value={hole.description}
                  onChange={e => updateHole(i, { description: e.target.value })}
                  placeholder="Dogleg left, water hazard, etc."
                />
              </CardContent>
            </Card>
          );
        })}
      </Stack>

      <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
        <Button
          onClick={addHole}
          startIcon={<AddIcon />}
          disabled={holes.length >= MAX_HOLES}
        >
          Add hole
        </Button>
      </Box>

      <Box
        sx={{
          position: 'sticky',
          bottom: 0,
          mt: 3,
          py: 2,
          bgcolor: 'background.paper',
          borderTop: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          gap: 1,
          justifyContent: 'flex-end',
        }}
      >
        <Button onClick={handleReset} disabled={saving}>
          Reset
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={!canSave}>
          {saving ? 'Saving\u2026' : 'Save course'}
        </Button>
      </Box>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={2500}
        onClose={() => setToast(null)}
        message={toast ?? ''}
      />
    </Box>
  );
}
