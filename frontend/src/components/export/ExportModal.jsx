import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import ExportFilters from './ExportFilters.jsx';
import { Button, Modal } from '../ui/index.js';

function areFiltersValid(filters) {
  if (!filters || typeof filters !== 'object') return false;
  const validModes = ['all', 'day', 'month', 'year'];
  if (!validModes.includes(filters.mode)) return false;
  if (filters.mode === 'day' && !filters.day) return false;
  if (filters.mode === 'month' && (!filters.month || !filters.year)) return false;
  if (filters.mode === 'year' && !filters.year) return false;
  if (filters.day && !/^\d{4}-\d{2}-\d{2}$/.test(filters.day)) return false;
  if (filters.month && (filters.month < 1 || filters.month > 12)) return false;
  if (filters.year && (filters.year < 2000 || filters.year > 2100)) return false;
  return true;
}

const EXPORT_FORMATS = [
  { id: 'csv', name: 'CSV', icon: FileText, description: 'UTF-8, tương thích Excel' },
  { id: 'excel', name: 'Excel', icon: FileSpreadsheet, description: 'Định dạng .xlsx' },
  { id: 'backup', name: 'Backup', icon: FileJson, description: 'JSON để khôi phục' },
];

export default function ExportModal({
  isOpen,
  onClose,
  isExporting,
  onExportCsv,
  onExportExcel,
  onExportBackup,
  filters,
  onFilterChange,
  error,
  hasData = true,
  initialFormat = 'csv',
}) {
  const [selectedFormat, setSelectedFormat] = useState(initialFormat || 'csv');

  useEffect(() => {
    if (isOpen && initialFormat) {
      setSelectedFormat(initialFormat);
    }
  }, [isOpen, initialFormat]);

  const isFiltersValid = areFiltersValid(filters);
  const canExport = !isExporting && isFiltersValid && hasData;

  const handleExport = () => {
    switch (selectedFormat) {
      case 'csv':
        onExportCsv();
        break;
      case 'excel':
        onExportExcel();
        break;
      case 'backup':
        onExportBackup();
        break;
      default:
        break;
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={isExporting ? undefined : onClose}
      title="Xuất dữ liệu"
      description="Chọn định dạng và phạm vi thời gian để tải xuống."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isExporting}>
            Hủy
          </Button>
          <Button
            onClick={handleExport}
            loading={isExporting}
            disabled={!canExport}
            leftIcon={Download}
          >
            {isExporting ? 'Đang xuất...' : 'Xuất dữ liệu'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {error && (
          <div
            className="flex items-start gap-3 rounded-xl border p-3.5 text-sm"
            style={{
              backgroundColor: 'var(--app-danger-soft)',
              borderColor: 'var(--app-danger-border)',
              color: 'var(--app-danger-text)',
            }}
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="mb-2.5 block text-sm font-semibold text-app-text">
            Chọn định dạng xuất
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            {EXPORT_FORMATS.map((format) => {
              const Icon = format.icon;
              const isSelected = selectedFormat === format.id;
              return (
                <button
                  key={format.id}
                  type="button"
                  onClick={() => setSelectedFormat(format.id)}
                  disabled={isExporting}
                  className="relative flex flex-col items-start rounded-2xl border p-4 text-left transition-all ds-focus-ring"
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'var(--app-primary-soft)',
                          borderColor: 'var(--app-primary)',
                        }
                      : {
                          backgroundColor: 'var(--app-surface)',
                          borderColor: 'var(--app-border)',
                        }
                  }
                >
                  {isSelected && (
                    <CheckCircle className="absolute right-3 top-3 h-4 w-4 text-app-primary" />
                  )}
                  <div
                    className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl"
                    style={
                      isSelected
                        ? {
                            backgroundImage: 'var(--app-gradient-primary)',
                            color: '#ffffff',
                          }
                        : {
                            backgroundColor: 'var(--app-surface-soft)',
                            color: 'var(--app-text-muted)',
                          }
                    }
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-bold text-app-text">{format.name}</p>
                  <p className="mt-0.5 text-xs text-app-muted">{format.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <ExportFilters
          filters={filters}
          onChange={onFilterChange}
          disabled={isExporting}
        />

        {!hasData && (
          <div className="rounded-xl border border-dashed border-app-border bg-app-soft/50 p-6 text-center text-sm text-app-muted">
            Không có dữ liệu phù hợp trong phạm vi thời gian đã chọn.
          </div>
        )}
      </div>
    </Modal>
  );
}
