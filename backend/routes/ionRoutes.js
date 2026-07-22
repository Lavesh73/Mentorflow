import express from 'express';
import { createIonForm, getIonForms } from '../controllers/ionController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router
  .route('/')
  .post(protect, authorize('mentor'), createIonForm)
  .get(protect, getIonForms);

export default router;
