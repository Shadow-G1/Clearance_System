const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

import {
  GraduationCap, LayoutDashboard, Users, Building2,
  ClipboardList, Bell, Menu, X, LogOut, ChevronRight, Shield, BarChart2
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const studentNav = [
  { label: 'My Dashboard', icon: LayoutDashboard, path: '/' },
  { label: 'My Application', icon: ClipboardList, path: '/application' },
];

const officerNav = [
  { label: 'Department Queue', icon: ClipboardList, path: '/officer' },
];

const adminNav = [
  { label: 'Overview', icon: LayoutDashboard, path: '/admin' },
  { label: 'Students', icon: Users, path: '/admin/students' },
  { label: 'Departments', icon: Building2, path: '/admin/departments' },
  { label: 'All Applications', icon: ClipboardList, path: '/admin/applications' },
  { label: 'Analytics', icon: BarChart2, path: '/admin/analytics' },
];

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    db.auth.me().then(u => setUser(u)).catch(() => {});
  }, []);

  const role = user?.role || 'user';
  const isAdmin = role === 'admin';
  const isOfficer = role === 'officer';
  const navItems = isAdmin ? adminNav : isOfficer ? officerNav : studentNav;

  const handleLogout = () => {
    db.auth.logout('/welcome');
  };

  const NavLink = ({ item }) => {
    const active = location.pathname === item.path;
    return (
      <Link
        to={item.path}
        onClick={() => setSidebarOpen(false)}
        className={cn(
          'flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
          active
            ? 'bg-primary text-primary-foreground shadow-sm'
            : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
        )}
      >
        <item.icon className="w-4 h-4 flex-shrink-0" />
        {item.label}
        {active && <ChevronRight className="w-3 h-3 ml-auto opacity-60" />}
      </Link>
    );
  };

  const Sidebar = () => (
    <aside className="flex flex-col h-full bg-card border-r border-border">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-border">
        <div className="w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center bg-white shadow-sm">
          <img src="https://media.db.com/images/public/6a354dc03c153949f8f268b1/0cc931196_download.png" alt="Elizade University" className="w-full h-full object-contain" />
        </div>
        <div>
          <p className="font-bold text-sm text-foreground tracking-tight">Elizade University</p>
          <p className="text-xs text-muted-foreground">Clearance System</p>
        </div>
      </div>

      <div className="px-3 py-4 flex-1 overflow-y-auto space-y-1">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest px-4 mb-2">
          {isAdmin ? 'Admin' : isOfficer ? 'Officer' : 'Student'}
        </p>
        {navItems.map(item => <NavLink key={item.path} item={item} />)}
      </div>

      <div className="px-3 pb-4 border-t border-border pt-4 space-y-2">
        {user && (
          <div className="px-4 py-3 rounded-xl bg-secondary">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center">
                <span className="text-xs font-bold text-primary-foreground">
                  {user.full_name?.[0]?.toUpperCase() || 'U'}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">{user.full_name}</p>
                <p className="text-xs text-muted-foreground capitalize">{role}</p>
              </div>
            </div>
          </div>
        )}
        <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground">
          <LogOut className="w-4 h-4" /> Sign out
        </Button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:w-60 flex-col flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-60 z-50">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center justify-between px-4 lg:px-8 h-14 border-b border-border bg-card/80 backdrop-blur-sm flex-shrink-0">
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-secondary transition-colors"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-3 ml-auto">
            {isAdmin && (
              <Badge variant="outline" className="text-xs gap-1 border-primary/30 text-primary">
                <Shield className="w-3 h-3" /> Admin
              </Badge>
            )}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}