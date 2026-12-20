import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { AuthLayout } from '../layouts/AuthLayout.jsx';
import { Button, Input } from '../components/ui/index.js';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [location.state?.message]);

  useEffect(() => {
    if (passwordError && !emailError) {
      passwordRef.current?.focus();
    } else if (emailError && !passwordError) {
      emailRef.current?.focus();
    }
  }, [emailError, passwordError]);

  const submit = async (e) => {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data);
      navigate('/');
    } catch (ex) {
      const message = ex.response?.data?.message || 'Đăng nhập thất bại';
      const lower = message.toLowerCase();
      if (lower.includes('email') || lower.includes('tài khoản')) {
        setEmailError(message);
      } else if (lower.includes('mật khẩu') || lower.includes('password')) {
        setPasswordError(message);
      } else {
        setEmailError(message);
        setPasswordError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Đăng nhập Spendify"
      subtitle="Quản lý chi tiêu và ngân sách cá nhân"
      footer={
        <>
          Chưa có tài khoản?{' '}
          <Link
            to="/register"
            className="font-semibold text-indigo-400 transition hover:text-indigo-300"
          >
            Đăng ký ngay
          </Link>
        </>
      }
    >
      {successMessage && (
        <div
          className="mb-4 rounded-xl border px-3.5 py-2.5 text-center text-sm font-medium"
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.14)',
            borderColor: 'rgba(52, 211, 153, 0.35)',
            color: '#6ee7b7',
          }}
        >
          {successMessage}
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <Input
          ref={emailRef}
          label="Email"
          type="email"
          leftIcon={Mail}
          placeholder="email@example.com"
          value={email}
          error={emailError}
          onChange={(e) => {
            setEmail(e.target.value);
            setEmailError('');
          }}
          required
        />

        <Input
          ref={passwordRef}
          label="Mật khẩu"
          type={showPassword ? 'text' : 'password'}
          leftIcon={Lock}
          placeholder="••••••••"
          value={password}
          error={passwordError}
          onChange={(e) => {
            setPassword(e.target.value);
            setPasswordError('');
          }}
          required
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="rounded-lg p-1 text-slate-400 transition hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <div className="text-right">
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-indigo-400 transition hover:text-indigo-300"
          >
            Quên mật khẩu?
          </Link>
        </div>

        <Button type="submit" loading={loading} fullWidth size="lg">
          {loading ? 'Đang xử lý…' : 'Đăng nhập'}
        </Button>
      </form>
    </AuthLayout>
  );
}
