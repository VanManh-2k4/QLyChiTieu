import * as savingsService from '../services/savingsService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function extractIdempotencyKey(req) {
  return req.get('Idempotency-Key') || req.get('X-Idempotency-Key') || null;
}

export const listAccounts = asyncHandler(async (req, res) => {
  const data = await savingsService.listAccounts(req.user.id);
  res.json(data);
});

export const createAccount = asyncHandler(async (req, res) => {
  const data = await savingsService.createAccount(
    req.user.id,
    req.body,
    extractIdempotencyKey(req)
  );
  res.status(201).json(data);
});

export const updateAccount = asyncHandler(async (req, res) => {
  const data = await savingsService.updateAccount(
    req.user.id,
    Number(req.params.id),
    req.body
  );
  res.json(data);
});

export const removeAccount = asyncHandler(async (req, res) => {
  const confirmRefund =
    req.query.confirmRefund === 'true' ||
    req.query.confirmRefund === '1' ||
    req.body?.confirmRefund === true;
  const result = await savingsService.removeAccount(
    req.user.id,
    Number(req.params.id),
    { confirmRefund }
  );
  res.json(result);
});

export const createTransfer = asyncHandler(async (req, res) => {
  const data = await savingsService.createTransfer(
    req.user.id,
    req.body,
    extractIdempotencyKey(req)
  );
  res.status(201).json(data);
});

export const depositToAccount = asyncHandler(async (req, res) => {
  const data = await savingsService.createTransfer(
    req.user.id,
    {
      ...req.body,
      savingsId: Number(req.params.id),
      direction: 'deposit',
    },
    extractIdempotencyKey(req)
  );
  res.status(201).json(data);
});

export const withdrawFromAccount = asyncHandler(async (req, res) => {
  const data = await savingsService.createTransfer(
    req.user.id,
    {
      ...req.body,
      savingsId: Number(req.params.id),
      direction: 'withdraw',
    },
    extractIdempotencyKey(req)
  );
  res.status(201).json(data);
});

export const listTransfers = asyncHandler(async (req, res) => {
  const data = await savingsService.listTransfers(req.user.id, req.validatedQuery);
  res.json(data);
});
