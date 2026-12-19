import { useEffect, useMemo, useState } from 'react';
import { Database, History, ListTree, Palette } from 'lucide-react';
import api from '../services/api.js';
import { useConfirm } from '../hooks/useConfirm.jsx';
import { useRealtime } from '../hooks/useRealtime.jsx';
import { applyTheme, getStoredThemeId } from '../utils/theme.js';
import useExport from '../hooks/useExport.js';
import ExportModal from '../components/export/ExportModal.jsx';
import { ToastContainer, useToast } from '../components/Toast.jsx';
import { Card, PageHeader, Tabs } from '../components/ui/index.js';
import { CategoriesTab } from '../components/menu-tools/CategoriesTab.jsx';
import { ThemeTab } from '../components/menu-tools/ThemeTab.jsx';
import { HistoryTab } from '../components/menu-tools/HistoryTab.jsx';
import { DataExportTab } from '../components/menu-tools/DataExportTab.jsx';

const MENU_TABS = [
  { value: 'categories', label: 'Danh mục', icon: ListTree },
  { value: 'theme', label: 'Giao diện', icon: Palette },
  { value: 'history', label: 'Lịch sử', icon: History },
  { value: 'data', label: 'Dữ liệu', icon: Database },
];

export function MenuTools() {
  const { confirm, confirmModal } = useConfirm();
  const { toasts, showSuccess, showError, removeToast } = useToast();
  const {
    isExporting,
    error: exportError,
    exportCsv,
    exportExcel,
    exportBackup,
    clearError: clearExportError,
  } = useExport({
    onSuccess: (format, filename) => {
      showSuccess(`Đã xuất ${format} thành công${filename ? `: ${filename}` : ''}`);
    },
    onError: (format, errorMessage) => {
      showError(`Không thể xuất ${format}: ${errorMessage}`);
    },
  });

  const [activeTab, setActiveTab] = useState('categories');
  const [categories, setCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryType, setNewCategoryType] = useState('expense');
  const [editingCategoryId, setEditingCategoryId] = useState('');
  const [editingCategoryName, setEditingCategoryName] = useState('');
  const [editingCategoryType, setEditingCategoryType] = useState('expense');
  const [categoryError, setCategoryError] = useState('');
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(() => getStoredThemeId());

  const [now] = useState(() => new Date());
  const [historyMode, setHistoryMode] = useState('all');
  const [historyActivityType, setHistoryActivityType] = useState('all');
  const [historyDay, setHistoryDay] = useState(() => now.toISOString().slice(0, 10));
  const [historyMonth, setHistoryMonth] = useState(() => now.getMonth() + 1);
  const [historyYear, setHistoryYear] = useState(() => now.getFullYear());
  const [historyRows, setHistoryRows] = useState([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyLimit] = useState(20);
  const [historyTxPage, setHistoryTxPage] = useState(1);
  const [historyTxLimit] = useState(25);
  const [historySavingsPage, setHistorySavingsPage] = useState(1);
  const [historySavingsLimit] = useState(10);
  const [historyAnalytics, setHistoryAnalytics] = useState(null);
  const [historyRange, setHistoryRange] = useState(null);
  const [historyTransactions, setHistoryTransactions] = useState({
    rows: [],
    total: 0,
    page: 1,
    limit: 25,
  });
  const [historySavingsTransfers, setHistorySavingsTransfers] = useState({
    rows: [],
    total: 0,
    page: 1,
    limit: 10,
  });
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [chartYear, setChartYear] = useState(() => now.getFullYear());
  const [chartSeries, setChartSeries] = useState([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartError, setChartError] = useState('');

  // Export modal state
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportInitialFormat, setExportInitialFormat] = useState('csv');
  const [exportFilters, setExportFilters] = useState({
    mode: 'all',
    day: now.toISOString().slice(0, 10),
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });

  const loadCategories = async () => {
    setCategoryLoading(true);
    setCategoryError('');
    try {
      const { data } = await api.get('/categories');
      setCategories(data || []);
    } catch (error) {
      setCategoryError(error.response?.data?.message || 'Không tải được danh mục');
    } finally {
      setCategoryLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'categories') return;
    loadCategories();
  }, [activeTab]);

  const buildHistoryParams = (
    nextPage = historyPage,
    nextLimit = historyLimit,
    txPage = historyTxPage,
    savingsPage = historySavingsPage
  ) => {
    const params = {
      mode: historyMode,
      activityType: historyActivityType,
      page: Number(nextPage),
      limit: Number(nextLimit),
      txPage: Number(txPage),
      txLimit: Number(historyTxLimit),
      savingsPage: Number(savingsPage),
      savingsLimit: Number(historySavingsLimit),
    };
    if (historyMode === 'day') {
      params.day = historyDay;
    } else if (historyMode === 'month') {
      params.month = Number(historyMonth);
      params.year = Number(historyYear);
    } else if (historyMode === 'year') {
      params.year = Number(historyYear);
    }
    return params;
  };

  const loadHistory = async (
    nextTimelinePage = 1,
    nextTxPage = historyTxPage,
    nextSavingsPage = historySavingsPage
  ) => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const params = buildHistoryParams(
        nextTimelinePage,
        historyLimit,
        nextTxPage,
        nextSavingsPage
      );
      const { data } = await api.get('/history', { params });
      setHistoryRows(data.rows || []);
      setHistoryTotal(data.total || 0);
      setHistoryPage(data.page || nextTimelinePage);
      setHistoryAnalytics(data.analytics || null);
      setHistoryRange(data.range || null);
      if (data.transactions) {
        setHistoryTransactions({
          rows: data.transactions.rows || [],
          total: data.transactions.total || 0,
          page: data.transactions.page || nextTxPage,
          limit: data.transactions.limit || historyTxLimit,
        });
        setHistoryTxPage(data.transactions.page || nextTxPage);
      }
      if (data.savingsTransfers) {
        setHistorySavingsTransfers({
          rows: data.savingsTransfers.rows || [],
          total: data.savingsTransfers.total || 0,
          page: data.savingsTransfers.page || nextSavingsPage,
          limit: data.savingsTransfers.limit || historySavingsLimit,
        });
        setHistorySavingsPage(data.savingsTransfers.page || nextSavingsPage);
      }
    } catch (error) {
      setHistoryError(error.response?.data?.message || 'Không tải được lịch sử');
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'history') return;
    setHistoryPage(1);
    setHistoryTxPage(1);
    setHistorySavingsPage(1);
    loadHistory(1, 1, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, historyMode, historyActivityType, historyDay, historyMonth, historyYear]);

  const loadChartSeries = async (yearValue) => {
    setChartLoading(true);
    setChartError('');
    try {
      const params = {
        mode: 'year',
        year: Number(yearValue),
        activityType: 'all',
        page: 1,
        limit: 1,
        txPage: 1,
        txLimit: 1,
        savingsPage: 1,
        savingsLimit: 1,
      };
      const { data } = await api.get('/history', { params });
      const raw = data?.analytics?.timeSeries || [];
      const map = new Map();
      raw.forEach((row) => {
        const m = /^T(\d{1,2})\/(\d{4})$/.exec(row.label || '');
        if (m) {
          map.set(Number(m[1]), {
            income: Number(row.income || 0),
            expense: Number(row.expense || 0),
          });
        }
      });
      const full = Array.from({ length: 12 }, (_, i) => {
        const month = i + 1;
        const found = map.get(month);
        return {
          label: `T${month}`,
          income: found?.income || 0,
          expense: found?.expense || 0,
        };
      });
      setChartSeries(full);
    } catch (error) {
      setChartError(error.response?.data?.message || 'Không tải được biểu đồ thu chi');
      setChartSeries([]);
    } finally {
      setChartLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'history') return;
    loadChartSeries(chartYear);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, chartYear]);

  useRealtime(
    ['categories', 'history', 'transactions', 'budgets', 'wallets', 'savings', 'goals'],
    () => {
      if (activeTab === 'categories') {
        loadCategories();
      } else if (activeTab === 'history') {
        loadHistory(historyPage, historyTxPage, historySavingsPage);
        loadChartSeries(chartYear);
      }
    }
  );

  const chartYearOptions = useMemo(() => {
    const thisYear = now.getFullYear();
    const years = new Set([thisYear, thisYear - 1, thisYear - 2, thisYear + 1, Number(chartYear)]);
    return Array.from(years)
      .filter((y) => Number.isFinite(y))
      .sort((a, b) => b - a);
  }, [chartYear, now]);

  const chartTotals = useMemo(
    () =>
      chartSeries.reduce(
        (acc, row) => {
          acc.income += Number(row.income || 0);
          acc.expense += Number(row.expense || 0);
          return acc;
        },
        { income: 0, expense: 0 }
      ),
    [chartSeries]
  );

  const scopeLabel = useMemo(() => {
    if (historyMode === 'day') return `Ngày ${historyDay}`;
    if (historyMode === 'month') return `Tháng ${historyMonth}/${historyYear}`;
    if (historyMode === 'year') return `Năm ${historyYear}`;
    return 'Tất cả thời gian';
  }, [historyMode, historyDay, historyMonth, historyYear]);

  const handleExportCsv = async () => {
    try {
      await exportCsv(exportFilters);
      setIsExportModalOpen(false);
    } catch {
      // Handled by useExport
    }
  };

  const handleExportExcel = async () => {
    try {
      await exportExcel(exportFilters);
      setIsExportModalOpen(false);
    } catch {
      // Handled by useExport
    }
  };

  const handleExportBackup = async () => {
    try {
      await exportBackup(exportFilters);
      setIsExportModalOpen(false);
    } catch {
      // Handled by useExport
    }
  };

  const handleAddCategory = async (event) => {
    event.preventDefault();
    setCategoryError('');
    const name = newCategoryName.trim();
    if (!name) return;
    try {
      await api.post('/categories', { name, type: newCategoryType });
      setNewCategoryName('');
      await loadCategories();
    } catch (error) {
      setCategoryError(error.response?.data?.message || 'Không thể thêm danh mục');
    }
  };

  const handleDeleteCategory = async (id) => {
    const ok = await confirm({
      title: 'Xác nhận xóa danh mục',
      message: 'Bạn có muốn xóa danh mục này không?',
      confirmText: 'Xóa danh mục',
      variant: 'danger',
    });
    if (!ok) return;
    setCategoryError('');
    try {
      await api.delete(`/categories/${id}`);
      if (editingCategoryId === id) {
        setEditingCategoryId('');
        setEditingCategoryName('');
        setEditingCategoryType('expense');
      }
      await loadCategories();
    } catch (error) {
      setCategoryError(error.response?.data?.message || 'Không thể xóa danh mục');
    }
  };

  const startEditCategory = (item) => {
    setEditingCategoryId(item.id);
    setEditingCategoryName(item.name);
    setEditingCategoryType(item.type);
  };

  const handleSaveCategoryEdit = async (event) => {
    event.preventDefault();
    setCategoryError('');
    const name = editingCategoryName.trim();
    if (!name || !editingCategoryId) {
      setCategoryError('Tên danh mục không được để trống');
      return;
    }
    const ok = await confirm({
      title: 'Xác nhận sửa danh mục',
      message: `Lưu thay đổi cho danh mục "${name}"?`,
      confirmText: 'Lưu thay đổi',
      variant: 'primary',
    });
    if (!ok) return;
    try {
      await api.put(`/categories/${editingCategoryId}`, {
        name,
        type: editingCategoryType,
      });
      setEditingCategoryId('');
      setEditingCategoryName('');
      setEditingCategoryType('expense');
      await loadCategories();
    } catch (error) {
      setCategoryError(error.response?.data?.message || 'Không thể cập nhật danh mục');
    }
  };

  const handleThemeSelect = (themeId) => {
    setSelectedTheme(themeId);
    applyTheme(themeId);
  };

  const handleOpenExportModal = (format = 'csv') => {
    setExportInitialFormat(format);
    setIsExportModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Công cụ & Cài đặt"
        title="Menu thao tác"
        description="Quản lý danh mục thu chi, tùy chỉnh giao diện, tra cứu lịch sử hoạt động và xuất dữ liệu."
      />

      <Tabs
        items={MENU_TABS}
        value={activeTab}
        onChange={setActiveTab}
        layoutId="menutools-main-tabs"
      />

      <Card variant="glass">
        {activeTab === 'categories' && (
          <CategoriesTab
            categories={categories}
            categoryLoading={categoryLoading}
            categoryError={categoryError}
            newCategoryName={newCategoryName}
            setNewCategoryName={setNewCategoryName}
            newCategoryType={newCategoryType}
            setNewCategoryType={setNewCategoryType}
            handleAddCategory={handleAddCategory}
            editingCategoryId={editingCategoryId}
            editingCategoryName={editingCategoryName}
            setEditingCategoryName={setEditingCategoryName}
            editingCategoryType={editingCategoryType}
            setEditingCategoryType={setEditingCategoryType}
            startEditCategory={startEditCategory}
            setEditingCategoryId={setEditingCategoryId}
            handleSaveCategoryEdit={handleSaveCategoryEdit}
            handleDeleteCategory={handleDeleteCategory}
          />
        )}

        {activeTab === 'theme' && (
          <ThemeTab selectedTheme={selectedTheme} onSelectTheme={handleThemeSelect} />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            historyError={historyError}
            scopeLabel={scopeLabel}
            historyMode={historyMode}
            setHistoryMode={setHistoryMode}
            historyActivityType={historyActivityType}
            setHistoryActivityType={setHistoryActivityType}
            historyDay={historyDay}
            setHistoryDay={setHistoryDay}
            historyMonth={historyMonth}
            setHistoryMonth={setHistoryMonth}
            historyYear={historyYear}
            setHistoryYear={setHistoryYear}
            historyRange={historyRange}
            historyAnalytics={historyAnalytics}
            historyTransactions={historyTransactions}
            historySavingsTransfers={historySavingsTransfers}
            historyRows={historyRows}
            historyTotal={historyTotal}
            historyPage={historyPage}
            historyLimit={historyLimit}
            historyTxPage={historyTxPage}
            historyTxLimit={historyTxLimit}
            historySavingsPage={historySavingsPage}
            historySavingsLimit={historySavingsLimit}
            historyLoading={historyLoading}
            loadHistory={loadHistory}
            chartYear={chartYear}
            setChartYear={setChartYear}
            chartYearOptions={chartYearOptions}
            chartTotals={chartTotals}
            chartSeries={chartSeries}
            chartLoading={chartLoading}
            chartError={chartError}
          />
        )}

        {activeTab === 'data' && (
          <DataExportTab
            exportError={exportError}
            clearExportError={clearExportError}
            isExporting={isExporting}
            onOpenExportModal={handleOpenExportModal}
          />
        )}
      </Card>

      {confirmModal}

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        isExporting={isExporting}
        onExportCsv={handleExportCsv}
        onExportExcel={handleExportExcel}
        onExportBackup={handleExportBackup}
        filters={exportFilters}
        onFilterChange={setExportFilters}
        error={exportError}
        hasData
        initialFormat={exportInitialFormat}
      />

      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </div>
  );
}
