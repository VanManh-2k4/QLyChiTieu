import { Input, Select } from '../ui/index.js';
import {
  clampDateString,
  clampYearMonth,
  getCurrentMonth,
  getCurrentYear,
  getMaxMonthForYear,
  getTodayDateString,
} from '../../utils/dateLimit.js';

function validateFilters(filters) {
  if (!filters || typeof filters !== 'object') {
    return { valid: false, error: 'Bộ lọc không hợp lệ' };
  }

  const validModes = ['all', 'day', 'month', 'year'];
  if (!validModes.includes(filters.mode)) {
    return { valid: false, error: 'Phạm vi không hợp lệ' };
  }

  const today = getTodayDateString();
  const currentYear = getCurrentYear();
  const currentMonth = getCurrentMonth();

  if (filters.mode === 'day' && !filters.day) {
    return { valid: false, error: 'Vui lòng chọn ngày' };
  }

  if (filters.mode === 'month' && (!filters.month || !filters.year)) {
    return { valid: false, error: 'Vui lòng chọn tháng và năm' };
  }

  if (filters.mode === 'year' && !filters.year) {
    return { valid: false, error: 'Vui lòng chọn năm' };
  }

  if (filters.day && !/^\d{4}-\d{2}-\d{2}$/.test(filters.day)) {
    return { valid: false, error: 'Định dạng ngày không hợp lệ (YYYY-MM-DD)' };
  }

  if (filters.mode === 'day' && filters.day > today) {
    return { valid: false, error: 'Không thể chọn ngày trong tương lai' };
  }

  if (filters.month && (filters.month < 1 || filters.month > 12)) {
    return { valid: false, error: 'Tháng phải từ 1 đến 12' };
  }

  if (filters.year && (filters.year < 2000 || filters.year > currentYear)) {
    return { valid: false, error: `Năm phải từ 2000 đến ${currentYear}` };
  }

  if (
    filters.mode === 'month' &&
    Number(filters.year) === currentYear &&
    Number(filters.month) > currentMonth
  ) {
    return { valid: false, error: 'Không thể chọn tháng trong tương lai' };
  }

  return { valid: true, error: null };
}

export default function ExportFilters({ filters, onChange, disabled = false, error }) {
  const handleChange = (field, value) => {
    onChange({ ...filters, [field]: value });
  };

  const validation = validateFilters(filters);
  const hasError = error || !validation.valid;

  const currentYear = getCurrentYear();
  const currentMonth = getCurrentMonth();
  const currentDate = getTodayDateString();
  const selectedYear = filters.year || currentYear;
  const maxMonth = getMaxMonthForYear(selectedYear);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label="Phạm vi"
          value={filters.mode}
          onChange={(e) => handleChange('mode', e.target.value)}
          disabled={disabled}
        >
          <option value="all">Tất cả dữ liệu</option>
          <option value="day">Theo ngày</option>
          <option value="month">Theo tháng</option>
          <option value="year">Theo năm</option>
        </Select>

        {filters.mode === 'day' && (
          <Input
            label="Ngày"
            type="date"
            max={currentDate}
            value={filters.day || currentDate}
            onChange={(e) => handleChange('day', clampDateString(e.target.value))}
            disabled={disabled}
          />
        )}

        {filters.mode === 'month' && (
          <>
            <Select
              label="Tháng"
              value={filters.month || currentMonth}
              onChange={(e) => {
                const clamped = clampYearMonth(selectedYear, e.target.value);
                onChange({ ...filters, month: clamped.month });
              }}
              disabled={disabled}
            >
              {Array.from({ length: 12 }, (_, i) => {
                const m = i + 1;
                return (
                  <option key={m} value={m} disabled={m > maxMonth}>
                    Tháng {m}
                  </option>
                );
              })}
            </Select>
            <Input
              label="Năm"
              type="number"
              value={selectedYear}
              onChange={(e) => {
                const clamped = clampYearMonth(e.target.value, filters.month || currentMonth);
                onChange({ ...filters, year: clamped.year, month: clamped.month });
              }}
              disabled={disabled}
              min={2000}
              max={currentYear}
            />
          </>
        )}

        {filters.mode === 'year' && (
          <Input
            label="Năm"
            type="number"
            value={selectedYear}
            onChange={(e) => {
              const clamped = clampYearMonth(e.target.value, 1);
              handleChange('year', clamped.year);
            }}
            disabled={disabled}
            min={2000}
            max={currentYear}
          />
        )}
      </div>

      {hasError && (
        <div
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--app-danger-soft)',
            borderColor: 'var(--app-danger-border)',
            color: 'var(--app-danger-text)',
          }}
        >
          {error || validation.error}
        </div>
      )}

      {validation.valid && (
        <div className="rounded-xl border border-app-border bg-app-soft/70 px-4 py-3 text-sm text-app-muted">
          <span className="font-semibold text-app-text">Phạm vi export: </span>
          {filters.mode === 'all' && 'Tất cả dữ liệu'}
          {filters.mode === 'day' && `Ngày ${filters.day || currentDate}`}
          {filters.mode === 'month' &&
            `Tháng ${filters.month || currentMonth}/${filters.year || currentYear}`}
          {filters.mode === 'year' && `Năm ${filters.year || currentYear}`}
        </div>
      )}
    </div>
  );
}
