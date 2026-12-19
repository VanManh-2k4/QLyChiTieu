import { useEffect, useState } from 'react';
import { BarChart3, Lightbulb, PiggyBank, Target, TrendingUp } from 'lucide-react';
import api from '../services/api.js';
import { useRealtime } from '../hooks/useRealtime.jsx';
import { PageHeader, Tabs } from '../components/ui/index.js';
import { TrendsTab } from '../components/reports/TrendsTab.jsx';
import { SummaryTab } from '../components/reports/SummaryTab.jsx';
import { GoalsTab } from '../components/reports/GoalsTab.jsx';
import { BudgetCompareTab } from '../components/reports/BudgetCompareTab.jsx';
import { SavingsTab } from '../components/reports/SavingsTab.jsx';
import { SuggestionAnalysisModal } from '../components/reports/SuggestionAnalysisModal.jsx';

const REPORT_TABS = [
  { value: 'trends', label: 'Xu hướng', icon: TrendingUp },
  { value: 'summary', label: 'Tổng kết', icon: BarChart3 },
  { value: 'goals', label: 'Mục tiêu', icon: Target },
  { value: 'budget', label: 'Ngân sách', icon: PiggyBank },
  { value: 'savings', label: 'Gợi ý tiết kiệm', icon: Lightbulb },
];

export function Reports() {
  const [activeTab, setActiveTab] = useState('trends');
  const [trendPeriodType, setTrendPeriodType] = useState('month');
  const [trendPeriodCount, setTrendPeriodCount] = useState(6);
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [quarter] = useState(1);

  const [trendData, setTrendData] = useState(null);
  const [savingsData, setSavingsData] = useState(null);
  const [budgetCompareData, setBudgetCompareData] = useState(null);
  const [monthlySummaryData, setMonthlySummaryData] = useState(null);
  const [goalsData, setGoalsData] = useState(null);
  const [loading, setLoading] = useState(false);

  const [categoryTransactions, setCategoryTransactions] = useState(null);
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [analysisModalOpen, setAnalysisModalOpen] = useState(false);
  const [analysisModalData, setAnalysisModalData] = useState(null);

  const loadTrends = async () => {
    setLoading(true);
    try {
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
      const res = await api.post('/reports/trends', {
        periodType: trendPeriodType,
        periods,
      });
      setTrendData(res.data);
    } catch (err) {
      console.error('Error loading trends:', err);
      setTrendData(null);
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

  const loadBudgetCompare = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/budget-compare', { params: { year, month } });
      setBudgetCompareData(res.data);
    } catch (err) {
      console.error('Error loading budget compare:', err);
      setBudgetCompareData(null);
    } finally {
      setLoading(false);
    }
  };

  const loadMonthlySummary = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/monthly-summary', { params: { year, month } });
      setMonthlySummaryData(res.data);
    } catch (err) {
      console.error('Error loading monthly summary:', err);
      setMonthlySummaryData(null);
    } finally {
      setLoading(false);
    }
  };

  const loadGoals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/goal-analysis');
      setGoalsData(res.data);
    } catch (err) {
      console.error('Error loading goal analysis:', err);
      setGoalsData(null);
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
    if (suggestion.categoryId) {
      await loadCategoryTransactions(suggestion.categoryId);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }
    if (activeTab === 'trends') loadTrends();
    else if (activeTab === 'savings') loadSavings();
    else if (activeTab === 'budget') loadBudgetCompare();
    else if (activeTab === 'summary') loadMonthlySummary();
    else if (activeTab === 'goals') loadGoals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, trendPeriodType, trendPeriodCount, year, month, quarter]);

  useRealtime(['reports', 'transactions', 'budgets', 'goals', 'savings'], () => {
    if (activeTab === 'trends') loadTrends();
    else if (activeTab === 'savings') loadSavings();
    else if (activeTab === 'budget') loadBudgetCompare();
    else if (activeTab === 'summary') loadMonthlySummary();
    else if (activeTab === 'goals') loadGoals();
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Phân tích chuyên sâu"
        title="Báo cáo & Phân tích chi tiêu"
        description="So sánh thu chi đa kỳ, đánh giá sức khỏe tài chính và nhận gợi ý tối ưu ngân sách."
      />

      <Tabs
        items={REPORT_TABS}
        value={activeTab}
        onChange={setActiveTab}
        layoutId="reports-main-tabs"
      />

      {activeTab === 'trends' && (
        <TrendsTab
          trendPeriodType={trendPeriodType}
          setTrendPeriodType={setTrendPeriodType}
          trendPeriodCount={trendPeriodCount}
          setTrendPeriodCount={setTrendPeriodCount}
          loading={loading}
          trendData={trendData}
        />
      )}

      {activeTab === 'summary' && (
        <SummaryTab
          year={year}
          setYear={setYear}
          month={month}
          setMonth={setMonth}
          loading={loading}
          monthlySummaryData={monthlySummaryData}
        />
      )}

      {activeTab === 'goals' && <GoalsTab loading={loading} goalsData={goalsData} />}

      {activeTab === 'budget' && (
        <BudgetCompareTab
          year={year}
          setYear={setYear}
          month={month}
          setMonth={setMonth}
          loading={loading}
          budgetCompareData={budgetCompareData}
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
