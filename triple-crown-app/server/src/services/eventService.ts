import { EventQueries } from '@/db/queries';
import { Event, EventStatus, EventType } from '@/types';

export class EventService {
  getEventById(id: string): Event | undefined {
    return EventQueries.getEventById(id);
  }

  getEventsByTournament(tournamentId: string): Event[] {
    return EventQueries.getEventsByTournament(tournamentId);
  }

  createEvent(
    tournamentId: string,
    type: EventType,
    name: string,
    order: number,
    coursePar: number,
    status: EventStatus = 'pending',
    holePars: number[] = []
  ): Event {
    return EventQueries.createEvent(tournamentId, type, name, order, coursePar, status, holePars);
  }

  updateEventStatus(id: string, status: EventStatus): Event | undefined {
    return EventQueries.updateEventStatus(id, status);
  }

  updateEventCourse(
    id: string,
    data: {
      name: string;
      holePars: number[];
      holeYardages?: (number | null)[];
      holeStrokeIndex?: (number | null)[];
      holeDescriptions?: string[];
      holePhotoUrls?: string[];
    }
  ): Event | undefined {
    return EventQueries.updateEventCourse(id, data);
  }
}

export const eventService = new EventService();
