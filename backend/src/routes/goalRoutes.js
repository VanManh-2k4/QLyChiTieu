import express from 'express';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../middlewares/validateMiddleware.js';
import {
  listGoals,
  getGoal,
  createGoal,
  updateGoal,
  deleteGoal,
  depositFunds,
  withdrawFunds,
  getTransactions,
  getDashboard,
} from '../controllers/goalController.js';
import {
  idParamSchema,
  goalCreateSchema,
  goalUpdateSchema,
  goalTransactionSchema,
} from '../utils/validators.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/dashboard', getDashboard);

router.get('/', listGoals);
router.get('/:id', validateParams(idParamSchema), getGoal);
router.post('/', validateBody(goalCreateSchema), createGoal);
router.put('/:id', validateParams(idParamSchema), validateBody(goalUpdateSchema), updateGoal);
router.delete('/:id', validateParams(idParamSchema), deleteGoal);

router.post(
  '/:id/deposit',
  validateParams(idParamSchema),
  validateBody(goalTransactionSchema),
  depositFunds
);
router.post(
  '/:id/withdraw',
  validateParams(idParamSchema),
  validateBody(goalTransactionSchema),
  withdrawFunds
);

router.get('/:id/transactions', validateParams(idParamSchema), getTransactions);

export default router;
