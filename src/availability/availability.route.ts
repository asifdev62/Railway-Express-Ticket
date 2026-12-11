import express, { type Request, type Response } from 'express';

export const availabilityRouter = express.Router();

availabilityRouter.get('/', (req: Request, res: Response) => {
  res.send('server is available and coming by rail road');
});

availabilityRouter.get('/events', (req: Request, res: Response) => {
  res.send({message: 'tom tom'});
});

// mount the router on an app
