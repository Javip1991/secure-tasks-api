import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit"; // AUTH
import pinoHttp from "pino-http";
import { env } from "./config/env.js";
import { notFound, errorHandler } from "./middlewares/errorHandler.js";
import authRoutes from "./modules/auth/auth.routes.js"; // AUTH
import { requireAuth } from "./middlewares/auth.js";
import taskRoutes from "./modules/tasks/tasks.routes.js";
import { logger } from "./lib/logger.js";
import fs from "node:fs";
import YAML from "yaml";
import swaggerUi from "swagger-ui-express";
import adminRoutes from "./modules/admin/admin.routes.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(pinoHttp({ logger }));

app.get("/health", (req, res) => res.json({ status: "ok" }));

const openapiSpec = YAML.parse(
  fs.readFileSync(new URL("../openapi.yaml", import.meta.url), "utf8"),
);
app.get("/openapi.json", (req, res) => res.json(openapiSpec));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapiSpec));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "test" ? 1000 : 20,
}); // AUTH

app.use("/api/auth", authLimiter, authRoutes); // AUTH
app.use("/api/tasks", requireAuth, taskRoutes);
app.use("/api/admin", requireAuth, adminRoutes);

app.use(notFound);
app.use(errorHandler);
