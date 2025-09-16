import { validateBody } from "./../middleware/validation";
import { Router } from "express";
import { AuthService } from "../services/auth.service";
import z from "zod";
import { generateAccessToken, verifyAccessToken } from "../utils/jwt";

const router = Router();
const authService = new AuthService();

const registerSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
  name: z.string().optional(),
});

const loginSchema = z.object({
  email: z.email(),
  password: z.string(),
});

router.post("/register", validateBody(registerSchema), async (req, res, next) => {
  try {
    const { email, password, name } = req.body;
    const result = await authService.register(email, password, name);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/login", validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/refresh", async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(401).json({ error: "Refresh token required" });
    }

    const payload = verifyAccessToken(refreshToken);
    const accessToken = generateAccessToken(payload);

    res.json({ accessToken });
  } catch (error) {
    next(error);
  }
});

export default router;