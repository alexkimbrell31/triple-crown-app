import { EventQueries, TournamentQueries } from '@/db/queries';
import { Event, EventStatus, EventType, Tournament, TournamentStatus } from '@/types';

interface CreateTournamentEventInput {
  type: EventType;
  name: string;
  order: number;
  coursePar: number;
  status?: EventStatus;
  holePars?: number[];
}

export class TournamentService {
  getTournaments(year?: number): Tournament[] {
    if (typeof year === 'number' && Number.isFinite(year)) {
      return TournamentQueries.getTournamentsByYear(year);
    }

    return TournamentQueries.getAllTournaments();
  }

  getActiveTournament(): { tournament: Tournament | null; events: Event[] } {
    const all = TournamentQueries.getAllTournaments();
    const active = all.find(t => t.status === 'active') ?? all[0] ?? null;
    if (!active) return { tournament: null, events: [] };
    const events = EventQueries.getEventsByTournament(active.id);
    return { tournament: active, events };
  }

  getTournamentWithEvents(id: string): { tournament?: Tournament; events: Event[] } {
    const tournament = TournamentQueries.getTournamentById(id);
    if (!tournament) {
      return { tournament: undefined, events: [] };
    }

    const events = EventQueries.getEventsByTournament(id);
    return { tournament, events };
  }

  createTournamentWithEvents(input: {
    name: string;
    year: number;
    date: string;
    location: string;
    status?: TournamentStatus;
    events?: CreateTournamentEventInput[];
  }): { tournament: Tournament; events: Event[] } {
    const tournament = TournamentQueries.createTournament(
      input.name,
      input.year,
      input.date,
      input.location,
      input.status ?? 'planning'
    );

    const events = Array.isArray(input.events)
      ? input.events.map(event =>
          EventQueries.createEvent(
            tournament.id,
            event.type,
            event.name,
            event.order,
            event.coursePar,
            event.status ?? 'pending',
            event.holePars ?? []
          )
        )
      : [];

    return { tournament, events };
  }

  updateTournamentStatus(id: string, status: TournamentStatus): Tournament | undefined {
    return TournamentQueries.updateTournamentStatus(id, status);
  }
}

export const tournamentService = new TournamentService();
