import type { Request, Response } from 'express';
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

export async function update(req: WithId, res: Response) {
  const event = await eventsService.updateEvent(req.params.id, req.body);
  res.json({ event });
}

export async function remove(req: WithId, res: Response) {
  await eventsService.deleteEvent(req.params.id);
  res.status(204).end();
}
