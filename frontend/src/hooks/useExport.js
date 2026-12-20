
import { useState, useCallback } from 'react';
import { fetchExportData, buildExportParams } from '../services/export/export.service.js';
import { generateCsv, downloadCsv } from '../services/export/csv.export.js';
import { generateJson, downloadJson, generateBackupJson, generateBackupFilename } from '../services/export/json.export.js';
import { generateExcel, downloadExcel } from '../services/export/excel.export.js';
import { generateFilename } from '../services/export/export.utils.js';

function validateFilters(filters) {
  if (!filters || typeof filters !== 'object') {
    throw new Error('Bộ lọc không hợp lệ');
  }

  const validModes = ['all', 'day', 'month', 'year'];
  if (!validModes.includes(filters.mode)) {
    throw new Error('Chế độ bộ lọc không hợp lệ');
  }

  if (filters.mode === 'day' && !filters.day) {
    throw new Error('Vui lòng chọn ngày');
  }

  if (filters.mode === 'month' && (!filters.month || !filters.year)) {
    throw new Error('Vui lòng chọn tháng và năm');
  }

  if (filters.mode === 'year' && !filters.year) {
    throw new Error('Vui lòng chọn năm');
  }

  if (filters.day) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(filters.day)) {
      throw new Error('Định dạng ngày không hợp lệ (YYYY-MM-DD)');
    }
  }

  const monthNum = Number(filters.month);
  if (filters.month && (isNaN(monthNum) || monthNum < 1 || monthNum > 12)) {
    throw new Error('Tháng phải từ 1 đến 12');
  }

  const yearNum = Number(filters.year);
  if (filters.year && (isNaN(yearNum) || yearNum < 2000 || yearNum > 2100)) {
    throw new Error('Năm phải từ 2000 đến 2100');
  }
}

export default function useExport({ onSuccess, onError, onStart, onComplete } = {}) {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState(null);

  const exportData = useCallback(async (format, filters, filename) => {
    setIsExporting(true);
    setError(null);

    try {
      validateFilters(filters);

      console.log("USEEXPORT - FILTERS:", filters);

      if (onStart) {
        onStart(format);
      }

      const params = buildExportParams(filters);

      const data = await fetchExportData(params);

      let finalFilename;
      switch (format) {
        case 'csv':
          const csvContent = generateCsv(data);
          finalFilename = filename || generateFilename('csv', data.range);
          downloadCsv(csvContent, finalFilename);
          break;

        case 'json':
          const jsonContent = generateJson(data);
          finalFilename = filename || generateFilename('json', data.range);
          downloadJson(jsonContent, finalFilename);
          break;

        case 'excel':
          const blob = await generateExcel(data);
          downloadExcel(blob, data.range);
          finalFilename = filename;
          break;

        case 'backup':
          const backupContent = generateBackupJson(data, filters);
          finalFilename = filename || generateBackupFilename();
          downloadJson(backupContent, finalFilename);
          break;

        default:
          throw new Error(`Định dạng export không hợp lệ: ${format}`);
      }

      if (onSuccess) {
        onSuccess(format, finalFilename);
      }

      if (onComplete) {
        onComplete(format, true);
      }

    } catch (err) {
      let errorMessage = err.message || `Không thể xuất ${format}`;
      
      if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.response?.data?.error) {
        errorMessage = err.response.data.error;
      } else if (err.response?.data?.details) {
        errorMessage = Array.isArray(err.response.data.details) 
          ? err.response.data.details.join(', ')
          : err.response.data.details;
      }
      
      setError(errorMessage);
      console.error(`${format.toUpperCase()} Export Error:`, err);

      if (onError) {
        onError(format, errorMessage);
      }

      if (onComplete) {
        onComplete(format, false);
      }

      throw err;
    } finally {
      setIsExporting(false);
    }
  }, [onSuccess, onError, onStart, onComplete]);

  const exportCsv = useCallback(async (filters, filename) => {
    await exportData('csv', filters, filename);
  }, [exportData]);

  const exportJson = useCallback(async (filters, filename) => {
    await exportData('json', filters, filename);
  }, [exportData]);

  const exportExcel = useCallback(async (filters, filename) => {
    await exportData('excel', filters, filename);
  }, [exportData]);

  const exportBackup = useCallback(async (filters, filename) => {
    await exportData('backup', filters, filename);
  }, [exportData]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const reset = useCallback(() => {
    setError(null);
    setIsExporting(false);
  }, []);

  return {
    isExporting,
    error,
    exportCsv,
    exportJson,
    exportExcel,
    exportBackup,
    exportData,
    clearError,
    reset,
  };
}
