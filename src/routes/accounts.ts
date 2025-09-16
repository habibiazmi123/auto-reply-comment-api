import { authenticateToken, AuthRequest } from "./../middleware/auth";
import { Router } from "express";
import { InstagramService } from "../services/instagram.service";
import { YouTubeService } from "../services/youtube.service";
import { AccountRepository } from "../repositories/account.repository";

const router = Router();
const instagramService = new InstagramService();
const youtubeService = new YouTubeService();
const accountRepository = new AccountRepository();

// router.get("/instagram/auth", async (req: AuthRequest, res, next) => {
//   try {
//     const url = await instagramService.getAuthUrl();
//     res.json({ authUrl: url });
//   } catch (error) {
//     next(error);
//   }
// });

// router.get("/instagram/callback", async (req: AuthRequest, res, next) => {
//   try {
//     const { code } = req.body;
//     const account = await instagramService.exchangeCodeForToken(code, req.user!.userId);
//     res.json({ account });
//   } catch (error) {
//     next(error);
//   }
// });

router.get("/youtube/callback", async (req, res, next) => {
  try {
    const { code, state: userId } = req.query;
    
    const account = await youtubeService.exchangeCodeForToken(code as string, userId as string);
    res.json({ account });
  } catch (error) {
    next(error);
  }
});

router.use(authenticateToken)

router.get("/youtube/auth", async (req: AuthRequest, res, next) => {
  try {
    const url = await youtubeService.getAuthUrl(req.user!.userId);
    res.json({ authUrl: url });
  } catch (error) {
    next(error);
  }
});

router.get("/", async (req: AuthRequest, res, next) => {
  try {
    const accounts = await accountRepository.findByUserId(req.user!.userId);
    res.json({ accounts });
  } catch (error) {
    next(error);
  }
});

export default router;
