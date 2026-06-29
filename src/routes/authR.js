import {Router} from "express";
import {register, login, getProfile} from "../controllers/authC.js";
import authMiddleware from "../middleware/authM.js";
const router = Router();
router.post("/register", register);
router.post("/login", login);
router.get("/profile", authMiddleware, getProfile);
export default router;