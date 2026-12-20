

export function validateExportData(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Dữ liệu export không hợp lệ');
  }

  if (!data.analytics || typeof data.analytics !== 'object') {
    throw new Error('Dữ liệu analytics không hợp lệ');
  }

  const transactions = Array.isArray(data.transactions) 
    ? data.transactions 
    : (data.transactions?.rows || []);
  
  if (!Array.isArray(transactions)) {
    throw new Error('Dữ liệu giao dịch không hợp lệ');
  }

  if (!data.range || typeof data.range !== 'object') {
    throw new Error('Dữ liệu phạm vi không hợp lệ');
  }
}

export function formatVND(amount) {
  const num = Number(amount);
  if (isNaN(num)) return '0';
  return new Intl.NumberFormat('vi-VN').format(num);
}

export function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function getScopeLabel(range) {
  if (!range) return 'Tất cả';
  if (!range.dateFrom && !range.dateTo) return 'Tất cả';
  if (range.dateFrom === range.dateTo) return range.dateFrom;
  return `${range.dateFrom || ''} → ${range.dateTo || ''}`;
}

export function generateFilename(extension, range) {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10);
  
  let scope = 'all';
  if (range?.dateFrom && range?.dateTo) {
    if (range.dateFrom === range.dateTo) {
      scope = range.dateFrom;
    } else {
      scope = `${range.dateFrom}-${range.dateTo}`;
    }
  }
  
  const safeScope = scope.replace(/[^a-zA-Z0-9-]/g, '-');
  return `bao-cao-lychitieu-${safeScope}-${dateStr}.${extension}`;
}
