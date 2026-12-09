import { Router } from "express";
import { requireRole } from "../../middlewares/auth.js";
import * as service from "./admin.service.js";

const router = Router();

router.get("/users", requireRole("ADMIN"), async (req, res) => {
  res.json(await service.listUsers());
});

export default router;
