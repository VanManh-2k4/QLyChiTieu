import { Router } from 'express';
import * as transactionController from '../controllers/transactionController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middlewares/validateMiddleware.js';
import {
  idParamSchema,
  transactionCreateSchema,
  transactionUpdateSchema,
  transactionQuerySchema,
} from '../utils/validators.js';

const router = Router();
router.use(authMiddleware);
router.post(
  '/',
  validateBody(transactionCreateSchema),
  transactionController.create
);
router.get(
  '/',
  validateQuery(transactionQuerySchema),
  transactionController.list
);
router.put(
  '/:id',
  validateParams(idParamSchema),
  validateBody(transactionUpdateSchema),
  transactionController.update
);
router.delete(
  '/:id',
  validateParams(idParamSchema),
  transactionController.remove
);

export default router;
