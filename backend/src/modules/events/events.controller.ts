import type { Request, Response } from 'express';
import * as eventsService from './events.service';

export async function create(req: Request, res: Response) {
  const event = await eventsService.createEvent(req.body);
  res.status(201).json({ event });
}

export async function list(_req: Request, res: Response) {
  const events = await eventsService.listUpcomingEvents();
  res.json({ events });
}
