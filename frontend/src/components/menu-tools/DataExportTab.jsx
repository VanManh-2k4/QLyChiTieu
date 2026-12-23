import { FileJson, FileSpreadsheet, FileText } from 'lucide-react';
import { Badge, Button, Card } from '../ui/index.js';

export function DataExportTab({
  isExporting,
  onOpenExportModal,
}) {
  const formats = [
    {
      id: 'csv',
      title: 'CSV (.csv)',
      badge: 'UTF-8',
      desc: 'Tương thích Excel & Google Sheets',
      icon: FileText,
      colorVar: 'var(--app-income)',
      bgVar: 'var(--app-income-soft)',
      borderVar: 'var(--app-income-border)',
    },
    {
      id: 'excel',
      title: 'Excel (.xlsx)',
      badge: 'Bảng tính',
      desc: 'Định dạng bảng tính .xlsx',
      icon: FileSpreadsheet,
      colorVar: 'var(--app-savings)',
      bgVar: 'var(--app-savings-soft)',
      borderVar: 'var(--app-savings-border)',
    },
    {
      id: 'backup',
      title: 'Backup (.json)',
      badge: 'Sao lưu',
      desc: 'Dữ liệu sao lưu .json',
      icon: FileJson,
      colorVar: 'var(--app-primary)',
      bgVar: 'var(--app-primary-soft)',
      borderVar: 'var(--app-primary-border)',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-section-title text-app-text">Xuất dữ liệu</h2>
      </div>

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
    </div>
  );
}
