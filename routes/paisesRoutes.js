import { Router } from "express";
import { getPaisesCursor, createPais, deletePais } from "../controllers/paisesController.js";

const router = Router();

router.get("/", getPaisesCursor);
router.post("/", createPais);
router.delete("/:nombre", deletePais);

export default router;
