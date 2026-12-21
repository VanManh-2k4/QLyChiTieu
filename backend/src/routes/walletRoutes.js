import { Router } from 'express';
import * as walletController from '../controllers/walletController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middlewares/validateMiddleware.js';
import {
  idParamSchema,
  walletCreateSchema,
  walletUpdateSchema,
  walletTransferCreateSchema,
  walletTransferUpdateSchema,
  walletTransferQuerySchema,
} from '../utils/validators.js';

const router = Router();
router.use(authMiddleware);

// Wallet-to-wallet transfer routes (must be registered before '/:id')
router.get('/transfers', validateQuery(walletTransferQuerySchema), walletController.listTransfers);
router.get('/transfers/:id', validateParams(idParamSchema), walletController.getTransfer);
router.post('/transfers', validateBody(walletTransferCreateSchema), walletController.createTransfer);
router.put(
  '/transfers/:id',
  validateParams(idParamSchema),
  validateBody(walletTransferUpdateSchema),
  walletController.updateTransfer
);
router.post(
  '/transfers/:id/revert',
  validateParams(idParamSchema),
  walletController.revertTransfer
);
router.delete(
  '/transfers/:id',
  validateParams(idParamSchema),
  walletController.deleteTransfer
);

// Wallet CRUD & detail routes
router.get('/', walletController.list);
router.get('/:id', validateParams(idParamSchema), walletController.detail);
router.post('/', validateBody(walletCreateSchema), walletController.create);
router.put(
  '/:id',
  validateParams(idParamSchema),
  validateBody(walletUpdateSchema),
  walletController.update
);
router.post(
  '/:id/deactivate',
  validateParams(idParamSchema),
  walletController.deactivate
);
router.post(
  '/:id/restore',
  validateParams(idParamSchema),
  walletController.restore
);
router.delete('/:id', validateParams(idParamSchema), walletController.remove);

export default router;
