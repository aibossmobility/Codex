import type { Express, RequestHandler } from "express";
import type { Database as BetterSqliteDatabase } from "better-sqlite3";
import { queueWorkerAssignment } from "./ai-boss-worker-assignments";
import { runCloudWorkerOnce } from "./ai-boss-worker-cloud-runner";

/**
 * Shared production and isolated-staging registration for the owner-authorized
 * worker assignment endpoint. Does not grant any worker new capabilities.
 */
export function registerWorkerAssignmentEndpoint(
  app: Express,
  db: BetterSqliteDatabase,
  requireAuth: RequestHandler,
) {
  app.post("/api/admin/ai-boss/cloud-worker/run-once", requireAuth, async (_req, res) => {
    try {
      const result = await runCloudWorkerOnce(db);
      res.json({ ok: true, result, external_ai_cost_micros: 0 });
    } catch (e) {
      res.status(503).json({
        ok: false,
        error: e instanceof Error ? e.message : "Cloud worker run failed",
        retry: "A later explicit run may retry after the existing dispatch lease expires.",
        external_ai_cost_micros: 0,
      });
    }
  });

  app.post("/api/admin/ai-boss/worker-assignments", requireAuth, (req, res) => {
    try {
      const assignment = queueWorkerAssignment(db, req.body);
      res.status(201).json({
        ok: true,
        assignment,
        message: "Assignment queued for independent approval. Not yet dispatched to Mac.",
        external_ai_cost_micros: 0,
      });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : "Invalid assignment" });
    }
  });
}
