import { emitToUser } from '../utils/realtime.js';

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const DOMAIN_MAP = [
  {
    prefix: '/api/transactions',
    domains: [
      'transactions',
      'wallets',
      'budgets',
      'dashboard',
      'history',
      'reports',
      'notifications',
    ],
  },
  {
    prefix: '/api/wallets',
    domains: ['wallets', 'dashboard', 'budgets', 'savings', 'goals', 'history', 'transactions'],
  },
  {
    prefix: '/api/budgets',
    domains: ['budgets', 'dashboard', 'transactions', 'reports', 'history', 'notifications'],
  },
  {
    prefix: '/api/categories',
    domains: ['categories', 'transactions', 'budgets', 'dashboard', 'reports', 'history'],
  },
  {
    prefix: '/api/savings',
    domains: ['savings', 'wallets', 'dashboard', 'history', 'reports'],
  },
  {
    prefix: '/api/goals',
    domains: ['goals', 'savings', 'wallets', 'dashboard', 'history', 'reports', 'notifications'],
  },
  {
    prefix: '/api/notifications',
    domains: ['notifications'],
  },
  {
    prefix: '/api/auth/profile',
    domains: ['auth', 'profile'],
  },
];

function resolveDomains(url) {
  const cleanUrl = (url || '').split('?')[0];
  for (const entry of DOMAIN_MAP) {
    if (cleanUrl.startsWith(entry.prefix)) {
      return entry.domains;
    }
  }
  return [];
}

/**
 * Automatically broadcasts domain change events via SSE whenever an authenticated
 * mutation request (POST/PUT/PATCH/DELETE) succeeds.
 */
export function realtimeMutationMiddleware(req, res, next) {
  if (!MUTATION_METHODS.has(req.method)) {
    return next();
  }

  const domains = resolveDomains(req.originalUrl || req.url);
  if (domains.length === 0) {
    return next();
  }

  res.on('finish', () => {
    if (req.user?.id && res.statusCode >= 200 && res.statusCode < 300) {
      emitToUser(req.user.id, {
        type: 'mutation',
        method: req.method,
        path: (req.originalUrl || req.url).split('?')[0],
        domains,
      });
    }
  });

  return next();
}
