import { Router } from 'express';
import { recommendCardsRequestSchema } from '../validators/schemas.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { fetchRecommendCards } from '../services/recommendCards.js';

const router = Router();

router.post(
  '/cards',
  asyncHandler(async (req, res) => {
    const body = recommendCardsRequestSchema.parse(req.body);
    const data = await fetchRecommendCards({
      activeOracleWindow: body.activeOracleWindow as import('@shared/types.js').OracleSeed[],
      worldSnapshotText: body.worldSnapshotText,
      latestCausalNarrative: body.latestCausalNarrative,
      latestEventSummary: body.latestEventSummary,
      traitDescriptions: body.traitDescriptions,
      excludeCategories: body.excludeCategories,
    });

    res.json({ ok: true, data });
  }),
);

export default router;
