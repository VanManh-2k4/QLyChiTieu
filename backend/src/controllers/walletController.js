import * as walletService from '../services/walletService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : 'active';
  const data = await walletService.list(req.user.id, status);
  res.json(data);
});

export const detail = asyncHandler(async (req, res) => {
  const data = await walletService.detail(req.user.id, Number(req.params.id));
  res.json(data);
});

export const create = asyncHandler(async (req, res) => {
  const data = await walletService.create(req.user.id, req.body);
  res.status(201).json(data);
});

export const update = asyncHandler(async (req, res) => {
  const data = await walletService.update(req.user.id, Number(req.params.id), req.body);
  res.json(data);
});

export const remove = asyncHandler(async (req, res) => {
  await walletService.remove(req.user.id, Number(req.params.id));
  res.status(204).send();
});

export const deactivate = asyncHandler(async (req, res) => {
  const data = await walletService.deactivate(req.user.id, Number(req.params.id));
  res.json(data);
});

export const restore = asyncHandler(async (req, res) => {
  const data = await walletService.restore(req.user.id, Number(req.params.id));
  res.json(data);
});

export const listTransfers = asyncHandler(async (req, res) => {
  const data = await walletService.listTransfers(req.user.id, req.validatedQuery || req.query);
  res.json(data);
});

export const getTransfer = asyncHandler(async (req, res) => {
  const data = await walletService.getTransfer(req.user.id, Number(req.params.id));
  res.json(data);
});

export const createTransfer = asyncHandler(async (req, res) => {
  const headerKey = req.get('Idempotency-Key') || req.get('X-Idempotency-Key') || null;
  const data = await walletService.createTransfer(req.user.id, req.body, headerKey);
  res.status(201).json(data);
});

export const updateTransfer = asyncHandler(async (req, res) => {
  const data = await walletService.updateTransfer(
    req.user.id,
    Number(req.params.id),
    req.body
  );
  res.json(data);
});

export const revertTransfer = asyncHandler(async (req, res) => {
  const data = await walletService.revertTransfer(req.user.id, Number(req.params.id));
  res.json(data);
});

export const deleteTransfer = asyncHandler(async (req, res) => {
  const data = await walletService.deleteTransfer(req.user.id, Number(req.params.id));
  res.json(data);
});
