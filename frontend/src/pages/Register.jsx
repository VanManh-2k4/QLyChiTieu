import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import api from '../services/api.js';
import { AuthLayout } from '../layouts/AuthLayout.jsx';
import { Button, Input } from '../components/ui/index.js';

export function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setNameError('');
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');

    let hasError = false;
    if (!name || name.trim().length < 2) {
      setNameError('Họ và tên phải có ít nhất 2 ký tự');
      hasError = true;
    }
    if (!email || !email.includes('@')) {
      setEmailError('Email không hợp lệ');
      hasError = true;
    }
    if (!password || password.length < 6) {
      setPasswordError('Mật khẩu phải có ít nhất 6 ký tự');
      hasError = true;
    }
    if (password !== confirmPassword) {
      setConfirmPasswordError('Mật khẩu xác nhận không khớp');
      hasError = true;
    }
    if (hasError) return;

    setLoading(true);
    try {
      await api.post('/auth/register', { name: name.trim(), email, password });
      navigate('/login', {
        state: { message: 'Đăng ký thành công! Vui lòng đăng nhập.' },
      });
    } catch (ex) {
      const message = ex.response?.data?.message || 'Đăng ký thất bại';
      const lower = message.toLowerCase();
      if (lower.includes('email') || lower.includes('đã được sử dụng')) {
        setEmailError(message);
      } else if (lower.includes('mật khẩu') || lower.includes('password')) {
        setPasswordError(message);
      } else if (lower.includes('tên') || lower.includes('name')) {
        setNameError(message);
      } else {
        setEmailError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Tạo tài khoản Spendify"
      subtitle="Bắt đầu kiểm soát tài chính cá nhân ngay hôm nay"
      footer={
        <>
          Đã có tài khoản?{' '}
          <Link
            to="/login"
            className="font-semibold text-indigo-400 transition hover:text-indigo-300"
          >
            Đăng nhập
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Họ và tên"
          type="text"
          leftIcon={User}
          placeholder="Nguyễn Văn A"
          value={name}
          error={nameError}
          minLength={2}
          required
          onChange={(e) => {
            setName(e.target.value);
            setNameError('');
          }}
        />

        <Input
          label="Email"
          type="email"
          leftIcon={Mail}
          placeholder="email@example.com"
          value={email}
          error={emailError}
          required
          onChange={(e) => {
            setEmail(e.target.value);
            setEmailError('');
          }}
        />

        <Input
          label="Mật khẩu"
          type={showPassword ? 'text' : 'password'}
          leftIcon={Lock}
          placeholder="Ít nhất 6 ký tự"
          value={password}
          error={passwordError}
          minLength={6}
          required
          onChange={(e) => {
            setPassword(e.target.value);
            setPasswordError('');
            setConfirmPasswordError('');
          }}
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

        <Input
          label="Xác nhận mật khẩu"
          type={showConfirmPassword ? 'text' : 'password'}
          leftIcon={Lock}
          placeholder="Nhập lại mật khẩu"
          value={confirmPassword}
          error={confirmPasswordError}
          minLength={6}
          required
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            setConfirmPasswordError('');
          }}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="rounded-lg p-1 text-slate-400 transition hover:text-white"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          }
        />

        <Button type="submit" loading={loading} fullWidth size="lg">
          {loading ? 'Đang xử lý…' : 'Đăng ký'}
        </Button>
      </form>
    </AuthLayout>
  );
}
