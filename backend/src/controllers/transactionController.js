import * as transactionService from '../services/transactionService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const create = asyncHandler(async (req, res) => {
  const headerKey = req.get('Idempotency-Key') || req.get('X-Idempotency-Key') || null;
  const data = await transactionService.createTransaction(req.user.id, req.body, headerKey);
  res.status(201).json(data);
});

export const list = asyncHandler(async (req, res) => {
  const data = await transactionService.listTransactions(req.user.id, req.validatedQuery);
  res.json(data);
});

export const update = asyncHandler(async (req, res) => {
  const data = await transactionService.updateTransaction(
    req.user.id,
    Number(req.params.id),
    req.body
  );
  res.json(data);
});

export const remove = asyncHandler(async (req, res) => {
  const data = await transactionService.deleteTransaction(req.user.id, Number(req.params.id));
  res.json(data);
});
