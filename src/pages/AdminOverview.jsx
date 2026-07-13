const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from 'react';

import { Users, CheckCircle2, Clock, XCircle, Building2, TrendingUp } from 'lucide-react';
import StatsCard from '@/components/StatsCard';
import StatusBadge from '@/components/StatusBadge';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function AdminOverview() {
  const [apps, setApps] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [a, d] = await Promise.all([
        db.entities.ClearanceApplication.list('-created_date', 100),
        db.entities.Department.filter({ is_active: true })
      ]);
      setApps(a);
      setDepartments(d);
      setLoading(false);
    };
    load();
  }, []);

  const stats = {
    total: apps.length,
    cleared: apps.filter(a => a.status === 'fully_cleared').length,
    pending: apps.filter(a => a.status === 'pending' || a.status === 'in_progress').length,
    rejected: apps.filter(a => a.status === 'has_rejections').length
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Admin Overview</h1>
          <p className="text-muted-foreground">System-wide clearance summary</p>
        </div>
        <Link to="/admin/departments">
          <Button variant="outline" className="gap-2">
            <Building2 className="w-4 h-4" /> Manage Departments
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
          <StatsCard label="Total Applications" value={stats.total} icon={Users} color="blue" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <StatsCard label="Fully Cleared" value={stats.cleared} icon={CheckCircle2} color="green" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <StatsCard label="In Progress" value={stats.pending} icon={Clock} color="amber" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <StatsCard label="Has Rejections" value={stats.rejected} icon={XCircle} color="red" />
        </motion.div>
      </div>

      {/* Department summary */}
      <div>
        <h2 className="text-base font-semibold text-foreground mb-4">Active Departments ({departments.length})</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {departments.map((dept, idx) => (
            <motion.div key={dept.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * idx }}
              className="bg-card border border-border rounded-xl p-4 shadow-sm"
            >
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Building2 className="w-4 h-4 text-primary" />
                </div>
                <p className="font-semibold text-sm text-foreground">{dept.name}</p>
              </div>
              {dept.officer_name && <p className="text-xs text-muted-foreground">Officer: {dept.officer_name}</p>}
              {dept.officer_email && <p className="text-xs text-muted-foreground truncate">{dept.officer_email}</p>}
            </motion.div>
          ))}
          {departments.length === 0 && (
            <div className="col-span-3 text-center py-8 text-muted-foreground text-sm">
              No departments yet. <Link to="/admin/departments" className="text-primary underline">Add departments</Link>
            </div>
          )}
        </div>
      </div>

      {/* Recent applications */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-foreground">Recent Applications</h2>
          <Link to="/admin/applications"><Button variant="ghost" size="sm">View all</Button></Link>
        </div>
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          {apps.slice(0, 6).length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-sm">No applications yet.</div>
          ) : (
            <div className="divide-y divide-border">
              {apps.slice(0, 6).map(app => (
                <div key={app.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-secondary/40 transition-colors">
                  <div>
                    <p className="font-semibold text-sm text-foreground">{app.student_name}</p>
                    <p className="text-xs text-muted-foreground">{app.student_id} · {app.program}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-xs text-muted-foreground hidden sm:block">{app.graduation_year}</p>
                    <StatusBadge status={app.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}