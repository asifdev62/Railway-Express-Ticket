import { toNodeHandler } from "better-auth/node";
import express, { type Express, type Request, type Response } from "express";
import helmet from "helmet";

import { auth } from "@/auth/auth";
import { errorHandler } from "@/middleware/error-handler";
import router from "@/routes";

const app: Express = express();

app.disable("x-powered-by");
app.use(helmet());

// Better Auth must be mounted before body-parsing middleware.
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json({ limit: "100kb" }));

app.use("/api/v1", router);

app.get("/", (_req: Request, res: Response) => {
  res.send("Hello Rail Buddy!");
});

app.use(errorHandler);

export default app;
