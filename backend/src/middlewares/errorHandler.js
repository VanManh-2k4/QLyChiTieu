import { DUPLICATE_NAME_MESSAGE } from '../utils/nameNormalizer.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }
  if (
    err?.code === 'SQLITE_CONSTRAINT_UNIQUE' &&
    String(err.message || '').includes('normalizedName')
  ) {
    return res.status(409).json({
      message: DUPLICATE_NAME_MESSAGE,
      code: 'DUPLICATE_NAME',
      field: 'name',
    });
  }
  const status = err.status || err.statusCode || 500;
  const message =
    status === 500 && process.env.NODE_ENV === 'production'
      ? 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau'
      : err.message || 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau';
  const payload = { message };
  if (err.code) payload.code = err.code;
  if (err.field) payload.field = err.field;
  if (err.requiresConfirmation) {
    payload.requiresConfirmation = true;
    if (err.requiresAlternateWallet) payload.requiresAlternateWallet = true;
    if (err.balance !== undefined) payload.balance = err.balance;
    if (err.currentAmount !== undefined) payload.currentAmount = err.currentAmount;
    if (err.walletId !== undefined) payload.walletId = err.walletId;
    if (err.walletName !== undefined) payload.walletName = err.walletName;
    if (err.fromWalletId !== undefined) payload.fromWalletId = err.fromWalletId;
    if (err.fromWalletName !== undefined) payload.fromWalletName = err.fromWalletName;
    if (err.toWalletId !== undefined) payload.toWalletId = err.toWalletId;
    if (err.toWalletName !== undefined) payload.toWalletName = err.toWalletName;
    if (err.originalWalletId !== undefined) payload.originalWalletId = err.originalWalletId;
    if (err.originalWalletName !== undefined) payload.originalWalletName = err.originalWalletName;
  }
  if (err.linked) payload.linked = err.linked;
  res.status(status).json(payload);
}
