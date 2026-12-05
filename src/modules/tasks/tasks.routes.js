import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import { createTaskSchema, updateTaskSchema } from "./tasks.schemas.js";
import * as controller from "./tasks.controller.js";

const router = Router();

router.get("/", controller.list);
router.post("/", validate(createTaskSchema), controller.create);
router.patch("/:id", validate(updateTaskSchema), controller.update);
router.delete("/:id", controller.remove);

export default router;
