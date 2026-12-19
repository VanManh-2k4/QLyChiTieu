import { BarChart3, Clock, Database, FileJson, FileSpreadsheet, FileText } from 'lucide-react';
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle } from '../ui/index.js';

export function DataExportTab({
  exportError,
  clearExportError,
  isExporting,
  onOpenExportModal,
}) {
  const formats = [
    {
      id: 'csv',
      title: 'CSV (.csv)',
      badge: 'UTF-8',
      desc: 'Mở tốt bằng Excel & Google Sheets, kèm tóm tắt và bảng giao dịch.',
      icon: FileText,
      colorVar: 'var(--app-income)',
      bgVar: 'var(--app-income-soft)',
      borderVar: 'var(--app-income-border)',
    },
    {
      id: 'excel',
      title: 'Excel (.xlsx)',
      badge: 'Chuyên nghiệp',
      desc: 'Bảng tính định dạng chuẩn, tự căn chỉnh cột và bộ lọc dữ liệu.',
      icon: FileSpreadsheet,
      colorVar: 'var(--app-savings)',
      bgVar: 'var(--app-savings-soft)',
      borderVar: 'var(--app-savings-border)',
    },
    {
      id: 'backup',
      title: 'Backup (.json)',
      badge: 'Sao lưu',
      desc: 'Xuất toàn bộ dữ liệu phân tích và giao dịch để lưu trữ dự phòng.',
      icon: FileJson,
      colorVar: 'var(--app-primary)',
      bgVar: 'var(--app-primary-soft)',
      borderVar: 'var(--app-primary-border)',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-section-title text-app-text">Quản lý & Xuất dữ liệu</h2>
        <p className="mt-1 text-sm text-app-muted">
          Xuất báo cáo tài chính hoặc sao lưu dữ liệu giao dịch theo phạm vi thời gian tùy chọn.
        </p>
      </div>

      {exportError && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--app-warning-soft)',
            borderColor: 'var(--app-warning-border)',
            color: 'var(--app-warning-text)',
          }}
        >
          <span>{exportError}</span>
          <Button variant="ghost" size="sm" onClick={clearExportError}>
            Đóng
          </Button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {formats.map((f) => {
          const Icon = f.icon;
          return (
            <Card
              key={f.id}
              variant="glass"
              hoverable
              onClick={() => !isExporting && onOpenExportModal(f.id)}
              className="flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: f.bgVar,
                      borderColor: f.borderVar,
                      color: f.colorVar,
                    }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <Badge variant="neutral" size="sm">
                    {f.badge}
                  </Badge>
                </div>
                <h3 className="mt-4 text-base font-bold text-app-text">{f.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-app-muted">{f.desc}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-app-border">
                <Button
                  variant="secondary"
                  size="sm"
                  fullWidth
                  disabled={isExporting}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenExportModal(f.id);
                  }}
                >
                  Xuất {f.title.split(' ')[0]}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Card variant="soft">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 text-app-muted" />
            <CardTitle className="text-sm">Lưu ý khi xuất dữ liệu</CardTitle>
          </div>
          <div className="flex items-center gap-2 text-xs text-app-muted">
            <Database className="h-3.5 w-3.5" />
            <BarChart3 className="h-3.5 w-3.5" />
          </div>
        </CardHeader>
        <CardDescription>
          Bạn có thể lọc dữ liệu theo toàn bộ thời gian, theo tháng hoặc theo năm trong hộp thoại xuất file.
        </CardDescription>
      </Card>
    </div>
  );
}
