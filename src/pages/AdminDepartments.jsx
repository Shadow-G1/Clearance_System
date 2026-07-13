const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Building2, Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

const DEFAULT_DEPTS = [
  { name: 'Library', code: 'LIB', order: 1 },
  { name: 'Bursary / Finance', code: 'FIN', order: 2 },
  { name: 'Hostel / Accommodation', code: 'HST', order: 3 },
  { name: 'Academic Affairs', code: 'ACA', order: 4 },
  { name: 'Faculty Office', code: 'FAC', order: 5 },
  { name: 'Student Affairs', code: 'STU', order: 6 },
  { name: 'IT Department', code: 'IT', order: 7 },
  { name: 'Health Center', code: 'HLT', order: 8 },
  { name: 'Sports & Recreation', code: 'SPT', order: 9 },
  { name: 'Security / Admin', code: 'SEC', order: 10 },
  { name: 'Examinations Office', code: 'EXM', order: 11 },
  { name: "Registrar's Office", code: 'REG', order: 12 },
];

export default function AdminDepartments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', description: '', officer_name: '', officer_email: '', order: '' });

  const load = async () => {
    const d = await db.entities.Department.list('order', 100);
    setDepartments(d);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => {
    setEditing(null);
    setForm({ name: '', code: '', description: '', officer_name: '', officer_email: '', order: '' });
    setOpen(true);
  };

  const openEdit = (dept) => {
    setEditing(dept);
    setForm({ name: dept.name, code: dept.code || '', description: dept.description || '', officer_name: dept.officer_name || '', officer_email: dept.officer_email || '', order: dept.order || '' });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Department name is required'); return; }
    setSaving(true);
    const data = { ...form, order: parseInt(form.order) || 99, is_active: true };
    if (editing) {
      await db.entities.Department.update(editing.id, data);
      toast.success('Department updated');
    } else {
      await db.entities.Department.create(data);
      toast.success('Department added');
    }
    setOpen(false);
    setSaving(false);
    load();
  };

  const handleDelete = async (id) => {
    await db.entities.Department.delete(id);
    toast.success('Department removed');
    load();
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    await Promise.all(DEFAULT_DEPTS.map(d => db.entities.Department.create({ ...d, is_active: true })));
    toast.success('Default departments added');
    setSeeding(false);
    load();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Departments</h1>
          <p className="text-muted-foreground text-sm">{departments.length} departments configured</p>
        </div>
        <div className="flex gap-2">
          {departments.length === 0 && (
            <Button variant="outline" onClick={handleSeedDefaults} disabled={seeding} className="gap-2">
              {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Building2 className="w-4 h-4" />}
              Add Default Departments
            </Button>
          )}
          <Button onClick={openNew} className="gap-2">
            <Plus className="w-4 h-4" /> Add Department
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>
      ) : departments.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center shadow-sm">
          <Building2 className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-foreground font-semibold mb-1">No Departments Yet</p>
          <p className="text-sm text-muted-foreground mb-4">Add departments or use the default list to get started quickly.</p>
          <Button variant="outline" onClick={handleSeedDefaults} disabled={seeding}>
            {seeding ? 'Adding...' : 'Add 12 Default Departments'}
          </Button>
        </div>
      ) : (
        <div className="grid gap-3">
          {departments.map((dept, idx) => (
            <motion.div key={dept.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}
              className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm text-foreground">{dept.name}</p>
                    {dept.code && <span className="text-xs bg-secondary text-muted-foreground px-2 py-0.5 rounded-full">{dept.code}</span>}
                  </div>
                  {dept.officer_name && <p className="text-xs text-muted-foreground">Officer: {dept.officer_name}</p>}
                  {dept.officer_email && <p className="text-xs text-muted-foreground truncate">{dept.officer_email}</p>}
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <Button size="icon" variant="ghost" onClick={() => openEdit(dept)}>
                  <Pencil className="w-4 h-4 text-muted-foreground" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => handleDelete(dept.id)}>
                  <Trash2 className="w-4 h-4 text-red-400" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Department' : 'Add Department'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 col-span-2">
                <Label>Department Name <span className="text-red-500">*</span></Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Library" />
              </div>
              <div className="space-y-1.5">
                <Label>Code</Label>
                <Input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} placeholder="e.g. LIB" />
              </div>
              <div className="space-y-1.5">
                <Label>Display Order</Label>
                <Input type="number" value={form.order} onChange={e => setForm(f => ({ ...f, order: e.target.value }))} placeholder="1" />
              </div>
              <div className="space-y-1.5">
                <Label>Officer Name</Label>
                <Input value={form.officer_name} onChange={e => setForm(f => ({ ...f, officer_name: e.target.value }))} placeholder="Full name" />
              </div>
              <div className="space-y-1.5">
                <Label>Officer Email</Label>
                <Input type="email" value={form.officer_email} onChange={e => setForm(f => ({ ...f, officer_email: e.target.value }))} placeholder="officer@uni.edu" />
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label>Description</Label>
                <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Brief description..." />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 animate-spin mr-1" />}
                {editing ? 'Update' : 'Add Department'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}