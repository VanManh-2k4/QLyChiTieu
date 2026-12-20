
import { validateExportData } from './export.utils.js';

export function generateJson(data) {
  try {
    validateExportData(data);

    const transactions = Array.isArray(data.transactions) 
      ? data.transactions 
      : (data.transactions?.rows || []);

    const exportData = {
      meta: {
        app: 'QLyChiTieu',
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        scope: data.range,
      },
      analytics: data.analytics,
      transactions: transactions,
    };

    return JSON.stringify(exportData, null, 2);
  } catch (error) {
    throw new Error(`Không thể tạo JSON: ${error.message}`);
  }
}

export function generateBackupJson(data, filters) {
  try {
    validateExportData(data);

    const transactions = Array.isArray(data.transactions) 
      ? data.transactions 
      : (data.transactions?.rows || []);

    const backupData = {
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      filters: {
        mode: filters.mode,
        ...(filters.day && { day: filters.day }),
        ...(filters.month && { month: filters.month }),
        ...(filters.year && { year: filters.year }),
      },
      data: {
        analytics: data.analytics,
        transactions: transactions,
        range: data.range,
      },
    };

    return JSON.stringify(backupData, null, 2);
  } catch (error) {
    throw new Error(`Không thể tạo backup JSON: ${error.message}`);
  }
}

export function downloadJson(content, filename = 'bao-cao-lychitieu.json') {
  try {
    if (!content || typeof content !== 'string') {
      throw new Error('Nội dung JSON không hợp lệ');
    }

    const blob = new Blob([content], { type: 'application/json;charset=utf-8;' });
    
    if (blob.size === 0) {
      throw new Error('File JSON trống');
    }

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    }, 100);
  } catch (error) {
    throw new Error(`Không thể tải JSON: ${error.message}`);
  }
}

export function generateBackupFilename() {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10);
  const timeStr = date.toTimeString().slice(0, 8).replace(/:/g, '-');
  return `backup-lychitieu-${dateStr}-${timeStr}.json`;
}
