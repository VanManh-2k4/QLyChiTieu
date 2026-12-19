import { useNavigate } from 'react-router-dom';
import { Landmark, PieChart, Shield, TrendingUp, Wallet, Zap } from 'lucide-react';
import { Badge, Button, Card, CardHeader, CardTitle, PageHeader } from '../components/ui/index.js';

export function About() {
  const navigate = useNavigate();

  const features = [
    {
      icon: Wallet,
      title: 'Quản lý ví',
      desc: 'Theo dõi số dư của nhiều ví tiền mặt và ngân hàng cùng lúc.',
      colorVar: 'var(--app-primary)',
      bgVar: 'var(--app-primary-soft)',
      borderVar: 'var(--app-primary-border)',
    },
    {
      icon: TrendingUp,
      title: 'Giao dịch thông minh',
      desc: 'Ghi nhận thu nhập và chi tiêu theo danh mục, lịch tháng trực quan.',
      colorVar: 'var(--app-income)',
      bgVar: 'var(--app-income-soft)',
      borderVar: 'var(--app-income-border)',
    },
    {
      icon: PieChart,
      title: 'Ngân sách & Mục tiêu',
      desc: 'Cảnh báo vượt hạn mức và tính toán tốc độ tiết kiệm hằng ngày.',
      colorVar: 'var(--app-savings)',
      bgVar: 'var(--app-savings-soft)',
      borderVar: 'var(--app-savings-border)',
    },
    {
      icon: Zap,
      title: 'Báo cáo trực quan',
      desc: 'Phân tích xu hướng, sức khỏe tài chính và gợi ý tối ưu chi tiêu.',
      colorVar: 'var(--app-warning)',
      bgVar: 'var(--app-warning-soft)',
      borderVar: 'var(--app-warning-border)',
    },
  ];

  const steps = [
    { title: 'Tạo ví', desc: 'Thêm các ví tiền mặt, tài khoản ngân hàng hoặc ví điện tử của bạn.' },
    { title: 'Thiết lập danh mục', desc: 'Tùy chỉnh các danh mục thu nhập và chi tiêu theo thói quen.' },
    { title: 'Thiết lập ngân sách', desc: 'Đặt hạn mức chi tiêu hàng tháng cho từng danh mục.' },
    { title: 'Ghi nhận giao dịch', desc: 'Thêm thu chi hằng ngày để cập nhật số dư theo thời gian thực.' },
    { title: 'Theo dõi báo cáo', desc: 'Xem phân tích xu hướng, cảnh báo ngân sách và xuất dữ liệu.' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hệ thống"
        title="Giới thiệu Spendify"
        description="Nền tảng quản lý tài chính cá nhân thông minh, trực quan và bảo mật."
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
            ← Quay lại
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card variant="glass">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ds-bg-primary-gradient text-white shadow-ds-glow">
                <Landmark className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-section-title text-app-text">Tổng quan hệ thống</h2>
                <p className="text-xs text-app-muted">Kiểm soát tài chính cá nhân toàn diện</p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-app-text-secondary">
              <strong className="text-app-text">Spendify</strong> giúp bạn theo dõi thu nhập,
              chi tiêu, quản lý nhiều ví, kiểm soát ngân sách theo danh mục, tích lũy quỹ
              tiết kiệm và phân tích xu hướng tài chính cá nhân một cách khoa học.
            </p>
          </Card>

          <Card variant="glass">
            <CardHeader bordered>
              <CardTitle>Tính năng chính</CardTitle>
            </CardHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              {features.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    className="flex items-start gap-3 rounded-2xl border border-app-border bg-app-soft/60 p-4"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: f.bgVar,
                        borderColor: f.borderVar,
                        color: f.colorVar,
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-app-text">{f.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-app-muted">{f.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card variant="glass">
            <CardHeader bordered>
              <CardTitle>Hướng dẫn sử dụng cơ bản</CardTitle>
            </CardHeader>
            <div className="space-y-3">
              {steps.map((s, idx) => (
                <div key={s.title} className="flex items-start gap-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full ds-bg-primary-gradient text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-app-text">{s.title}</h3>
                    <p className="text-xs text-app-muted">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card variant="gradient" className="text-white">
            <h2 className="text-base font-bold">Mẹo nhanh</h2>
            <ul className="mt-3 space-y-2 text-xs text-white/90">
              <li>• Ghi nhận giao dịch ngay khi phát sinh để số liệu luôn chính xác.</li>
              <li>• Đặt ngân sách hợp lý cho từng danh mục chi tiêu cố định.</li>
              <li>• Theo dõi tab Phân tích cuối mỗi tháng để tối ưu tiết kiệm.</li>
              <li>• Sao lưu dữ liệu định kỳ bằng Backup JSON trong Menu thao tác.</li>
            </ul>
          </Card>

          <Card variant="glass">
            <div className="mb-3 flex items-center gap-2.5">
              <Shield className="h-5 w-5 text-app-income" />
              <h2 className="text-section-title text-app-text">Bảo mật</h2>
            </div>
            <ul className="space-y-2 text-xs text-app-muted">
              <li>• Mật khẩu được mã hóa an toàn bằng bcrypt.</li>
              <li>• Xác thực phiên làm việc bằng JWT token.</li>
              <li>• Dữ liệu phân tách độc lập theo từng tài khoản.</li>
            </ul>
          </Card>

          <Card variant="glass">
            <div className="flex items-center justify-between">
              <h2 className="text-section-title text-app-text">Phiên bản</h2>
              <Badge variant="primary" size="sm">
                v1.0.0
              </Badge>
            </div>
            <p className="mt-2 text-xs text-app-muted">
              Spendify — Quản lý chi tiêu cá nhân thông minh.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
