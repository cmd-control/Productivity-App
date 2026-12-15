import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  Zap, 
  Target, 
  ArrowRight, 
  ArrowLeft,
  Sparkles,
  Award,
  AlertCircle,
  Lightbulb,
  Clock
} from 'lucide-react';
import { Task } from '../../types/tasks';
import { Habit } from '../../types/habits';
import { NavTab } from '../../types/navigation';
import { useScrolled } from '../common/useScrolled';
import { addDays, getLocalDateString } from '../../utils/taskDates';
import './AnalyticsScreen.css';

interface AnalyticsScreenProps {
  tasks: Task[];
  habits: Habit[];
  onNavigateTab: (tab: NavTab) => void;
}

type TimePeriod = '7d' | '30d' | '90d';

export const AnalyticsScreen: React.FC<AnalyticsScreenProps> = ({
  tasks,
  habits,
  onNavigateTab
}) => {
  const { isScrolled, handleScroll } = useScrolled(8);
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>('7d');

  // --- Dynamic Calculations based on user's actual tasks and habits ---
  const totalTasks = tasks.length;
  const completedTasksCount = tasks.filter((t) => t.isCompleted).length;
  const activeTasksCount = tasks.filter((t) => !t.isCompleted).length;
  const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasksCount / totalTasks) * 100) : 0;

  const totalHabits = habits.length;
  const habitsCompletedToday = habits.filter((h) => h.completedToday).length;
  const habitConsistencyRate = totalHabits > 0 ? Math.round((habitsCompletedToday / totalHabits) * 100) : 0;
  const currentBestStreak = habits.length > 0 ? Math.max(...habits.map((h) => h.streak), 0) : 0;

  // Strongest habit (highest streak)
  const strongestHabit = useMemo(() => {
    if (habits.length === 0) return null;
    return [...habits].sort((a, b) => b.streak - a.streak)[0];
  }, [habits]);

  // Habit needing attention (pending today or lowest non-zero streak)
  const habitNeedingAttention = useMemo(() => {
    if (habits.length === 0) return null;
    const pendingHabits = habits.filter((h) => !h.completedToday);
    if (pendingHabits.length > 0) {
      return [...pendingHabits].sort((a, b) => a.streak - b.streak)[0];
    }
    return [...habits].sort((a, b) => a.streak - b.streak)[0];
  }, [habits]);

  // High priority pending task
  const urgentTask = useMemo(() => {
    const highPriorityActive = tasks.filter((t) => !t.isCompleted && t.priority === 'High');
    if (highPriorityActive.length > 0) return highPriorityActive[0];
    const anyActive = tasks.filter((t) => !t.isCompleted);
    return anyActive.length > 0 ? anyActive[0] : null;
  }, [tasks]);

  // Calculated Productivity Score & Comparison strictly from actual tasks & habits
  const { productivityScore, periodComparison, periodNote, chartData } = useMemo(() => {
    const hasAnyData = totalTasks > 0 || totalHabits > 0;
    const todayStr = getLocalDateString();

    const baseScore = hasAnyData
      ? Math.min(100, Math.round(taskCompletionRate * 0.55 + habitConsistencyRate * 0.45))
      : 0;

    // Count actual completions on a given YYYY-MM-DD date
    const getCompletionsForDate = (dateStr: string): number => {
      const taskHits = tasks.filter(
        (t) => t.isCompleted && t.completedAt && t.completedAt.slice(0, 10) === dateStr
      ).length;
      const habitHits = habits.filter((h) => {
        if (dateStr === todayStr && h.completedToday) return true;
        return h.completedDates?.includes(dateStr) ?? false;
      }).length;
      return taskHits + habitHits;
    };

    const dailyCapacity = Math.max(1, totalTasks + totalHabits);

    if (selectedPeriod === '7d') {
      const days = Array.from({ length: 7 }, (_, i) => {
        const dateStr = addDays(todayStr, i - 6);
        const dateObj = new Date(`${dateStr}T12:00:00`);
        const label = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
        const hits = getCompletionsForDate(dateStr);
        const value = hasAnyData ? Math.min(100, Math.round((hits / dailyCapacity) * 100)) : 0;
        return {
          label,
          value,
          active: dateStr === todayStr && value > 0,
        };
      });

      const avg = hasAnyData
        ? Math.round(days.reduce((sum, d) => sum + d.value, 0) / days.length)
        : 0;

      return {
        productivityScore: baseScore,
        periodComparison: hasAnyData ? `${avg}% avg` : '0%',
        periodNote: 'Based on your last 7 days of activity',
        chartData: days,
      };
    }

    if (selectedPeriod === '30d') {
      const weeks = Array.from({ length: 4 }, (_, wIdx) => {
        const startOffset = (wIdx - 3) * 7 - 6;
        let hits = 0;
        for (let d = 0; d < 7; d++) {
          hits += getCompletionsForDate(addDays(todayStr, startOffset + d));
        }
        const value = hasAnyData
          ? Math.min(100, Math.round((hits / (dailyCapacity * 7)) * 100))
          : 0;
        return {
          label: `W${wIdx + 1}`,
          value,
          active: wIdx === 3 && value > 0,
        };
      });

      const avg = hasAnyData
        ? Math.round(weeks.reduce((sum, w) => sum + w.value, 0) / weeks.length)
        : 0;

      return {
        productivityScore: baseScore,
        periodComparison: hasAnyData ? `${avg}% avg` : '0%',
        periodNote: 'Based on your last 30 days of activity',
        chartData: weeks,
      };
    }

    // 90d (3 x 30-day periods)
    const months = Array.from({ length: 3 }, (_, mIdx) => {
      const startOffset = (mIdx - 2) * 30 - 29;
      let hits = 0;
      for (let d = 0; d < 30; d++) {
        hits += getCompletionsForDate(addDays(todayStr, startOffset + d));
      }
      const value = hasAnyData
        ? Math.min(100, Math.round((hits / (dailyCapacity * 30)) * 100))
        : 0;
      return {
        label: `M${mIdx + 1}`,
        value,
        active: mIdx === 2 && value > 0,
      };
    });

    const avg = hasAnyData
      ? Math.round(months.reduce((sum, m) => sum + m.value, 0) / months.length)
      : 0;

    return {
      productivityScore: baseScore,
      periodComparison: hasAnyData ? `${avg}% avg` : '0%',
      periodNote: 'Based on your last 90 days of activity',
      chartData: months,
    };
  }, [selectedPeriod, tasks, habits, totalTasks, totalHabits, taskCompletionRate, habitConsistencyRate]);

  const focusPct = totalTasks > 0 ? Math.round(taskCompletionRate * 0.58) : 0;
  const habitPct = totalHabits > 0 ? Math.round(habitConsistencyRate * 0.24) : 0;
  const remainingPct = totalTasks > 0 || totalHabits > 0 ? Math.max(0, 100 - focusPct - habitPct) : 0;

  return (
    <div className="analytics-screen-container">
      {/* Scrollable Main Content */}
      <div className="analytics-scroll-content" onScroll={handleScroll}>
        {/* 1. HEADER & Time Period Selector (Sticky Frosted Glass) */}
        <header className={`analytics-page-header ${isScrolled ? 'is-scrolled' : ''}`}>
          <div className="analytics-header-title-row">
            <div className="analytics-header-title-group">
              <button
                type="button"
                className="analytics-header-back-btn"
                onClick={() => onNavigateTab('habits')}
                aria-label="Back"
                title="Back"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <h1 className="analytics-title-text">Analytics</h1>
                <p className="analytics-subtitle-text">Performance & behavioral insights</p>
              </div>
            </div>
          </div>

          {/* Period Selector Tabs */}
          <div className="analytics-period-selector" role="tablist" aria-label="Select Analytics Time Period">
            <button
              type="button"
              role="tab"
              aria-selected={selectedPeriod === '7d'}
              className={`period-tab-btn ${selectedPeriod === '7d' ? 'active' : ''}`}
              onClick={() => setSelectedPeriod('7d')}
            >
              {selectedPeriod === '7d' && <span className="period-pulse-dot" />}
              <span>7 Days</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedPeriod === '30d'}
              className={`period-tab-btn ${selectedPeriod === '30d' ? 'active' : ''}`}
              onClick={() => setSelectedPeriod('30d')}
            >
              {selectedPeriod === '30d' && <span className="period-pulse-dot" />}
              <span>30 Days</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedPeriod === '90d'}
              className={`period-tab-btn ${selectedPeriod === '90d' ? 'active' : ''}`}
              onClick={() => setSelectedPeriod('90d')}
            >
              {selectedPeriod === '90d' && <span className="period-pulse-dot" />}
              <span>90 Days</span>
            </button>
          </div>
        </header>

        {/* Analytics Body Content */}
        <div className="analytics-body-content">
          {/* 2. PRODUCTIVITY OVERVIEW */}
          <section className="analytics-card overview-card">
          <div className="overview-header-row">
            <div>
              <span className="card-kicker-label">CALCULATED VELOCITY</span>
              <div className="score-display-row">
                <span className="score-main-label">Productivity Score:</span>
                <span className="score-highlight-number">{productivityScore}</span>
                <span className="score-denominator">/ 100</span>
              </div>
            </div>
            <span className="improvement-badge">
              <TrendingUp size={13} />
              <span>{periodComparison}</span>
            </span>
          </div>
          <p className="overview-period-subtext">{periodNote}</p>

          {/* Multi-tier Progress Bar */}
          <div className="progress-breakdown-wrapper">
            <div className="progress-multi-track">
              <div 
                className="track-segment-focus" 
                style={{ width: `${focusPct}%` }} 
                title="Focus Execution" 
              />
              <div 
                className="track-segment-habits" 
                style={{ width: `${habitPct}%` }} 
                title="Habit Cadence" 
              />
              <div 
                className="track-segment-scope" 
                style={{ width: `${remainingPct}%` }} 
                title="Remaining Scope" 
              />
            </div>
            <div className="progress-legend-row">
              <span className="legend-item"><span className="legend-dot focus-dot" /> Focus {focusPct}%</span>
              <span className="legend-item"><span className="legend-dot habit-dot" /> Habits {habitPct}%</span>
              <span className="legend-target">Target: 80%+</span>
            </div>
          </div>
        </section>

        {/* 3. KEY METRICS (Compact 2x2 Grid) */}
        <section className="analytics-section-block">
          <div className="section-header-row">
            <h2 className="section-title-label">Key Metrics</h2>
            <span className="section-subtitle-tag">Actual Activity</span>
          </div>

          <div className="metrics-compact-grid">
            {/* Metric 1 */}
            <div className="metric-box">
              <span className="metric-title">Tasks Completed</span>
              <div className="metric-val-row">
                <span className="metric-num">{completedTasksCount}</span>
                <span className="metric-sub-label">of {totalTasks} total</span>
              </div>
            </div>

            {/* Metric 2 */}
            <div className="metric-box">
              <span className="metric-title">Completion Rate</span>
              <div className="metric-val-row">
                <span className="metric-num">{taskCompletionRate}%</span>
                <span className="metric-sub-label">tasks done</span>
              </div>
            </div>

            {/* Metric 3 */}
            <div className="metric-box">
              <span className="metric-title">Habits Completed</span>
              <div className="metric-val-row">
                <span className="metric-num">{habitsCompletedToday}</span>
                <span className="metric-sub-label">of {totalHabits} today</span>
              </div>
            </div>

            {/* Metric 4 */}
            <div className="metric-box">
              <span className="metric-title">Active Tasks</span>
              <div className="metric-val-row">
                <span className="metric-num">{activeTasksCount}</span>
                <span className="metric-sub-label">In progress</span>
              </div>
            </div>
          </div>
        </section>

        {/* 4. PRODUCTIVITY TREND */}
        <section className="analytics-card trend-card">
          <div className="trend-card-header">
            <div>
              <h3 className="card-heading-title">Productivity Trend</h3>
              <p className="card-sub-description">{selectedPeriod === '7d' ? '7-day execution tempo' : selectedPeriod === '30d' ? '30-day weekly progress' : '90-day quarterly trend'}</p>
            </div>
            <span className="avg-pill-badge">Avg: {productivityScore}%</span>
          </div>

          {/* Bar Chart */}
          <div className="trend-chart-container">
            <div className="chart-bars-row">
              {chartData.map((item) => (
                <div key={item.label} className="chart-col-group">
                  <span className="chart-bar-value">{item.value}</span>
                  <div className="chart-bar-track">
                    <div 
                      className={`chart-bar-fill ${item.active ? 'is-active-fill' : ''}`}
                      style={{ height: `${item.value}%` }}
                    />
                  </div>
                  <span className={`chart-col-label ${item.active ? 'active-label' : ''}`}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="trend-insight-banner">
            <Sparkles size={14} className="trend-banner-icon" />
            <span>
              {totalTasks === 0 && totalHabits === 0
                ? 'Add tasks or habits to start tracking your completion rhythm.'
                : 'Completion bars reflect your recorded tasks and habit check-ins.'}
            </span>
          </div>
        </section>

        {/* 5. HABIT CONSISTENCY */}
        <section className="analytics-card habit-consistency-card">
          <div className="consistency-header-row">
            <div>
              <h3 className="card-heading-title">Habit Consistency</h3>
              <p className="card-sub-description">Discipline & cadence tracker</p>
            </div>
            <span className="consistency-score-badge">{habitConsistencyRate}% Overall</span>
          </div>

          {/* Summary Metric Ribbon */}
          <div className="consistency-ratio-ribbon">
            <div className="ribbon-col">
              <span className="ribbon-sublabel">Today's Ratio</span>
              <span className="ribbon-main-val">{habitsCompletedToday} / {totalHabits} Completed</span>
            </div>
            <div className="ribbon-divider" />
            <div className="ribbon-col">
              <span className="ribbon-sublabel">Active Best Streak</span>
              <span className="ribbon-main-val ribbon-streak-val">{currentBestStreak} Days</span>
            </div>
          </div>

          {/* Strongest & Needs Attention Badges */}
          <div className="habit-highlights-grid">
            {strongestHabit && (
              <div className="highlight-item-box strongest-box">
                <div className="highlight-left">
                  <div className="highlight-icon-badge strongest-badge">
                    <Award size={16} />
                  </div>
                  <div className="highlight-text-col">
                    <span className="highlight-type-label green-label">Strongest Habit</span>
                    <span className="highlight-name">{strongestHabit.name}</span>
                  </div>
                </div>
                <div className="highlight-right">
                  <span className="highlight-streak-count">🔥 {strongestHabit.streak}d</span>
                  <span className="highlight-streak-status">Unbroken</span>
                </div>
              </div>
            )}

            {habitNeedingAttention && (
              <div className="highlight-item-box attention-box">
                <div className="highlight-left">
                  <div className="highlight-icon-badge attention-badge">
                    <AlertCircle size={16} />
                  </div>
                  <div className="highlight-text-col">
                    <span className="highlight-type-label amber-label">Needs Attention</span>
                    <span className="highlight-name">{habitNeedingAttention.name}</span>
                  </div>
                </div>
                <div className="highlight-right">
                  <span className="highlight-streak-count amber-streak">
                    {habitNeedingAttention.completedToday ? '✓ Done today' : 'Pending today'}
                  </span>
                  <span className="highlight-streak-status">{habitNeedingAttention.streak}d streak</span>
                </div>
              </div>
            )}
          </div>

          <p className="consistency-scheduled-caption">
            Non-scheduled days for specific-day habits are never marked as missed.
          </p>
        </section>

        {/* 6. FOCUS NEXT */}
        <section className="analytics-card focus-next-card">
          <div className="focus-next-header">
            <div className="focus-badge-tag">
              <Zap size={13} />
              <span>HIGH IMPACT ACTION</span>
            </div>
            <Target size={18} className="target-icon" />
          </div>

          <div className="focus-content-block">
            <h4 className="focus-main-heading">
              {urgentTask 
                ? `Focus on: ${urgentTask.title}` 
                : habitNeedingAttention 
                  ? `Complete: ${habitNeedingAttention.name}` 
                  : 'Maintain Current Rhythm'}
            </h4>
            <p className="focus-explanation-text">
              {urgentTask 
                ? 'High-impact tasks yield the highest productivity score increase. Finishing this protects your completion tempo.'
                : habitNeedingAttention 
                  ? 'Consistent daily routines build long-term streaks. Checking in today keeps your cadence intact.'
                  : 'You are tracking on schedule with no overdue items. Continue your high-focus deep work routine.'}
            </p>

            <button
              type="button"
              className="focus-action-btn"
              onClick={() => onNavigateTab(urgentTask ? 'tasks' : 'habits')}
            >
              <span>{urgentTask ? 'Open Task in Tasks' : 'Open in Habits'}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </section>

        {/* 7. AI COACH */}
        <section className="analytics-card ai-coach-card">
          <div className="ai-coach-header">
            <div className="ai-coach-title-group">
              <div className="ai-icon-bubble">
                <Lightbulb size={16} />
              </div>
              <div>
                <h4 className="ai-coach-heading">AI Productivity Analyst</h4>
                <p className="ai-coach-sub">Behavioral pattern recognition</p>
              </div>
            </div>
          </div>

          <div className="ai-coach-body">
            <p className="ai-advice-paragraph">
              {totalTasks === 0 && totalHabits === 0
                ? 'No tasks or habits recorded yet. Create your first task or habit to begin generating streaks and activity insights.'
                : urgentTask
                  ? `You have completed ${completedTasksCount} of ${totalTasks} tasks. Prioritize closing "${urgentTask.title}" to keep momentum steady.`
                  : `Your habit adherence today is ${habitConsistencyRate}% (${habitsCompletedToday} of ${totalHabits}). Keep checking in daily to build your streak.`}
            </p>
            <div className="ai-footer-note">
              <Clock size={11} />
              <span>Synthesized directly from your local on-device activity.</span>
            </div>
          </div>
        </section>
        </div>

      </div>
    </div>
  );
};
