import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import Topbar from '../components/Topbar';
import {
  Laptop,
  Key,
  Wrench,
  IndianRupee,
  TrendingUp,
  ArrowUpRight,
  Loader2,
  Calendar,
  AlertCircle,
  AlertTriangle,
  Wallet,
  Mail,
  Phone
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const COLORS = {
  Available: '#10b981', // success
  Leased: '#2563eb', // primary
  'In Repair': '#f59e0b', // warning
  Retired: '#ef4444', // danger
};

const Dashboard = () => {
  // Fetch stats from backend API
  const { data: stats, isLoading, isError, error } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const response = await api.get('/dashboard');
      return response.data;
    },
    refetchInterval: 30000, // refresh stats every 30 seconds
  });

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col">
        <Topbar title="Dashboard" />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 size={36} className="animate-spin text-primary" />
            <p className="text-sm text-text-muted">Loading dashboard analytics...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex-1 flex flex-col">
        <Topbar title="Dashboard" />
        <div className="flex-1 p-8 flex items-center justify-center">
          <div className="bg-danger-light border border-danger border-opacity-15 p-6 rounded-xl max-w-md flex flex-col items-center gap-3 text-center">
            <AlertCircle size={32} className="text-danger" />
            <h3 className="font-bold text-text-main">Failed to Load Dashboard</h3>
            <p className="text-xs text-text-muted">{error?.message || 'Check database connection.'}</p>
          </div>
        </div>
      </div>
    );
  }

  // Parse pie chart data
  const pieData = Object.keys(stats.statusDistribution).map((key) => ({
    name: key,
    value: stats.statusDistribution[key],
  })).filter(item => item.value > 0);

  // Fallback if pie is empty
  const hasPieData = pieData.length > 0;

  const kpis = [
    {
      name: 'Total Assets',
      value: stats.summary.totalAssets,
      desc: 'Owned hardware devices',
      icon: Laptop,
      color: 'text-primary bg-primary-light',
    },
    {
      name: 'Active Rentals',
      value: stats.summary.activeRentals,
      desc: `${stats.summary.utilizationRate}% utilization rate`,
      icon: Key,
      color: 'text-primary bg-primary-light',
    },
    {
      name: 'Under Repair',
      value: stats.summary.inRepair,
      desc: 'Devices out of service',
      icon: Wrench,
      color: stats.summary.inRepair > 0 ? 'text-warning bg-warning-light animate-pulse' : 'text-text-muted bg-neutral-bg',
    },
    {
      name: 'Total Revenue Collected',
      value: `₹${stats.summary.revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      desc: 'Cumulative collected rent',
      icon: IndianRupee,
      color: 'text-success bg-success-light',
    },
  ];

  const financialKPIs = [
    {
      name: 'Monthly Recurring Revenue (MRR)',
      value: `₹${stats.summary.activeMRR.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      desc: 'Active monthly billing run rate',
      icon: TrendingUp,
      color: 'text-success bg-success-light',
    },
    {
      name: 'Outstanding Receivables',
      value: `₹${stats.summary.totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      desc: 'Unpaid rent for elapsed lease months',
      icon: AlertTriangle,
      color: stats.summary.totalOutstanding > 0 ? 'text-warning bg-warning-light' : 'text-text-muted bg-neutral-bg',
    },
    {
      name: 'Security Deposits Held',
      value: `₹${stats.summary.safetyDepositsHeld.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      desc: 'Escrowed safety deposit funds',
      icon: Wallet,
      color: 'text-primary bg-primary-light',
    },
    {
      name: 'Overdue Rentals',
      value: `${stats.summary.overdueCount} units`,
      desc: 'Leases past expected return date',
      icon: AlertCircle,
      color: stats.summary.overdueCount > 0 ? 'text-danger bg-danger-light' : 'text-text-muted bg-neutral-bg',
    },
  ];

  return (
    <div className="flex-1 flex flex-col pb-8">
      <Topbar title="Dashboard" />

      <div className="px-8 mt-6 space-y-6">
        {/* KPI Grid Row 1: Operations */}
        <div className="space-y-2">
          <h4 className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Inventory & Operations Summary</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {kpis.map((kpi) => (
              <div
                key={kpi.name}
                className="bg-white border border-border-main rounded-xl p-5 shadow-sm flex items-start justify-between"
              >
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-text-muted">{kpi.name}</span>
                  <p className="text-2xl font-bold text-text-main tracking-tight">{kpi.value}</p>
                  <p className="text-[10px] font-semibold text-text-muted">{kpi.desc}</p>
                </div>
                <div className={`p-2.5 rounded-lg ${kpi.color}`}>
                  <kpi.icon size={20} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* KPI Grid Row 2: Financial Health & Collections */}
        <div className="space-y-2">
          <h4 className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Financial Performance & Billing Insights</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {financialKPIs.map((kpi) => (
              <div
                key={kpi.name}
                className="bg-white border border-border-main rounded-xl p-5 shadow-sm flex items-start justify-between animate-fade-in"
              >
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-text-muted">{kpi.name}</span>
                  <p className="text-2xl font-bold text-text-main tracking-tight">{kpi.value}</p>
                  <p className="text-[10px] font-semibold text-text-muted">{kpi.desc}</p>
                </div>
                <div className={`p-2.5 rounded-lg ${kpi.color}`}>
                  <kpi.icon size={20} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Line/Area Chart */}
          <div className="lg:col-span-2 bg-white border border-border-main rounded-xl p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-text-main">Rental & Maintenance Activity</h3>
                <p className="text-[10px] text-text-muted">Overview of the last 6 months activity</p>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-semibold text-text-muted bg-neutral-bg px-2.5 py-1 rounded-lg">
                <Calendar size={12} />
                <span>Last 6 Months</span>
              </div>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={stats.monthlyStats}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorRentals" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorMaintenance" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#e2e8f0' }} />
                  <Area
                    type="monotone"
                    dataKey="rentals"
                    name="Leased Assets"
                    stroke="#2563eb"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorRentals)"
                  />
                  <Area
                    type="monotone"
                    dataKey="maintenance"
                    name="Repairs logged"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorMaintenance)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Status Donut Chart */}
          <div className="bg-white border border-border-main rounded-xl p-5 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-text-main">Inventory Distribution</h3>
              <p className="text-[10px] text-text-muted">Devices broken down by status</p>
            </div>

            <div className="h-56 relative flex items-center justify-center">
              {hasPieData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[entry.name] || '#94a3b8'} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-xs text-text-muted">No data available</p>
              )}
              {/* Total count in center */}
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-xs text-text-muted leading-none">Assets</span>
                <span className="text-xl font-bold text-text-main mt-0.5">{stats.summary.totalAssets}</span>
              </div>
            </div>

            {/* Legend Indicators */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-main">
              {Object.keys(COLORS).map((status) => (
                <div key={status} className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: COLORS[status] }}
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-text-main leading-tight truncate">
                      {status}
                    </p>
                    <p className="text-[9px] text-text-muted leading-tight">
                      {stats.statusDistribution[status] || 0} units
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Overdue Leases Table */}
        <div className="bg-white border border-border-main rounded-xl shadow-sm flex flex-col">
          <div className="p-5 border-b border-border-main flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-text-main flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-danger animate-pulse" />
                <span>Overdue Assets & Leases</span>
              </h3>
              <p className="text-[10px] text-text-muted">Active rentals that have surpassed their expected return dates</p>
            </div>
            <Link
              to="/leases"
              className="flex items-center gap-1 text-xs text-primary font-semibold hover:underline"
            >
              <span>Manage Leases</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-bg border-b border-border-main">
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Client / Tenant</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Asset Details</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Serial Number</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Expected Return</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Time Overdue</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-main">
                {stats.overdueAllocations && stats.overdueAllocations.length > 0 ? (
                  stats.overdueAllocations.map((alloc) => {
                    const returnDate = new Date(alloc.expectedReturnDate);
                    const daysOverdue = Math.max(1, Math.ceil((new Date() - returnDate) / 86400000));
                    
                    return (
                      <tr key={alloc.id} className="hover:bg-neutral-bg transition-colors duration-150 text-xs">
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-danger-light text-danger text-xs font-bold flex items-center justify-center">
                              {alloc.client?.name?.slice(0, 2).toUpperCase() || 'CL'}
                            </div>
                            <div className="min-w-0">
                              <Link to={`/clients/${alloc.client?.id}`} className="font-semibold text-primary hover:underline leading-tight block truncate">
                                {alloc.client?.name}
                              </Link>
                              <div className="flex items-center gap-1.5 mt-0.5 text-[9px] text-text-muted">
                                {alloc.client?.email && (
                                  <a href={`mailto:${alloc.client.email}`} className="hover:text-primary flex items-center gap-0.5" title={alloc.client.email}>
                                    <Mail size={8} />
                                    <span className="truncate max-w-[100px]">{alloc.client.email}</span>
                                  </a>
                                )}
                                {alloc.client?.phone && (
                                  <a href={`tel:${alloc.client.phone}`} className="hover:text-primary flex items-center gap-0.5">
                                    <Phone size={8} />
                                    <span>{alloc.client.phone}</span>
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-3">
                          <Link to={`/assets/${alloc.asset?.id}`} className="font-semibold text-primary hover:underline block leading-tight">
                            {alloc.asset?.brand} {alloc.asset?.model}
                          </Link>
                        </td>
                        <td className="px-6 py-3 text-text-muted font-mono">
                          {alloc.asset?.serialNumber}
                        </td>
                        <td className="px-6 py-3 text-text-muted font-medium">
                          {returnDate.toLocaleDateString(undefined, { dateStyle: 'medium' })}
                        </td>
                        <td className="px-6 py-3">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-danger-light text-danger border border-danger border-opacity-10">
                            <AlertCircle size={10} />
                            <span>{daysOverdue} {daysOverdue === 1 ? 'day' : 'days'} overdue</span>
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <Link
                            to={`/assets/${alloc.asset?.id}`}
                            className="text-xs text-primary font-semibold hover:underline"
                          >
                            Manage Return
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-xs text-text-muted font-semibold">
                      <div className="flex flex-col items-center justify-center gap-2 py-4">
                        <span className="p-2 rounded-full bg-success-light text-success">
                          <TrendingUp size={20} />
                        </span>
                        <p className="text-text-main font-bold">All clean! No overdue rentals.</p>
                        <p className="text-[10px] text-text-muted">All active leases are within their expected return dates.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
