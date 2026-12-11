import express, { type Express, type Request, type Response } from 'express';
import { availabilityRouter } from './availability/availability.route';

const app: Express = express();

app.use('/availability', availabilityRouter)

app.get('/', (req: Request, res: Response) => {
  res.send('Hello Rail Buddy!');
});

export default app;