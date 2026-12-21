import { useEffect, useState } from 'react';
import { BarChart3, Lightbulb, TrendingUp } from 'lucide-react';
import api from '../services/api.js';
import { useRealtime } from '../hooks/useRealtime.jsx';
import { clampYearMonth } from '../utils/dateLimit.js';
import { PageHeader, Tabs } from '../components/ui/index.js';
import { TrendsSummaryTab } from '../components/reports/TrendsSummaryTab.jsx';
import { HabitsAnomaliesTab } from '../components/reports/HabitsAnomaliesTab.jsx';
import { SavingsTab } from '../components/reports/SavingsTab.jsx';
import { SuggestionAnalysisModal } from '../components/reports/SuggestionAnalysisModal.jsx';

const REPORT_TABS = [
  { value: 'overview', label: 'Tổng quan & Xu hướng', icon: TrendingUp },
  { value: 'habits', label: 'Thói quen & Bất thường', icon: BarChart3 },
  { value: 'savings', label: 'Gợi ý tiết kiệm', icon: Lightbulb },
];

export function Reports() {
  const [activeTab, setActiveTab] = useState('overview');
  const [trendPeriodType, setTrendPeriodType] = useState('month');
  const [trendPeriodCount, setTrendPeriodCount] = useState(6);
  const [year, setYearState] = useState(new Date().getFullYear());
  const [month, setMonthState] = useState(new Date().getMonth() + 1);

  const setYear = (nextYear) => {
    const clamped = clampYearMonth(nextYear, month);
    setYearState(clamped.year);
    setMonthState(clamped.month);
  };

  const setMonth = (nextMonth) => {
    const clamped = clampYearMonth(year, nextMonth);
    setMonthState(clamped.month);
  };
  const [quarter] = useState(1);

  const [trendData, setTrendData] = useState(null);
  const [monthlySummaryData, setMonthlySummaryData] = useState(null);
  const [savingsData, setSavingsData] = useState(null);
  const [anomaliesData, setAnomaliesData] = useState(null);
  const [loading, setLoading] = useState(false);

  const [analysisModalOpen, setAnalysisModalOpen] = useState(false);
  const [analysisModalData, setAnalysisModalData] = useState(null);
  const [categoryTransactions, setCategoryTransactions] = useState(null);
  const [loadingTransactions, setLoadingTransactions] = useState(false);

  const buildPeriods = () => {
    const periods = [];
    const currentQuarter = Math.ceil(month / 3);
    for (let i = trendPeriodCount - 1; i >= 0; i--) {
      if (trendPeriodType === 'month') {
        const d = new Date(year, month - 1 - i, 1);
        periods.push({ year: d.getFullYear(), month: d.getMonth() + 1 });
      } else if (trendPeriodType === 'quarter') {
        const totalQuarters = year * 4 + (currentQuarter - 1) - i;
        const qYear = Math.floor(totalQuarters / 4);
        const qNum = ((totalQuarters % 4) + 4) % 4 + 1;
        periods.push({ year: qYear, quarter: qNum });
      } else {
        periods.push({ year: year - i });
      }
    }
    return periods;
  };

  const loadOverview = async () => {
    setLoading(true);
    try {
      const [trendsRes, summaryRes] = await Promise.all([
        api.post('/reports/trends', {
          periodType: trendPeriodType,
          periods: buildPeriods(),
        }),
        api.get('/reports/monthly-summary', { params: { year, month } }),
      ]);
      setTrendData(trendsRes.data);
      setMonthlySummaryData(summaryRes.data);
    } catch (err) {
      console.error('Error loading overview report:', err);
      setTrendData(null);
      setMonthlySummaryData(null);
    } finally {
      setLoading(false);
    }
  };

  const loadHabits = async () => {
    setLoading(true);
    try {
      const period = { year, month, quarter };
      const [summaryRes, savingsRes, anomaliesRes] = await Promise.all([
        api.get('/reports/monthly-summary', { params: { year, month } }),
        api.post('/reports/savings', { periodType: 'month', period }),
        api.get('/reports/anomalies', { params: { year, month } }),
      ]);
      setMonthlySummaryData(summaryRes.data);
      setSavingsData(savingsRes.data);
      setAnomaliesData(anomaliesRes.data);
    } catch (err) {
      console.error('Error loading habits & anomalies:', err);
      setAnomaliesData(null);
    } finally {
      setLoading(false);
    }
  };

  const loadSavings = async () => {
    setLoading(true);
    try {
      const period = { year, month, quarter };
      const res = await api.post('/reports/savings', { periodType: 'month', period });
      setSavingsData(res.data);
    } catch (err) {
      console.error('Error loading savings:', err);
      setSavingsData(null);
    } finally {
      setLoading(false);
    }
  };

  const loadCategoryTransactions = async (categoryId) => {
    setLoadingTransactions(true);
    try {
      const lastDay = new Date(year, month, 0).getDate();
      const dateFrom = `${year}-${String(month).padStart(2, '0')}-01`;
      const dateTo = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      const res = await api.get('/transactions', {
        params: { categoryId, dateFrom, dateTo, limit: 20 },
      });
      setCategoryTransactions(res.data.rows || []);
    } catch (err) {
      console.error('Error loading category transactions:', err);
      setCategoryTransactions([]);
    } finally {
      setLoadingTransactions(false);
    }
  };

  const handleSuggestionAction = async (suggestion) => {
    setAnalysisModalData(suggestion);
    setAnalysisModalOpen(true);
    setCategoryTransactions(null);
    if ((!suggestion.relatedTransactions || suggestion.relatedTransactions.length === 0) && suggestion.categoryId) {
      await loadCategoryTransactions(suggestion.categoryId);
    }
  };

  const refreshActiveTab = () => {
    if (activeTab === 'overview') loadOverview();
    else if (activeTab === 'habits') loadHabits();
    else if (activeTab === 'savings') loadSavings();
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }
    refreshActiveTab();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, trendPeriodType, trendPeriodCount, year, month, quarter]);

  useRealtime(['reports', 'wallets', 'transactions', 'budgets', 'goals', 'savings'], refreshActiveTab);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Báo cáo & Phân tích"
      />

      <Tabs
        items={REPORT_TABS}
        value={activeTab}
        onChange={setActiveTab}
        layoutId="reports-main-tabs"
      />

      {activeTab === 'overview' && (
        <TrendsSummaryTab
          trendPeriodType={trendPeriodType}
          setTrendPeriodType={setTrendPeriodType}
          trendPeriodCount={trendPeriodCount}
          setTrendPeriodCount={setTrendPeriodCount}
          year={year}
          setYear={setYear}
          month={month}
          setMonth={setMonth}
          loading={loading}
          trendData={trendData}
          monthlySummaryData={monthlySummaryData}
        />
      )}

      {activeTab === 'habits' && (
        <HabitsAnomaliesTab
          year={year}
          setYear={setYear}
          month={month}
          setMonth={setMonth}
          loading={loading}
          monthlySummaryData={monthlySummaryData}
          savingsData={savingsData}
          anomaliesData={anomaliesData}
        />
      )}

      {activeTab === 'savings' && (
        <SavingsTab
          year={year}
          setYear={setYear}
          month={month}
          setMonth={setMonth}
          loading={loading}
          savingsData={savingsData}
          onSelectSuggestion={handleSuggestionAction}
        />
      )}

      <SuggestionAnalysisModal
        open={analysisModalOpen}
        data={analysisModalData}
        loadingTransactions={loadingTransactions}
        categoryTransactions={categoryTransactions}
        onClose={() => {
          setAnalysisModalOpen(false);
          setAnalysisModalData(null);
        }}
      />
    </div>
  );
}
