import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  Info,
  Landmark,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  Receipt,
  SlidersHorizontal,
  Target,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { AccountMenu } from '../components/AccountMenu.jsx';
import { NotificationBell } from '../components/NotificationBell.jsx';
import { Tooltip } from '../components/ui/Tooltip.jsx';
import { MOTION_EASE, MOTION_SPRING } from '../components/ui/Motion.jsx';
import { usePointerGlow } from '../hooks/usePointerGlow.js';
import { useRealtimeStatus } from '../hooks/useRealtime.jsx';
import { cn } from '../utils/cn.js';

const SIDEBAR_STORAGE_KEY = 'sidebar_collapsed';

const NAV_GROUPS = [
  {
    label: 'Tổng quan',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: 'Quản lý tài chính',
    items: [
      { to: '/transactions', label: 'Giao dịch', icon: Receipt },
      { to: '/wallets', label: 'Ví của bạn', icon: Wallet },
      { to: '/budget', label: 'Ngân sách', icon: Target },
      { to: '/savings', label: 'Tiết kiệm', icon: PiggyBank },
    ],
  },
  {
    label: 'Phân tích & Hệ thống',
    items: [
      { to: '/reports', label: 'Phân tích', icon: BarChart3 },
      { to: '/notifications', label: 'Thông báo', icon: Bell },
      { to: '/menu-tools', label: 'Menu thao tác', icon: SlidersHorizontal },
    ],
  },
];

const ROUTE_META = {
  '/': {
    title: 'Bảng điều khiển',
    subtitle: 'Tổng quan dòng tiền, số dư và ngân sách',
    icon: LayoutDashboard,
  },
  '/transactions': {
    title: 'Giao dịch',
    subtitle: 'Theo dõi thu chi hằng ngày theo lịch và danh sách',
    icon: Receipt,
  },
  '/wallets': {
    title: 'Ví của bạn',
    subtitle: 'Quản lý nguồn tiền và số dư từng ví',
    icon: Wallet,
  },
  '/budget': {
    title: 'Ngân sách',
    subtitle: 'Kiểm soát hạn mức và gợi ý chi tiêu theo tháng',
    icon: Target,
  },
  '/savings': {
    title: 'Tiết kiệm & Mục tiêu',
    subtitle: 'Quản lý quỹ tiết kiệm và tiến độ mục tiêu tài chính',
    icon: PiggyBank,
  },
  '/reports': {
    title: 'Phân tích & Báo cáo',
    subtitle: 'Xu hướng, tổng kết tháng và gợi ý tối ưu chi tiêu',
    icon: BarChart3,
  },
  '/notifications': {
    title: 'Thông báo',
    subtitle: 'Cảnh báo ngân sách và cột mốc tiết kiệm',
    icon: Bell,
  },
  '/menu-tools': {
    title: 'Menu thao tác',
    subtitle: 'Danh mục, giao diện, lịch sử và xuất dữ liệu',
    icon: SlidersHorizontal,
  },
  '/profile': {
    title: 'Hồ sơ cá nhân',
    subtitle: 'Cập nhật thông tin tài khoản và bảo mật',
    icon: User,
  },
  '/about': {
    title: 'Giới thiệu',
    subtitle: 'Thông tin về hệ thống Spendify',
    icon: Info,
  },
};

function SidebarNavItem({ item, isActive, collapsed, isMobile, onNavigate }) {
  const Icon = item.icon;
  const { ref, pointerProps } = usePointerGlow({ disabled: isMobile });

  const linkNode = (
    <NavLink
      ref={ref}
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      {...pointerProps}
      className={cn(
        'ds-cursor-nav group relative flex items-center rounded-xl text-sm font-medium transition-colors duration-200',
        collapsed && !isMobile
          ? 'h-11 w-11 mx-auto justify-center'
          : 'h-11 gap-3 px-3.5',
        isActive
          ? 'text-white'
          : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-100'
      )}
    >
      {isActive && (
        <motion.span
          layoutId={isMobile ? 'mobile-sidebar-active' : 'desktop-sidebar-active'}
          transition={MOTION_SPRING}
          aria-hidden="true"
          className="absolute inset-0 rounded-xl shadow-ds-glow"
          style={{ backgroundImage: 'var(--app-gradient-primary)' }}
        />
      )}
      <Icon
        className={cn(
          'relative z-10 h-[19px] w-[19px] shrink-0 transition-transform duration-200',
          !isActive && 'group-hover:translate-x-0.5'
        )}
      />
      {(!collapsed || isMobile) && (
        <span className="relative z-10 truncate">{item.label}</span>
      )}
    </NavLink>
  );

  if (collapsed && !isMobile) {
    return (
      <Tooltip
        content={item.label}
        placement="right"
        className="flex w-full justify-center"
      >
        {linkNode}
      </Tooltip>
    );
  }

  return linkNode;
}

function SidebarContent({ collapsed, onToggleCollapse, onNavigate, isMobile = false }) {
  const location = useLocation();
  const { ref: sidebarGlowRef, pointerProps: sidebarPointerProps } = usePointerGlow({
    disabled: isMobile,
  });

  return (
    <div
      ref={sidebarGlowRef}
      {...sidebarPointerProps}
      className="relative flex h-full flex-col overflow-hidden bg-[#0b1120] text-slate-100"
    >
      {/* Real-time cursor spotlight inside sidebar */}
      {!isMobile && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: 'var(--glow-opacity, 0)',
            background:
              'radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(99, 102, 241, 0.16), transparent 72%)',
          }}
        />
      )}
      {/* Subtle ambient glow inside sidebar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full opacity-25 blur-3xl"
        style={{ backgroundImage: 'var(--app-gradient-primary)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -right-12 h-48 w-48 rounded-full opacity-15 blur-3xl"
        style={{ backgroundImage: 'var(--app-gradient-savings)' }}
      />

      {/* Brand */}
      <div
        className={cn(
          'relative flex h-[72px] shrink-0 items-center border-b border-white/10',
          collapsed && !isMobile ? 'justify-center px-3' : 'justify-between px-5'
        )}
      >
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-3 group"
        >
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-ds-glow transition-transform duration-200 group-hover:scale-105"
            style={{ backgroundImage: 'var(--app-gradient-primary)' }}
          >
            <Landmark className="h-5 w-5 text-white" />
          </div>
          {(!collapsed || isMobile) && (
            <motion.div
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
              className="min-w-0"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Fintech Suite
              </p>
              <p className="truncate text-base font-bold tracking-tight text-white">
                Spendify
              </p>
            </motion.div>
          )}
        </NavLink>

        {isMobile && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Đóng menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Điều hướng chính"
        className="relative flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-3 py-5 ds-scrollbar"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            {!collapsed || isMobile ? (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                {group.label}
              </p>
            ) : (
              <div className="mx-auto mb-2 h-px w-6 bg-white/10" aria-hidden="true" />
            )}

            {group.items.map((item) => {
              const isActive = item.end
                ? location.pathname === item.to
                : location.pathname === item.to ||
                  location.pathname.startsWith(`${item.to}/`);

              return (
                <SidebarNavItem
                  key={item.to}
                  item={item}
                  isActive={isActive}
                  collapsed={collapsed}
                  isMobile={isMobile}
                  onNavigate={onNavigate}
                />
              );
            })}
          </div>
        ))}
      </nav>

      {/* Sidebar Footer / Collapse Toggle */}
      {!isMobile && (
        <div className="relative shrink-0 border-t border-white/10 p-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
            className={cn(
              'flex h-10 w-full items-center rounded-xl border border-white/10 bg-white/[0.04] text-xs font-semibold text-slate-300 transition-all duration-200 hover:border-white/20 hover:bg-white/[0.08] hover:text-white',
              collapsed ? 'justify-center px-0' : 'justify-between px-3.5'
            )}
          >
            {!collapsed && <span>Thu gọn menu</span>}
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}

function GlobalPointerAura() {
  const auraRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return undefined;

    let rafId = null;
    let latestX = 0;
    let latestY = 0;

    const updateAura = () => {
      rafId = null;
      const el = auraRef.current;
      if (!el) return;
      el.style.setProperty('--aura-x', `${latestX}px`);
      el.style.setProperty('--aura-y', `${latestY}px`);
      el.style.setProperty('--aura-opacity', '0.75');
    };

    const handleMove = (e) => {
      if (e.pointerType === 'touch') return;
      latestX = e.clientX;
      latestY = e.clientY;
      if (!rafId) rafId = requestAnimationFrame(updateAura);
    };

    const handleLeave = () => {
      if (auraRef.current) {
        auraRef.current.style.setProperty('--aura-opacity', '0');
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return <div ref={auraRef} aria-hidden="true" className="ds-cursor-aura" />;
}

export function MainLayout() {
  const location = useLocation();
  const { connected: realtimeConnected } = useRealtimeStatus();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Auto-close mobile drawer whenever route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMobileMenuOpen]);

  const currentMeta = ROUTE_META[location.pathname] || ROUTE_META['/'];
  const PageIcon = currentMeta.icon;

  return (
    <div data-ds="" className="relative min-h-screen ds-mesh-bg text-app-text">
      <GlobalPointerAura />
      {/* Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: isCollapsed ? 80 : 264 }}
        transition={{ duration: 0.28, ease: MOTION_EASE }}
        className="fixed inset-y-0 left-0 z-40 hidden border-r border-white/10 shadow-ds-lg lg:block"
      >
        <SidebarContent
          collapsed={isCollapsed}
          onToggleCollapse={toggleCollapse}
        />
      </motion.aside>

      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: MOTION_EASE }}
              className="fixed inset-y-0 left-0 w-[272px] max-w-[85vw] shadow-2xl"
            >
              <SidebarContent
                collapsed={false}
                isMobile
                onNavigate={() => setIsMobileMenuOpen(false)}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div
        className={cn(
          'flex min-h-screen flex-col transition-[padding-left] duration-300 ease-ds-spring',
          isCollapsed ? 'lg:pl-[80px]' : 'lg:pl-[264px]'
        )}
      >
        {/* Sticky Glass Header */}
        <header className="sticky top-0 z-30 h-[72px] shrink-0 border-b border-app-border ds-glass">
          <div className="mx-auto flex h-full w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Mở menu điều hướng"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-app-border bg-app-surface/70 text-app-text transition-colors hover:bg-app-soft lg:hidden ds-focus-ring"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div
                className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border sm:flex"
                style={{
                  backgroundColor: 'var(--app-primary-soft)',
                  borderColor: 'var(--app-primary-border)',
                  color: 'var(--app-primary)',
                }}
              >
                <PageIcon className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <h2 className="truncate text-base font-bold tracking-tight text-app-text sm:text-lg">
                  {currentMeta.title}
                </h2>
                <p className="hidden truncate text-xs text-app-muted sm:block">
                  {currentMeta.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div
                title={
                  realtimeConnected
                    ? 'Đang đồng bộ thời gian thực'
                    : 'Đang kết nối lại thời gian thực'
                }
                className="hidden items-center gap-1.5 rounded-full border border-app-border bg-app-surface/70 px-2.5 py-1 text-[11px] font-semibold text-app-muted sm:inline-flex"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    realtimeConnected
                      ? 'bg-emerald-500 animate-pulse'
                      : 'bg-amber-400'
                  }`}
                />
                <span>{realtimeConnected ? 'Live' : 'Sync'}</span>
              </div>
              <NotificationBell />
              <div className="hidden h-6 w-px bg-app-border sm:block" aria-hidden="true" />
              <AccountMenu />
            </div>
          </div>
        </header>

        {/* Page Content with Fade + Slide transition */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: MOTION_EASE }}
              className="space-y-6"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
