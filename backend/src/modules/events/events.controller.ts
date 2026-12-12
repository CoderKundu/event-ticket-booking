import type { Request, Response } from 'express';
import { parseOrThrow } from '../../lib/validation';
import { searchEventsSchema } from './events.schemas';
import * as eventsService from './events.service';

type WithId = Request<{ id: string }>;

export async function create(req: Request, res: Response) {
  const event = await eventsService.createEvent(req.body);
  res.status(201).json({ event });
}

export async function list(_req: Request, res: Response) {
  const events = await eventsService.listUpcomingEvents();
  res.json({ events });
}

export async function search(req: Request, res: Response) {
  const query = parseOrThrow(searchEventsSchema, req.query);
  const events = await eventsService.searchUpcomingEvents(query);
  res.json({ events });
}

export async function update(req: WithId, res: Response) {
  const event = await eventsService.updateEvent(req.params.id, req.body);
  res.json({ event });
}

export async function addSeats(req: WithId, res: Response) {
  const event = await eventsService.addSeats(req.params.id, req.body);
  res.json({ event });
}

export async function remove(req: WithId, res: Response) {
  await eventsService.deleteEvent(req.params.id);
  res.status(204).end();
}
