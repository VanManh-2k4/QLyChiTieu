import { useNavigate } from 'react-router-dom';
import { ChevronDown, Info, LogOut, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { Dropdown, DropdownDivider, DropdownItem } from './ui/Dropdown.jsx';

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #6366f1, #8b5cf6)',
  'linear-gradient(135deg, #8b5cf6, #d946ef)',
  'linear-gradient(135deg, #ec4899, #f43f5e)',
  'linear-gradient(135deg, #f97316, #ea580c)',
  'linear-gradient(135deg, #10b981, #0d9488)',
  'linear-gradient(135deg, #0ea5e9, #6366f1)',
  'linear-gradient(135deg, #14b8a6, #0284c7)',
  'linear-gradient(135deg, #3b82f6, #7c3aed)',
];

function getInitials(name) {
  if (!name) return 'U';
  return name
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getAvatarGradient(name) {
  if (!name) return AVATAR_GRADIENTS[0];
  return AVATAR_GRADIENTS[name.charCodeAt(0) % AVATAR_GRADIENTS.length];
}

export function AccountMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleNavigate = (path, close) => {
    close();
    navigate(path);
  };

  const handleLogout = (close) => {
    close();
    logout();
    navigate('/login');
  };

  return (
    <Dropdown
      align="right"
      widthClassName="w-64"
      trigger={({ open }) => (
        <button
          type="button"
          data-ds=""
          className="group flex items-center gap-2.5 rounded-2xl border border-transparent p-1.5 pr-2.5 transition-all duration-200 hover:border-app-border hover:bg-app-soft/80 ds-focus-ring"
        >
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user.name || 'Avatar'}
              className="h-9 w-9 shrink-0 rounded-xl object-cover ring-2 ring-app-border transition-transform duration-200 group-hover:scale-105"
            />
          ) : (
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-ds-sm transition-transform duration-200 group-hover:scale-105"
              style={{ backgroundImage: getAvatarGradient(user?.name) }}
            >
              {getInitials(user?.name)}
            </div>
          )}
          <div className="hidden min-w-0 max-w-[140px] text-left md:block">
            <p className="truncate text-sm font-semibold leading-tight text-app-text">
              {user?.name || 'Người dùng'}
            </p>
            <p className="truncate text-[11px] leading-tight text-app-muted mt-0.5">
              {user?.email || ''}
            </p>
          </div>
          <ChevronDown
            className={`hidden h-4 w-4 shrink-0 text-app-muted transition-transform duration-200 md:block ${
              open ? 'rotate-180 text-app-text' : ''
            }`}
          />
        </button>
      )}
    >
      {({ close }) => (
        <>
          <div className="mb-1 rounded-xl bg-app-soft/75 px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-app-text">
              {user?.name || 'Người dùng'}
            </p>
            <p className="truncate text-xs text-app-muted mt-0.5">
              {user?.email || ''}
            </p>
          </div>

          <DropdownItem icon={User} onClick={() => handleNavigate('/profile', close)}>
            Hồ sơ cá nhân
          </DropdownItem>
          <DropdownItem icon={Info} onClick={() => handleNavigate('/about', close)}>
            Giới thiệu hệ thống
          </DropdownItem>

          <DropdownDivider />

          <DropdownItem
            icon={LogOut}
            variant="danger"
            onClick={() => handleLogout(close)}
          >
            Đăng xuất
          </DropdownItem>
        </>
      )}
    </Dropdown>
  );
}
