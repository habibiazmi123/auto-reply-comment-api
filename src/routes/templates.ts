import { Router } from "express";
import { TemplateRepository } from "../repositories/template.repository";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import z from "zod";
import { validateBody } from "../middleware/validation";

const router = Router();
const templateRepository = new TemplateRepository();

router.use(authenticateToken);

const templateSchema = z.object({
  name: z.string(),
  templateText: z.string(),
  contentId: z.number().optional(),
  variables: z
    .array(
      z.object({
        key: z.string(),
        description: z.string(),
        example: z.string(),
      }),
    )
    .optional(),
  isDefault: z.boolean().optional(),
});

router.post('/', validateBody(templateSchema), async (req: AuthRequest, res, next) => {
  try {
    const template = await templateRepository.create({
      ...req.body,
      userId: req.user!.userId,
    });
    res.status(201).json({ template });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const templates = await templateRepository.findByUserId(req.user!.userId);
    res.json({ templates });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const template = await templateRepository.findById(req.params.id);
    if (!template || template.userId !== req.user!.userId) {
      return res.status(404).json({ error: 'Template not found' });
    }
    res.json({ template });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', validateBody(templateSchema.partial()), async (req: AuthRequest, res, next) => {
  try {
    const template = await templateRepository.findById(req.params.id);
    if (!template || template.userId !== req.user!.userId) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    const updatedTemplate = await templateRepository.update(template.id, req.body);
    res.json({ template: updatedTemplate });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const template = await templateRepository.findById(req.params.id);
    if (!template || template.userId !== req.user!.userId) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    await templateRepository.delete(template.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;