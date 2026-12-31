import fs from "node:fs";
import path from "node:path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import routes from "./routes";
import { errorHandler } from "./middleware/errorHandler";
import { backupService } from "./services/backupService";
import { bootstrap } from "./db/bootstrap";

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: "1mb" }));

app.get("/healthz", (_req, res) => { res.json({ ok: true }) });
app.use("/api", routes);
app.use("/api", errorHandler);

// In production the built frontend is served from this same server, so the
// whole app runs as one service and the API is same-origin (/api).
const webDist = path.resolve(__dirname, "../../frontend/dist");
if (fs.existsSync(path.join(webDist, "index.html"))) {
  app.use(express.static(webDist, { index: false, maxAge: "1h" }));
  app.get("*", (_req, res) => res.sendFile(path.join(webDist, "index.html")));
}

app.use(errorHandler);

bootstrap()
  .then(() => {
    app.listen(env.port, () => {
      console.log(`POS backend listening on :${env.port}`);
      backupService.startDaily();
    });
  })
  .catch(err => {
    console.error("Startup failed — check the DB_* settings:", err);
    process.exit(1);
  });
