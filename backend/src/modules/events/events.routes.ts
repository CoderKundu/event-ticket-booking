import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import { validateBody } from '../../middleware/validateBody';
import * as bookingsController from '../bookings/bookings.controller';
import { bookTicketsSchema } from '../bookings/bookings.schemas';
import * as controller from './events.controller';
import { addSeatsSchema, createEventSchema, updateEventSchema } from './events.schemas';

export const eventsRouter = Router();

// Every events endpoint needs a logged-in user.
eventsRouter.use(authenticate);

eventsRouter.get('/', controller.list);
eventsRouter.get('/search', controller.search);
eventsRouter.post('/', requireAdmin, validateBody(createEventSchema), controller.create);
eventsRouter.put('/:id', requireAdmin, validateBody(updateEventSchema), controller.update);
eventsRouter.delete('/:id', requireAdmin, controller.remove);
eventsRouter.post('/:id/add-seats', requireAdmin, validateBody(addSeatsSchema), controller.addSeats);
eventsRouter.post('/:id/book', validateBody(bookTicketsSchema), bookingsController.book);
