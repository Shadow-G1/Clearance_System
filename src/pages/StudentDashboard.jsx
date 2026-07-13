const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

import { GraduationCap, FileText, ArrowRight, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/StatusBadge';
import { motion } from 'framer-motion';

export default function StudentDashboard() {
  const [user, setUser] = useState(null);
  const [application, setApplication] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const u = await db.auth.me();
        setUser(u);
        const apps = await db.entities.ClearanceApplication.filter({ email: u.email });
        if (apps.length > 0) {
          setApplication(apps[0]);
          const depts = await db.entities.DepartmentClearanceItem.filter({ application_id: apps[0].id });
          setItems(depts);
        }
      } catch (e) {}
      setLoading(false);
    };
    load();
  }, []);

  const approved = items.filter(i => i.status === 'approved').length;
  const total = items.length;
  const progress = total > 0 ? Math.round((approved / total) * 100) : 0;

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Welcome */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-foreground">
          Welcome, {user?.full_name?.split(' ')[0] || 'Student'} 👋
        </h1>
        <p className="text-muted-foreground mt-1">Track your graduation clearance progress below.</p>
      </motion.div>

      {!application ? (
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-card border border-border rounded-2xl p-10 text-center shadow-sm"
        >
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-xl font-semibold text-foreground mb-2">No Application Yet</h2>
          <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
            You haven't submitted a clearance application yet. Get started to begin your graduation process.
          </p>
          <Link to="/application">
            <Button className="gap-2 bg-primary hover:bg-primary/90">
              Start Clearance Application <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </motion.div>
      ) : (
        <>
          {/* Progress card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-card border border-border rounded-2xl p-6 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm text-muted-foreground">Overall Progress</p>
                <p className="text-3xl font-bold text-foreground">{progress}%</p>
              </div>
              <StatusBadge status={application.status} size="lg" />
            </div>
            <div className="w-full bg-muted rounded-full h-2.5 mb-2">
              <div
                className="bg-primary h-2.5 rounded-full transition-all duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">{approved} of {total} departments cleared</p>

            {application.status === 'fully_cleared' && application.certificate_url && (
              <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-emerald-800">Clearance Complete!</p>
                  <p className="text-xs text-emerald-600">Your clearance certificate is ready.</p>
                </div>
                <a href={application.certificate_url} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 gap-1 text-white">
                    <FileText className="w-3 h-3" /> Download
                  </Button>
                </a>
              </div>
            )}
          </motion.div>

          {/* Department cards */}
          <div>
            <h2 className="text-base font-semibold text-foreground mb-4">Department Clearances</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * idx }}
                  className="bg-card border border-border rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="font-semibold text-sm text-foreground">{item.department_name}</p>
                    <StatusBadge status={item.status} />
                  </div>

                  {item.status === 'rejected' && (
                    <div className="mt-2 p-3 bg-red-50 border border-red-100 rounded-lg">
                      <p className="text-xs font-medium text-red-700 mb-1">Rejection Reason:</p>
                      <p className="text-xs text-red-600">{item.rejection_reason || 'No reason provided'}</p>
                      {item.outstanding_fees > 0 && (
                        <p className="text-xs text-red-600 mt-1">Outstanding: ₦{item.outstanding_fees.toLocaleString()}</p>
                      )}
                      <Link to="/application">
                        <Button size="sm" className="mt-2 h-7 text-xs gap-1">Resubmit</Button>
                      </Link>
                    </div>
                  )}

                  {item.status === 'approved' && item.officer_note && (
                    <p className="text-xs text-muted-foreground mt-1">{item.officer_note}</p>
                  )}

                  {item.reviewed_date && (
                    <p className="text-xs text-muted-foreground mt-2">
                      {item.status === 'approved' ? 'Approved' : 'Reviewed'} {item.reviewed_date}
                    </p>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}