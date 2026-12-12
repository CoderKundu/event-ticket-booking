import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as controller from './bookings.controller';

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get('/me', controller.listMine);
