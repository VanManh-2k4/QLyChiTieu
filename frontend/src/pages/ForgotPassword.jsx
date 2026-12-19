import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import api from '../services/api.js';
import { AuthLayout } from '../layouts/AuthLayout.jsx';
import { Button, Input } from '../components/ui/index.js';

export function ForgotPassword() {
  const emailRef = useRef(null);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [devToken, setDevToken] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setEmailError('');
    setSuccess(false);
    setDevToken('');

    if (!email || !email.includes('@')) {
      setEmailError('Email không hợp lệ');
      emailRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSuccess(true);
      if (data.devResetToken) {
        setDevToken(data.devResetToken);
      }
    } catch (ex) {
      setEmailError(ex.response?.data?.message || 'Gửi yêu cầu thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Quên mật khẩu?"
      subtitle="Nhập email của bạn để nhận hướng dẫn đặt lại mật khẩu"
      topSlot={
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại đăng nhập
        </Link>
      }
      footer={
        <>
          Nhớ lại mật khẩu?{' '}
          <Link
            to="/login"
            className="font-semibold text-indigo-400 transition hover:text-indigo-300"
          >
            Đăng nhập
          </Link>
        </>
      }
    >
      {success ? (
        <div className="space-y-4">
          <div
            className="flex items-start gap-3 rounded-xl border p-4 text-sm"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              borderColor: 'rgba(52, 211, 153, 0.35)',
              color: '#6ee7b7',
            }}
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <p>Đã gửi yêu cầu đặt lại mật khẩu. Vui lòng kiểm tra hộp thư của bạn.</p>
          </div>

          {devToken && (
            <div
              className="rounded-xl border p-4"
              style={{
                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                borderColor: 'rgba(251, 191, 36, 0.35)',
              }}
            >
              <p className="mb-2 text-xs font-semibold text-amber-300">
                Development Mode - Reset Token:
              </p>
              <code className="block break-all rounded-lg bg-slate-950/60 px-3 py-2 text-xs text-amber-200">
                {devToken}
              </code>
              <p className="mt-2 text-xs text-amber-200/80">
                Token sẽ tự động điền khi chuyển sang trang Đặt lại mật khẩu.
              </p>
            </div>
          )}

          <Link to="/reset-password" state={{ token: devToken }} className="block">
            <Button fullWidth size="lg">
              Đặt lại mật khẩu
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Input
            ref={emailRef}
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

          <Button type="submit" loading={loading} fullWidth size="lg">
            {loading ? 'Đang xử lý…' : 'Gửi yêu cầu'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
