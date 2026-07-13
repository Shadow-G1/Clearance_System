import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "sonner"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';

// Layout
import Layout from '@/components/Layout';

// Public pages
import Welcome from '@/pages/Welcome';
import StudentLogin from '@/pages/StudentLogin';
import StudentRegister from '@/pages/StudentRegister';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';

// App pages
import StudentDashboard from '@/pages/StudentDashboard';
import ApplicationForm from '@/pages/ApplicationForm';
import OfficerQueue from '@/pages/OfficerQueue';
import AdminOverview from '@/pages/AdminOverview';
import AdminDepartments from '@/pages/AdminDepartments';
import AdminStudents from '@/pages/AdminStudents';
import AdminApplications from '@/pages/AdminApplications';
import AdminAnalytics from '@/pages/AdminAnalytics';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      window.location.href = '/student-login';
      return null;
    }
  }

  return (
    <Routes>
      {/* Public / auth routes */}
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/student-login" element={<StudentLogin />} />
      <Route path="/student-register" element={<StudentRegister />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* App routes (inside layout) */}
      <Route element={<Layout />}>
        {/* Student routes */}
        <Route path="/" element={<StudentDashboard />} />
        <Route path="/application" element={<ApplicationForm />} />

        {/* Officer routes */}
        <Route path="/officer" element={<OfficerQueue />} />

        {/* Admin routes */}
        <Route path="/admin" element={<AdminOverview />} />
        <Route path="/admin/departments" element={<AdminDepartments />} />
        <Route path="/admin/students" element={<AdminStudents />} />
        <Route path="/admin/applications" element={<AdminApplications />} />
        <Route path="/admin/analytics" element={<AdminAnalytics />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
        <SonnerToaster richColors position="top-right" />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App