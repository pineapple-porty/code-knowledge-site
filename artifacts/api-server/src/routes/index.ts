import { Router, type IRouter } from "express";
import forumRouter from "./forum";
import healthRouter from "./health";
import profileRouter from "./profile";

const router: IRouter = Router();

router.use(healthRouter);
router.use(profileRouter);
router.use(forumRouter);

export default router;
