const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CheckCircle2, XCircle, Eye, Search, FileText, DollarSign } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';

export default function OfficerQueue() {
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [action, setAction] = useState(''); // 'approve' | 'reject'
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [fees, setFees] = useState('');
  const [missingDocs, setMissingDocs] = useState(false);
  const [missingDesc, setMissingDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [department, setDepartment] = useState(null);

  useEffect(() => {
    const load = async () => {
      const u = await db.auth.me();
      setUser(u);
      // Find the department this officer is assigned to (by email)
      const depts = await db.entities.Department.filter({ officer_email: u.email });
      if (depts.length > 0) {
        setDepartment(depts[0]);
        const queueItems = await db.entities.DepartmentClearanceItem.filter({ department_id: depts[0].id });
        setItems(queueItems);
      }
      setLoading(false);
    };
    load();
  }, []);

  const refresh = async () => {
    if (!department) return;
    const queueItems = await db.entities.DepartmentClearanceItem.filter({ department_id: department.id });
    setItems(queueItems);
  };

  const openReview = (item, act) => {
    setSelected(item);
    setAction(act);
    setNote('');
    setReason('');
    setFees('');
    setMissingDocs(false);
    setMissingDesc('');
  };

  const handleSave = async () => {
    if (!selected) return;
    if (action === 'reject' && !reason.trim()) {
      toast.error('Rejection reason is required');
      return;
    }
    setSaving(true);
    const updateData = {
      status: action === 'approve' ? 'approved' : 'rejected',
      reviewed_by: user.full_name,
      reviewed_date: new Date().toISOString().split('T')[0],
      officer_note: note,
      rejection_reason: action === 'reject' ? reason : '',
      outstanding_fees: action === 'reject' ? (parseFloat(fees) || 0) : 0,
      has_missing_docs: action === 'reject' ? missingDocs : false,
      missing_docs_description: action === 'reject' && missingDocs ? missingDesc : ''
    };
    await db.entities.DepartmentClearanceItem.update(selected.id, updateData);

    // Fetch the clearance application for student email & details
    const apps = await db.entities.ClearanceApplication.filter({ id: selected.application_id });
    const app = apps[0];

    // Check if all departments are now approved for this application → mark as fully cleared
    if (action === 'approve') {
      const allItems = await db.entities.DepartmentClearanceItem.filter({ application_id: selected.application_id });
      const updatedItems = allItems.map(i => i.id === selected.id ? { ...i, status: 'approved' } : i);
      const allApproved = updatedItems.every(i => i.status === 'approved');
      if (allApproved) {
        await db.entities.ClearanceApplication.update(selected.application_id, {
          status: 'fully_cleared',
          cleared_date: new Date().toISOString().split('T')[0]
        });
        // Notify registrar
        if (app) {
          await db.integrations.Core.SendEmail({
            to: 'registrar@university.edu',
            subject: `Clearance Complete: ${app.student_name}`,
            body: `Student ${app.student_name} (ID: ${app.student_id}) has received full departmental clearance and is ready for graduation confirmation.\n\nProgram: ${app.program}\nFaculty: ${app.faculty}\nGraduation Year: ${app.graduation_year}\n\nPlease log in to ClearPath to finalize.`
          });
          // Email student: fully cleared
          await db.integrations.Core.SendEmail({
            to: app.email,
            subject: '🎓 You are Fully Cleared — ClearPath',
            body: `Dear ${app.student_name},\n\nCongratulations! You have received approval from all departments and are now fully cleared for graduation.\n\nProgram: ${app.program}\nGraduation Year: ${app.graduation_year}\n\nPlease log in to ClearPath to download your clearance certificate.\n\nBest regards,\nClearPath Team`
          });
          toast.success(`${app.student_name} is fully cleared! Registrar and student notified.`);
        }
      } else {
        // Check if any are rejected
        const hasRejection = updatedItems.some(i => i.status === 'rejected');
        await db.entities.ClearanceApplication.update(selected.application_id, {
          status: hasRejection ? 'has_rejections' : 'in_progress'
        });
        // Email student: department approved
        if (app) {
          await db.integrations.Core.SendEmail({
            to: app.email,
            subject: `✅ ${department.name} Clearance Approved — ClearPath`,
            body: `Dear ${app.student_name},\n\nGood news! Your clearance request for the ${department.name} department has been approved.\n\n${note ? `Officer's Note: ${note}\n\n` : ''}Please log in to ClearPath to check your overall clearance progress.\n\nBest regards,\nClearPath Team`
          });
        }
        toast.success('Approved! Student notified by email.');
      }
    } else {
      await db.entities.ClearanceApplication.update(selected.application_id, { status: 'has_rejections' });
      // Email student: rejection with details
      if (app) {
        let body = `Dear ${app.student_name},\n\nYour clearance request for the ${department.name} department has been rejected.\n\nReason: ${reason}\n`;
        if (parseFloat(fees) > 0) body += `\nOutstanding Fees: ₦${fees}`;
        if (missingDocs && missingDesc) body += `\nMissing Documents: ${missingDesc}`;
        body += `\n\nPlease resolve the issue(s) above and resubmit via ClearPath.\n\nBest regards,\nClearPath Team`;
        await db.integrations.Core.SendEmail({
          to: app.email,
          subject: `❌ ${department.name} Clearance Rejected — ClearPath`,
          body
        });
      }
      toast.success('Rejection recorded. Student notified by email.');
    }

    setSelected(null);
    setSaving(false);
    refresh();
  };

  const filtered = items.filter(i =>
    i.student_name?.toLowerCase().includes(search.toLowerCase()) ||
    i.student_id?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  if (!department) return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center">
      <div className="w-16 h-16 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <FileText className="w-7 h-7 text-amber-600" />
      </div>
      <h2 className="text-xl font-bold text-foreground mb-2">No Department Assigned</h2>
      <p className="text-muted-foreground text-sm">Your email is not assigned to any department. Contact the admin to be assigned as an officer.</p>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{department.name} — Review Queue</h1>
        <p className="text-muted-foreground text-sm">{filtered.length} student(s) in your queue</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search by name or student ID..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="bg-card border border-border rounded-xl p-10 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-muted-foreground">No students pending review in your department.</p>
          </div>
        )}
        {filtered.map((item, idx) => (
          <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}
            className="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2 mb-1">
                <p className="font-semibold text-foreground">{item.student_name}</p>
                <StatusBadge status={item.status} />
              </div>
              <p className="text-xs text-muted-foreground">ID: {item.student_id}</p>
              {item.reviewed_date && <p className="text-xs text-muted-foreground">Reviewed: {item.reviewed_date}</p>}
            </div>
            <div className="flex gap-2 flex-wrap">
              {(item.status === 'pending' || item.status === 'resubmitted') && (
                <>
                  <Button size="sm" onClick={() => openReview(item, 'approve')} className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white">
                    <CheckCircle2 className="w-3 h-3" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openReview(item, 'reject')} className="gap-1 border-red-200 text-red-600 hover:bg-red-50">
                    <XCircle className="w-3 h-3" /> Reject
                  </Button>
                </>
              )}
              {item.document_urls?.length > 0 && (
                <Button size="sm" variant="outline" className="gap-1" onClick={() => window.open(item.document_urls[0], '_blank')}>
                  <Eye className="w-3 h-3" /> Docs ({item.document_urls.length})
                </Button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Review Dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {action === 'approve' ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <XCircle className="w-5 h-5 text-red-500" />}
              {action === 'approve' ? 'Approve' : 'Reject'} — {selected?.student_name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {action === 'approve' && (
              <div className="space-y-1.5">
                <Label>Note (optional)</Label>
                <Textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Any notes for the student..." rows={3} />
              </div>
            )}
            {action === 'reject' && (
              <>
                <div className="space-y-1.5">
                  <Label>Rejection Reason <span className="text-red-500">*</span></Label>
                  <Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Explain why the clearance is rejected..." rows={3} required />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5" /> Outstanding Fees (₦)</Label>
                  <Input type="number" value={fees} onChange={e => setFees(e.target.value)} placeholder="0" />
                </div>
                <div className="flex items-center gap-3">
                  <Switch checked={missingDocs} onCheckedChange={setMissingDocs} id="missing-docs" />
                  <Label htmlFor="missing-docs">Missing Documents?</Label>
                </div>
                {missingDocs && (
                  <div className="space-y-1.5">
                    <Label>Describe Missing Documents</Label>
                    <Textarea value={missingDesc} onChange={e => setMissingDesc(e.target.value)} placeholder="List the required documents..." rows={2} />
                  </div>
                )}
              </>
            )}
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}
                className={action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-red-600 hover:bg-red-700 text-white'}
              >
                {action === 'approve' ? 'Confirm Approve' : 'Confirm Reject'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}