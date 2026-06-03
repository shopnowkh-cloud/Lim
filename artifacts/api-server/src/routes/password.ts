import { Router } from "express";
import { z } from "zod";
import { generatePasswordSync, checkStrength } from "../lib/password.js";
import { recordGeneration, getStats } from "../lib/stats.js";

const router = Router();

const generateParamsSchema = z.object({
  length: z.coerce.number().int().min(4).max(128).default(16),
  uppercase: z.coerce.boolean().default(true),
  lowercase: z.coerce.boolean().default(true),
  numbers: z.coerce.boolean().default(true),
  symbols: z.coerce.boolean().default(true),
});

const checkStrengthSchema = z.object({
  password: z.string().min(1),
});

router.get("/password/generate", (req, res) => {
  const parsed = generateParamsSchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid parameters" });
  }

  const opts = parsed.data;

  // Ensure at least one charset is enabled
  if (!opts.uppercase && !opts.lowercase && !opts.numbers && !opts.symbols) {
    return res.status(400).json({ error: "At least one character type must be enabled" });
  }

  const password = generatePasswordSync(opts);
  const strength = checkStrength(password);

  recordGeneration({
    length: opts.length,
    strength: strength.strength,
    timestamp: Date.now(),
  });

  return res.json({
    password,
    length: password.length,
    strength: strength.strength,
    score: strength.score,
    entropy: strength.entropy,
  });
});

router.post("/password/strength", (req, res) => {
  const parsed = checkStrengthSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body" });
  }

  const result = checkStrength(parsed.data.password);
  return res.json(result);
});

router.get("/password/history", (_req, res) => {
  return res.json(getStats());
});

export default router;
