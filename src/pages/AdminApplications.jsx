const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from 'react';

import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { motion } from 'framer-motion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function AdminApplications() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterYear, setFilterYear] = useState('all');

  useEffect(() => {
    const load = async () => {
      const a = await db.entities.ClearanceApplication.list('-created_date', 500);
      setApps(a);
      setLoading(false);
    };
    load();
  }, []);

  const years = [...new Set(apps.map(a => a.graduation_year).filter(Boolean))].sort();

  const filtered = apps.filter(a => {
    const matchSearch = !search ||
      a.student_name?.toLowerCase().includes(search.toLowerCase()) ||
      a.student_id?.toLowerCase().includes(search.toLowerCase()) ||
      a.program?.toLowerCase().includes(search.toLowerCase()) ||
      a.faculty?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || a.status === filterStatus;
    const matchYear = filterYear === 'all' || a.graduation_year === filterYear;
    return matchSearch && matchStatus && matchYear;
  });

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">All Applications</h1>
        <p className="text-muted-foreground">{filtered.length} result(s)</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search name, ID, program, faculty..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="has_rejections">Has Rejections</SelectItem>
            <SelectItem value="fully_cleared">Fully Cleared</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterYear} onValueChange={setFilterYear}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Years</SelectItem>
            {years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">No applications found for the selected filters.</div>
        ) : (
          <div className="divide-y divide-border">
            <div className="grid grid-cols-5 px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-secondary/50">
              <div className="col-span-2">Student</div>
              <div>Program</div>
              <div>Year</div>
              <div>Status</div>
            </div>
            {filtered.map((app, idx) => (
              <motion.div key={app.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: idx * 0.015 }}
                className="grid grid-cols-5 items-center px-5 py-4 hover:bg-secondary/20 transition-colors"
              >
                <div className="col-span-2 min-w-0">
                  <p className="font-semibold text-sm text-foreground truncate">{app.student_name}</p>
                  <p className="text-xs text-muted-foreground">{app.student_id}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-foreground truncate">{app.program}</p>
                  <p className="text-xs text-muted-foreground truncate">{app.faculty}</p>
                </div>
                <div>
                  <p className="text-sm text-foreground">{app.graduation_year}</p>
                </div>
                <div>
                  <StatusBadge status={app.status} />
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}