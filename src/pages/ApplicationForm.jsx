const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle2, Upload, Send, Loader2 } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

export default function ApplicationForm() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [application, setApplication] = useState(null);
  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [resubmitItem, setResubmitItem] = useState(null);
  const [uploadingFor, setUploadingFor] = useState(null);
  const [form, setForm] = useState({
    student_name: '', student_id: '', email: '', phone: '',
    program: '', faculty: '', graduation_year: '', notes: ''
  });

  useEffect(() => {
    const load = async () => {
      const u = await db.auth.me();
      setUser(u);
      setForm(f => ({ ...f, student_name: u.full_name || '', email: u.email || '' }));
      const apps = await db.entities.ClearanceApplication.filter({ email: u.email });
      const depts = await db.entities.Department.filter({ is_active: true });
      setDepartments(depts);
      if (apps.length > 0) {
        setApplication(apps[0]);
        const deptItems = await db.entities.DepartmentClearanceItem.filter({ application_id: apps[0].id });
        setItems(deptItems);
      }
    };
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.student_id || !form.program || !form.faculty || !form.graduation_year) {
      toast.error('Please fill all required fields');
      return;
    }
    setSubmitting(true);
    const app = await db.entities.ClearanceApplication.create({
      ...form,
      status: 'in_progress',
      submitted_date: new Date().toISOString().split('T')[0]
    });
    // Create a DepartmentClearanceItem for each active department
    await Promise.all(departments.map(dept =>
      db.entities.DepartmentClearanceItem.create({
        application_id: app.id,
        department_id: dept.id,
        department_name: dept.name,
        student_id: form.student_id,
        student_name: form.student_name,
        status: 'pending'
      })
    ));
    toast.success('Application submitted! Routing to all departments.');
    setSubmitting(false);
    navigate('/');
  };

  const handleResubmit = async (item) => {
    setSubmitting(true);
    await db.entities.DepartmentClearanceItem.update(item.id, {
      status: 'resubmitted',
      resubmitted_date: new Date().toISOString().split('T')[0]
    });
    toast.success(`Resubmitted to ${item.department_name}`);
    setResubmitItem(null);
    // Refresh
    const deptItems = await db.entities.DepartmentClearanceItem.filter({ application_id: application.id });
    setItems(deptItems);
    setSubmitting(false);
  };

  const handleFileUpload = async (e, itemId) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingFor(itemId);
    const { file_url } = await db.integrations.Core.UploadFile({ file });
    const item = items.find(i => i.id === itemId);
    await db.entities.DepartmentClearanceItem.update(itemId, {
      document_urls: [...(item.document_urls || []), file_url]
    });
    const updated = await db.entities.DepartmentClearanceItem.filter({ application_id: application.id });
    setItems(updated);
    setUploadingFor(null);
    toast.success('Document uploaded');
  };

  if (!user) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  if (application) {
    const rejected = items.filter(i => i.status === 'rejected');
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Application</h1>
          <p className="text-muted-foreground">Student ID: <span className="font-medium text-foreground">{application.student_id}</span></p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-3">
          <div className="flex justify-between items-center">
            <p className="font-semibold">Application Status</p>
            <StatusBadge status={application.status} size="lg" />
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><p className="text-muted-foreground">Program</p><p className="font-medium">{application.program}</p></div>
            <div><p className="text-muted-foreground">Faculty</p><p className="font-medium">{application.faculty}</p></div>
            <div><p className="text-muted-foreground">Graduation Year</p><p className="font-medium">{application.graduation_year}</p></div>
            <div><p className="text-muted-foreground">Submitted</p><p className="font-medium">{application.submitted_date}</p></div>
          </div>
        </div>

        {rejected.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-foreground">Departments Requiring Action</h2>
            {rejected.map(item => (
              <motion.div key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-card border border-red-200 rounded-xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-semibold text-foreground">{item.department_name}</p>
                  <StatusBadge status={item.status} />
                </div>
                <div className="bg-red-50 rounded-lg p-3 mb-4">
                  <p className="text-sm font-medium text-red-700 mb-1">Rejection Reason:</p>
                  <p className="text-sm text-red-600">{item.rejection_reason}</p>
                  {item.outstanding_fees > 0 && (
                    <p className="text-sm text-red-600 mt-1 font-medium">Outstanding Fees: ₦{item.outstanding_fees.toLocaleString()}</p>
                  )}
                  {item.missing_docs_description && (
                    <p className="text-sm text-red-600 mt-1">Missing: {item.missing_docs_description}</p>
                  )}
                </div>
                <div className="flex gap-3 flex-wrap">
                  <label className="cursor-pointer">
                    <input type="file" className="hidden" onChange={(e) => handleFileUpload(e, item.id)} />
                    <Button variant="outline" size="sm" className="gap-2" asChild>
                      <span>
                        {uploadingFor === item.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                        Upload Document
                      </span>
                    </Button>
                  </label>
                  {item.document_urls?.length > 0 && (
                    <p className="text-xs text-muted-foreground self-center">{item.document_urls.length} doc(s) uploaded</p>
                  )}
                  <Button size="sm" onClick={() => handleResubmit(item)} disabled={submitting} className="gap-1">
                    <Send className="w-3 h-3" /> Resubmit to {item.department_name}
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {rejected.length === 0 && (
          <div className="bg-card border border-border rounded-xl p-6 text-center shadow-sm">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No rejections. Your application is being processed.</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-foreground mb-1">Clearance Application</h1>
        <p className="text-muted-foreground mb-8">Fill out the form below to begin your graduation clearance process.</p>

        <form onSubmit={handleSubmit} className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Full Name <span className="text-red-500">*</span></Label>
              <Input value={form.student_name} onChange={e => setForm(f => ({ ...f, student_name: e.target.value }))} placeholder="Your full name" required />
            </div>
            <div className="space-y-1.5">
              <Label>Student ID <span className="text-red-500">*</span></Label>
              <Input value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))} placeholder="e.g. STU/2024/001" required />
            </div>
            <div className="space-y-1.5">
              <Label>Email <span className="text-red-500">*</span></Label>
              <Input type="email" value={form.email} readOnly className="bg-muted" />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="Phone number" />
            </div>
            <div className="space-y-1.5">
              <Label>Program / Course <span className="text-red-500">*</span></Label>
              <Input value={form.program} onChange={e => setForm(f => ({ ...f, program: e.target.value }))} placeholder="e.g. B.Sc Computer Science" required />
            </div>
            <div className="space-y-1.5">
              <Label>Faculty <span className="text-red-500">*</span></Label>
              <Input value={form.faculty} onChange={e => setForm(f => ({ ...f, faculty: e.target.value }))} placeholder="e.g. Science & Technology" required />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Graduation Year <span className="text-red-500">*</span></Label>
              <Select onValueChange={v => setForm(f => ({ ...f, graduation_year: v }))}>
                <SelectTrigger><SelectValue placeholder="Select year" /></SelectTrigger>
                <SelectContent>
                  {['2024', '2025', '2026', '2027'].map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Additional Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any additional information..." rows={3} />
            </div>
          </div>

          {departments.length === 0 && (
            <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
              ⚠ No departments configured yet. Please ask an admin to set up departments first.
            </p>
          )}

          <Button type="submit" disabled={submitting || departments.length === 0} className="w-full gap-2">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Submit Clearance Application
          </Button>
        </form>
      </motion.div>
    </div>
  );
}