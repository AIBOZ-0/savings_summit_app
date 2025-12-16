import React, { useState, useMemo } from 'react';
import { AppState, Account, Record as AppRecord } from '../types';
import { Card, Select, Button } from '../components/UI';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, BarChart, Bar, ReferenceLine, CartesianGrid } from 'recharts';
import { Share2, Download, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';

interface VizProps {
  t: any;
  state: AppState;
}

const COLORS = ['#fbbf24', '#38bdf8', '#f43f5e', '#a78bfa', '#34d399', '#94a3b8'];

// Helper to format date
const formatDate = (dateStr: string) => {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

const Visualization: React.FC<VizProps> = ({ t, state }) => {
  const [scope, setScope] = useState<string>('all'); // 'all' or accountId
  const [dateRange, setDateRange] = useState<string>('30'); // '7', '30', '90', '365', 'max'

  // --- Helper: Axis Formatter ---
  const formatAxis = (val: number) => {
    if (state.language === 'zh') {
      if (Math.abs(val) >= 10000) return `${(val / 10000).toFixed(0)}万`;
      return val.toString();
    }
    if (Math.abs(val) >= 1000) return `${(val / 1000).toFixed(0)}k`;
    return val.toString();
  };

  // --- Data Processing ---
  
  const processedData = useMemo(() => {
    // 1. Filter Records by Account Scope
    let relevantRecords = state.records;
    if (scope !== 'all') {
      relevantRecords = state.records.filter(r => r.accountId === scope);
    }

    // 2. Filter by Date Range
    const now = new Date();
    let startDate = new Date(0); // Epoch
    if (dateRange !== 'max') {
      const days = parseInt(dateRange);
      startDate = new Date();
      startDate.setDate(now.getDate() - days);
    }

    const filteredRecords = relevantRecords.filter(r => new Date(r.date) >= startDate).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    // 3. Reconstruct Daily Timeline (Net Worth & Profit)
    // Get all unique dates in the range + today
    const dateSet = new Set(filteredRecords.map(r => r.date));
    const sortedDates = (Array.from(dateSet) as string[]).sort();

    // Reconstruct Net Worth for each date
    const historyData = sortedDates.map(date => {
      // For this date, what is the profit?
      // In 'all' scope, sum profit of all records on this date.
      // In specific scope, it's just that record's profit.
      const daysRecords = filteredRecords.filter(r => r.date === date);
      const dayProfit = daysRecords.reduce((sum, r) => sum + (r.profit || 0), 0);
      
      // Calculate Net Worth at this date (Snapshot)
      // Net Worth = Sum of latest balance of all accounts up to this date
      let netWorth = 0;
      if (scope === 'all') {
         state.accounts.forEach(acc => {
           // Find last record for this account on or before 'date'
           const accRecords = state.records
             .filter(r => r.accountId === acc.id && r.date <= date)
             .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
           
           const balance = accRecords.length > 0 ? accRecords[0].amount : acc.initialBalance;
           netWorth += acc.isLiability ? -balance : balance;
         });
      } else {
         const acc = state.accounts.find(a => a.id === scope);
         const accRecords = filteredRecords.filter(r => r.date <= date).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
         const balance = accRecords.length > 0 ? accRecords[0].amount : (acc?.initialBalance || 0);
         netWorth = balance; // For specific account, net worth is just balance
      }

      return {
        date,
        shortDate: formatDate(date),
        profit: dayProfit,
        netWorth,
        yieldRate: 0 // Calc later if needed
      };
    });

    // 4. Monthly Aggregation
    const monthlyDataMap: Record<string, number> = {};
    historyData.forEach(d => {
      const monthKey = d.date.substring(0, 7); // YYYY-MM
      monthlyDataMap[monthKey] = (monthlyDataMap[monthKey] || 0) + d.profit;
    });
    const monthlyData = Object.keys(monthlyDataMap).sort().map(k => ({ month: k, profit: monthlyDataMap[k] }));

    // 5. Yield Distribution (Buckets)
    // Simple buckets: < -1%, -1~0%, 0%, 0~1%, >1%
    const yieldBuckets = { 'Loss < -1%': 0, 'Loss -1~0%': 0, 'Flat 0%': 0, 'Gain 0~1%': 0, 'Gain > 1%': 0 };
    filteredRecords.forEach(r => {
       const y = r.yieldRate || 0;
       if (y < -1) yieldBuckets['Loss < -1%']++;
       else if (y < 0) yieldBuckets['Loss -1~0%']++;
       else if (y === 0) yieldBuckets['Flat 0%']++;
       else if (y <= 1) yieldBuckets['Gain 0~1%']++;
       else yieldBuckets['Gain > 1%']++;
    });
    const distData = Object.keys(yieldBuckets).map(k => ({ range: k, count: (yieldBuckets as any)[k] }));

    // 6. Stats
    const totalProfit = historyData.reduce((sum, d) => sum + d.profit, 0);
    const positiveDays = historyData.filter(d => d.profit > 0).length;
    const winRate = historyData.length ? (positiveDays / historyData.length * 100) : 0;
    const profits = historyData.map(d => d.profit);
    const maxWin = profits.length ? Math.max(...profits) : 0;
    const maxLoss = profits.length ? Math.min(...profits) : 0;
    const avgDaily = historyData.length ? totalProfit / historyData.length : 0; // Simple avg

    return { historyData, monthlyData, distData, stats: { totalProfit, winRate, maxWin, maxLoss, avgDaily, currentNetWorth: historyData[historyData.length-1]?.netWorth || 0 } };

  }, [scope, dateRange, state.records, state.accounts]);

  // --- AI Insights ---
  const insights = useMemo(() => {
    const msgs = [];
    const { stats } = processedData;
    if (stats.winRate > 60) msgs.push(state.language === 'zh' ? "✅ 胜率不错！正收益天数占比较高。" : "✅ Good win rate! Positive days dominate.");
    if (stats.maxLoss < -1000) msgs.push(state.language === 'zh' ? "⚠️ 曾出现较大单日亏损，注意风控。" : "⚠️ Big single-day loss detected. Watch risk.");
    if (stats.totalProfit > 0) msgs.push(state.language === 'zh' ? "📈 总体呈盈利趋势，继续保持。" : "📈 Overall profitable trend. Keep it up.");
    else if (stats.totalProfit < 0) msgs.push(state.language === 'zh' ? "📉 总体亏损，建议复盘投资策略。" : "📉 Overall loss. Review your strategy.");
    return msgs;
  }, [processedData, state.language]);

  // --- Asset Allocation Data (All Accounts) ---
  const assetData = state.accounts
    .filter(a => !a.isLiability && a.currentBalance > 0)
    .map(a => ({ name: a.name, value: a.currentBalance }));

  return (
    <div className="space-y-6 pb-24">
      
      {/* Filters */}
      <div className="flex gap-2 sticky top-0 z-10">
         <div className="flex-1">
            <Select value={scope} onChange={(e) => setScope(e.target.value)} containerClassName="!mb-0" placeholder={t.viz.filters.all} emptyText={t.common.noOptions}>
               <option value="all">{t.viz.filters.all}</option>
               {state.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
         </div>
         <div className="flex-1">
            <Select value={dateRange} onChange={(e) => setDateRange(e.target.value)} containerClassName="!mb-0" placeholder={t.viz.filters.range30} emptyText={t.common.noOptions}>
               <option value="7">{t.viz.filters.range7}</option>
               <option value="30">{t.viz.filters.range30}</option>
               <option value="90">{t.viz.filters.range90}</option>
               <option value="365">{t.viz.filters.rangeYear}</option>
               <option value="max">{t.viz.filters.rangeMax}</option>
            </Select>
         </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-2">
         <Card className="!mb-0 !p-2 flex flex-col items-center justify-center bg-sky-50 dark:bg-sky-900/20 border-sky-100 dark:border-sky-800/50">
            <span className="text-[10px] text-gray-400 font-bold uppercase">{t.viz.stats.totalGain}</span>
            <span className={`text-sm font-black ${processedData.stats.totalProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
               {processedData.stats.totalProfit > 0 ? '+' : ''}{processedData.stats.totalProfit.toLocaleString()}
            </span>
         </Card>
         <Card className="!mb-0 !p-2 flex flex-col items-center justify-center bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800/50">
            <span className="text-[10px] text-gray-400 font-bold uppercase">{t.viz.stats.avgYield}</span>
            <span className="text-sm font-black text-amber-600 dark:text-amber-400">
               {processedData.stats.avgDaily.toFixed(0)}/d
            </span>
         </Card>
         <Card className="!mb-0 !p-2 flex flex-col items-center justify-center bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800/50">
            <span className="text-[10px] text-gray-400 font-bold uppercase">{t.viz.stats.winRate}</span>
            <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
               {processedData.stats.winRate.toFixed(0)}%
            </span>
         </Card>
      </div>

      {/* AI Insights */}
      {insights.length > 0 && (
         <div className="bg-white dark:bg-slate-800 border-l-4 border-cartoon-primary p-3 shadow-sm rounded-r-xl">
            <div className="flex items-center gap-2 mb-1">
               <TrendingUp size={16} className="text-cartoon-primary"/>
               <h4 className="font-bold text-xs uppercase text-gray-400">{t.viz.ai.title}</h4>
            </div>
            {insights.map((msg, i) => (
               <p key={i} className="text-xs font-bold text-cartoon-dark dark:text-white mb-1">{msg}</p>
            ))}
         </div>
      )}

      {/* Profit Trend Chart */}
      <Card title={t.viz.charts.trend} className="h-64">
        {processedData.historyData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={processedData.historyData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="shortDate" tick={{fontSize: 10}} tickLine={false} axisLine={false} minTickGap={20} />
              <YAxis tick={{fontSize: 10}} tickLine={false} axisLine={false} tickFormatter={formatAxis} width={40} />
              <Tooltip 
                cursor={{fill: '#f1f5f9'}}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} 
                formatter={(val: number) => [val.toLocaleString(), t.viz.charts.tooltip.profit]}
              />
              <ReferenceLine y={0} stroke="#cbd5e1" />
              <Bar dataKey="profit">
                {processedData.historyData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.profit >= 0 ? '#34d399' : '#f43f5e'} radius={[2, 2, 0, 0]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : <div className="h-full flex items-center justify-center text-gray-400 text-xs">{t.common.noData}</div>}
      </Card>

      {/* Net Worth History Chart */}
      <Card title={t.viz.charts.netWorth} className="h-64">
         {processedData.historyData.length > 0 ? (
           <ResponsiveContainer width="100%" height="100%">
             <AreaChart data={processedData.historyData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
               <defs>
                 <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                   <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.8}/>
                   <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                 </linearGradient>
               </defs>
               <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
               <XAxis dataKey="shortDate" tick={{fontSize: 10}} tickLine={false} axisLine={false} minTickGap={20} />
               <YAxis tick={{fontSize: 10}} tickLine={false} axisLine={false} tickFormatter={formatAxis} width={40} domain={['auto', 'auto']} />
               <Tooltip contentStyle={{ borderRadius: '8px' }} formatter={(val: number) => [val.toLocaleString(), t.viz.charts.tooltip.netWorth]} />
               <Area type="monotone" dataKey="netWorth" stroke="#38bdf8" fill="url(#colorNet)" strokeWidth={2} />
             </AreaChart>
           </ResponsiveContainer>
         ) : <div className="h-full flex items-center justify-center text-gray-400 text-xs">{t.common.noData}</div>}
      </Card>

      {/* Monthly Stats */}
      <Card title={t.viz.charts.monthly} className="h-56">
         {processedData.monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
               <BarChart data={processedData.monthlyData} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis dataKey="month" type="category" width={50} tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{fill: 'transparent'}} formatter={(val: number) => [val.toLocaleString(), t.viz.charts.tooltip.profit]} />
                  <Bar dataKey="profit" barSize={16} radius={[0, 4, 4, 0]}>
                     {processedData.monthlyData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.profit >= 0 ? '#fbbf24' : '#94a3b8'} />
                     ))}
                  </Bar>
               </BarChart>
            </ResponsiveContainer>
         ) : <div className="h-full flex items-center justify-center text-gray-400 text-xs">{t.common.noData}</div>}
      </Card>

      {/* Allocation (Pie) - Only All Scope */}
      {scope === 'all' && (
        <Card title={t.viz.charts.allocation} className="h-72">
           {assetData.length > 0 ? (
             <ResponsiveContainer width="100%" height="100%">
               <PieChart>
                 <Pie
                   data={assetData}
                   cx="50%"
                   cy="50%"
                   innerRadius={60}
                   outerRadius={80}
                   paddingAngle={5}
                   dataKey="value"
                   stroke="none"
                 >
                   {assetData.map((entry, index) => (
                     <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                   ))}
                 </Pie>
                 <Tooltip formatter={(val: number) => [val.toLocaleString(), t.viz.charts.tooltip.value]} />
                 <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{fontSize: '10px'}} />
               </PieChart>
             </ResponsiveContainer>
           ) : <div className="h-full flex items-center justify-center text-gray-400 text-xs">{t.common.noData}</div>}
        </Card>
      )}

      {/* Yield Dist */}
      <Card title={t.viz.charts.dist} className="h-48">
         {processedData.distData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
               <BarChart data={processedData.distData}>
                  <XAxis dataKey="range" tick={{fontSize: 8}} interval={0} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(val: number) => [val, state.language === 'zh' ? '数量' : 'Count']} />
                  <Bar dataKey="count" fill="#a78bfa" radius={[4, 4, 0, 0]} />
               </BarChart>
            </ResponsiveContainer>
         ) : <div className="h-full flex items-center justify-center text-gray-400 text-xs">{t.common.noData}</div>}
      </Card>

      {/* Goal Progress (Mini) */}
      <Card title={t.viz.charts.goals}>
         <div className="space-y-3">
            {state.goals.map(g => {
               const p = Math.min(100, Math.max(0, Math.round((g.currentAmount / g.targetAmount) * 100)));
               return (
                  <div key={g.id}>
                     <div className="flex justify-between text-xs font-bold mb-1 text-cartoon-dark dark:text-white">
                        <span>{g.name}</span>
                        <span>{p}%</span>
                     </div>
                     <div className="w-full bg-gray-100 dark:bg-slate-700 rounded-full h-2">
                        <div className="h-full bg-cartoon-accent rounded-full" style={{width: `${p}%`}}></div>
                     </div>
                  </div>
               )
            })}
            {state.goals.length === 0 && <p className="text-xs text-gray-400">{t.home.noGoals}</p>}
         </div>
      </Card>

      {/* Export Actions */}
      <div className="grid grid-cols-2 gap-3">
         <Button variant="outline" className="text-xs" onClick={() => alert(t.viz.actions.captured)}>
            <Share2 size={14}/> {t.viz.actions.exportImg}
         </Button>
         <Button variant="secondary" className="text-xs" onClick={() => window.print()}>
            <Download size={14}/> {t.viz.actions.exportPDF}
         </Button>
      </div>

    </div>
  );
};

export default Visualization;