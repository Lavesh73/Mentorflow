import { Router } from 'express';
import { askGemini } from '../controllers/geminiController.js';

const router = Router();

// @route   POST /api/gemini/ask
// @desc    Ask a question to Google Gemini
// @access  Public
router.post('/ask', askGemini);

export default router;
