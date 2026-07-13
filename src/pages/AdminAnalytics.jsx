const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from 'react';

import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { GraduationCap, CheckCircle2, Clock, XCircle, AlertCircle, Users } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const STATUS_COLORS = {
  fully_cleared: '#10b981',
  in_progress: '#3b82f6',
  pending: '#f59e0b',
  has_rejections: '#ef4444',
};

const STATUS_LABELS = {
  fully_cleared: 'Fully Cleared',
  in_progress: 'In Progress',
  pending: 'Pending',
  has_rejections: 'Has Rejections',
};

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-xl p-5 flex items-center gap-4 shadow-sm">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </motion.div>
  );
}

export default function AdminAnalytics() {
  const [applications, setApplications] = useState([]);
  const [deptItems, setDeptItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedYear, setSelectedYear] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [apps, items, depts] = await Promise.all([
        db.entities.ClearanceApplication.list(),
        db.entities.DepartmentClearanceItem.list(),
        db.entities.Department.list(),
      ]);
      setApplications(apps);
      setDeptItems(items);
      setDepartments(depts);
      setLoading(false);
    };
    load();
  }, []);

  const years = ['all', ...Array.from(new Set(applications.map(a => a.graduation_year).filter(Boolean))).sort()];

  const filteredApps = selectedYear === 'all'
    ? applications
    : applications.filter(a => a.graduation_year === selectedYear);

  // Overall status breakdown (pie)
  const statusCounts = filteredApps.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});
  const pieData = Object.entries(statusCounts).map(([status, count]) => ({
    name: STATUS_LABELS[status] || status,
    value: count,
    color: STATUS_COLORS[status] || '#6b7280',
  }));

  // Per-department clearance breakdown (bar)
  const filteredAppIds = new Set(filteredApps.map(a => a.id));
  const filteredItems = deptItems.filter(i => filteredAppIds.has(i.application_id));

  const deptBarData = departments.map(dept => {
    const deptItemsForDept = filteredItems.filter(i => i.department_id === dept.id);
    return {
      name: dept.code || dept.name,
      fullName: dept.name,
      Approved: deptItemsForDept.filter(i => i.status === 'approved').length,
      Pending: deptItemsForDept.filter(i => i.status === 'pending' || i.status === 'resubmitted').length,
      Rejected: deptItemsForDept.filter(i => i.status === 'rejected').length,
    };
  }).filter(d => d.Approved + d.Pending + d.Rejected > 0);

  const total = filteredApps.length;
  const fullyCleared = filteredApps.filter(a => a.status === 'fully_cleared').length;
  const hasRejections = filteredApps.filter(a => a.status === 'has_rejections').length;
  const inProgress = filteredApps.filter(a => a.status === 'in_progress').length;
  const pending = filteredApps.filter(a => a.status === 'pending').length;
  const clearanceRate = total > 0 ? Math.round((fullyCleared / total) * 100) : 0;

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Clearance Analytics</h1>
          <p className="text-sm text-muted-foreground">Registrar overview of student clearance progress</p>
        </div>
        <Select value={selectedYear} onValueChange={setSelectedYear}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Graduation Year" />
          </SelectTrigger>
          <SelectContent>
            {years.map(y => (
              <SelectItem key={y} value={y}>{y === 'all' ? 'All Years' : y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={Users} label="Total Students" value={total} color="bg-slate-100 text-slate-600" />
        <StatCard icon={CheckCircle2} label="Fully Cleared" value={fullyCleared} color="bg-emerald-50 text-emerald-600" />
        <StatCard icon={AlertCircle} label="In Progress" value={inProgress} color="bg-blue-50 text-blue-600" />
        <StatCard icon={Clock} label="Pending" value={pending} color="bg-amber-50 text-amber-600" />
        <StatCard icon={XCircle} label="Has Rejections" value={hasRejections} color="bg-red-50 text-red-600" />
      </div>

      {/* Clearance Rate Banner */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 rounded-xl p-5 flex items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shrink-0">
          <GraduationCap className="w-8 h-8 text-white" />
        </div>
        <div>
          <p className="text-3xl font-bold text-foreground">{clearanceRate}%</p>
          <p className="text-sm text-muted-foreground">Overall clearance rate — {fullyCleared} of {total} students fully cleared{selectedYear !== 'all' ? ` for ${selectedYear}` : ''}</p>
        </div>
        <div className="ml-auto hidden sm:block">
          <div className="w-48 bg-muted rounded-full h-3 overflow-hidden">
            <div className="bg-primary h-3 rounded-full transition-all duration-700" style={{ width: `${clearanceRate}%` }} />
          </div>
        </div>
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Pie Chart */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="lg:col-span-2 bg-card border border-border rounded-xl p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground mb-4">Status Breakdown</h2>
          {pieData.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm py-12">No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100}
                  paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}>
                  {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [v, n]} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Bar Chart */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="lg:col-span-3 bg-card border border-border rounded-xl p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground mb-4">Per-Department Clearance</h2>
          {deptBarData.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm py-12">No department data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={deptBarData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }}
                  formatter={(v, n, props) => [v, n]}
                  labelFormatter={(label, payload) => payload?.[0]?.payload?.fullName || label}
                />
                <Legend />
                <Bar dataKey="Approved" fill="#10b981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Pending" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Rejected" fill="#ef4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>
      </div>
    </div>
  );
}