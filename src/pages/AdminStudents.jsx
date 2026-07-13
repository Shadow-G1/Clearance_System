const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from 'react';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Search, CheckCircle2, XCircle, Eye, Download } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { generateClearancePDF } from '@/utils/pdfGenerator';

export default function AdminStudents() {
  const [apps, setApps] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selected, setSelected] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);

  useEffect(() => {
    const load = async () => {
      const [a, i] = await Promise.all([
        db.entities.ClearanceApplication.list('-created_date', 200),
        db.entities.DepartmentClearanceItem.list('-created_date', 2000)
      ]);
      setApps(a);
      setItems(i);
      setLoading(false);
    };
    load();
  }, []);

  const openStudent = (app) => {
    setSelected(app);
    setSelectedItems(items.filter(i => i.application_id === app.id));
  };

  const handleOverride = async (item, newStatus) => {
    await db.entities.DepartmentClearanceItem.update(item.id, {
      status: newStatus,
      reviewed_by: 'Admin Override',
      reviewed_date: new Date().toISOString().split('T')[0]
    });
    // Re-check overall status
    const all = items.filter(i => i.application_id === selected.id).map(i =>
      i.id === item.id ? { ...i, status: newStatus } : i
    );
    const allApproved = all.every(i => i.status === 'approved');
    const hasRejection = all.some(i => i.status === 'rejected');
    const newAppStatus = allApproved ? 'fully_cleared' : hasRejection ? 'has_rejections' : 'in_progress';
    await db.entities.ClearanceApplication.update(selected.id, {
      status: newAppStatus,
      cleared_date: allApproved ? new Date().toISOString().split('T')[0] : undefined
    });
    toast.success('Override applied');
    const updatedItems = await db.entities.DepartmentClearanceItem.list('-created_date', 2000);
    setItems(updatedItems);
    setSelectedItems(updatedItems.filter(i => i.application_id === selected.id));
    const updatedApps = await db.entities.ClearanceApplication.list('-created_date', 200);
    setApps(updatedApps);
    setSelected(updatedApps.find(a => a.id === selected.id) || null);
  };

  const handleGenerateCert = async (app) => {
    const appItems = items.filter(i => i.application_id === app.id);
    generateClearancePDF(app, appItems);
    toast.success('Certificate generated');
  };

  const filtered = apps.filter(a => {
    const matchSearch = a.student_name?.toLowerCase().includes(search.toLowerCase()) ||
      a.student_id?.toLowerCase().includes(search.toLowerCase()) ||
      a.program?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || a.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const statuses = ['all', 'pending', 'in_progress', 'fully_cleared', 'has_rejections'];

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">All Students</h1>
        <p className="text-muted-foreground">{filtered.length} application(s)</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by name, ID, or program..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {statuses.map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              className={`text-xs px-3 py-1.5 rounded-full font-medium border transition-colors ${filterStatus === s ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-muted-foreground border-border hover:border-primary/30'}`}>
              {s === 'all' ? 'All' : s.replace('_', ' ').replace(/^\w/, c => c.toUpperCase())}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">No applications found.</div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((app, idx) => (
              <motion.div key={app.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: idx * 0.02 }}
                className="flex items-center justify-between px-5 py-4 hover:bg-secondary/30 transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-foreground">{app.student_name}</p>
                  <p className="text-xs text-muted-foreground">{app.student_id} · {app.program} · {app.graduation_year}</p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <StatusBadge status={app.status} />
                  <Button size="sm" variant="ghost" onClick={() => openStudent(app)} className="gap-1">
                    <Eye className="w-3.5 h-3.5" /> View
                  </Button>
                  {app.status === 'fully_cleared' && (
                    <Button size="sm" variant="outline" onClick={() => handleGenerateCert(app)} className="gap-1">
                      <Download className="w-3.5 h-3.5" /> Certificate
                    </Button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Student detail dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-3 flex-wrap">
              <span>{selected?.student_name}</span>
              {selected && <StatusBadge status={selected.status} size="lg" />}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-muted-foreground">Student ID</p><p className="font-medium">{selected.student_id}</p></div>
                <div><p className="text-muted-foreground">Email</p><p className="font-medium truncate">{selected.email}</p></div>
                <div><p className="text-muted-foreground">Program</p><p className="font-medium">{selected.program}</p></div>
                <div><p className="text-muted-foreground">Faculty</p><p className="font-medium">{selected.faculty}</p></div>
                <div><p className="text-muted-foreground">Graduation Year</p><p className="font-medium">{selected.graduation_year}</p></div>
                <div><p className="text-muted-foreground">Submitted</p><p className="font-medium">{selected.submitted_date}</p></div>
              </div>

              {selected.status === 'fully_cleared' && (
                <Button onClick={() => handleGenerateCert(selected)} className="gap-2 w-full">
                  <Download className="w-4 h-4" /> Generate & Download Certificate
                </Button>
              )}

              <div className="space-y-2">
                <p className="font-semibold text-sm text-foreground">Department Clearances</p>
                {selectedItems.map(item => (
                  <div key={item.id} className="bg-secondary/50 rounded-xl p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground">{item.department_name}</p>
                      {item.rejection_reason && <p className="text-xs text-red-600 mt-0.5">{item.rejection_reason}</p>}
                      {item.outstanding_fees > 0 && <p className="text-xs text-red-600">Fees: ₦{item.outstanding_fees.toLocaleString()}</p>}
                      {item.reviewed_by && <p className="text-xs text-muted-foreground">By: {item.reviewed_by}</p>}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <StatusBadge status={item.status} />
                      {item.status !== 'approved' && (
                        <Button size="sm" variant="outline" onClick={() => handleOverride(item, 'approved')} className="text-xs gap-1 h-7">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Approve
                        </Button>
                      )}
                      {item.status !== 'rejected' && (
                        <Button size="sm" variant="outline" onClick={() => handleOverride(item, 'rejected')} className="text-xs gap-1 h-7 border-red-200 text-red-600 hover:bg-red-50">
                          <XCircle className="w-3 h-3" /> Reject
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}