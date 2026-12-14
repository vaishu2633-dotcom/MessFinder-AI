import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';

// Layouts
import { PublicLayout } from './components/layout/PublicLayout';
import { StudentLayout } from './components/layout/StudentLayout';
import { AdminLayout } from './components/layout/AdminLayout';

// Public Pages
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { SignupPage } from './pages/public/SignupPage';
import { StudentLoginPage } from './pages/public/StudentLoginPage';
import { OwnerLoginPage } from './pages/public/OwnerLoginPage';
import { AdminLoginPage } from './pages/public/AdminLoginPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';

// Student Pages
import { DashboardPage } from './pages/student/DashboardPage';
import { PreferenceIntakePage } from './pages/student/PreferenceIntakePage';
import { ExploreMessesPage } from './pages/student/ExploreMessesPage';
import { MessDetailsPage } from './pages/student/MessDetailsPage';
import { RecommendationsPage } from './pages/student/RecommendationsPage';
import { CompareMessesPage } from './pages/student/CompareMessesPage';
import { SavedMessesPage } from './pages/student/SavedMessesPage';
import { FeedbackPage } from './pages/student/FeedbackPage';
import { LearnedPreferencesPage } from './pages/student/LearnedPreferencesPage';
import { MapViewPage } from './pages/student/MapViewPage';
import { NotificationsPage } from './pages/student/NotificationsPage';
import { ProfilePage } from './pages/student/ProfilePage';
import { SettingsPage } from './pages/student/SettingsPage';
import { AIAssistantPage } from './pages/student/AIAssistantPage';
import { OwnerDashboardPage } from './pages/owner/OwnerDashboardPage';
import { OwnerPendingPage } from './pages/owner/OwnerPendingPage';
import { OwnerRejectedPage } from './pages/owner/OwnerRejectedPage';

// Admin Pages
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { OwnerApplicationsPage } from './pages/admin/OwnerApplicationsPage';
import { MessManagementPage } from './pages/admin/MessManagementPage';
import { ReviewsManagementPage } from './pages/admin/ReviewsManagementPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Authentication & Welcome Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/student/login" element={<StudentLoginPage />} />
            <Route path="/owner/login" element={<OwnerLoginPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>

          {/* Campus Discovery Routes (Accessible to all, enhanced for authenticated students) */}
          <Route element={<StudentLayout />}>
            <Route path="/explore" element={<ExploreMessesPage />} />
            <Route path="/messes/:id" element={<MessDetailsPage />} />
            <Route path="/map" element={<MapViewPage />} />

            {/* Protected Student-Only Routes */}
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/preferences/intake" element={<PreferenceIntakePage />} />
              <Route path="/recommendations" element={<RecommendationsPage />} />
              <Route path="/compare" element={<CompareMessesPage />} />
              <Route path="/saved" element={<SavedMessesPage />} />
              <Route path="/feedback" element={<FeedbackPage />} />
              <Route path="/preferences/learned" element={<LearnedPreferencesPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/assistant" element={<AIAssistantPage />} />
              <Route path="/ai-assistant" element={<AIAssistantPage />} />
            </Route>

            {/* Mess Owner Routes (Strictly separated by approval state) */}
            <Route element={<ProtectedRoute allowedRoles={['owner']} />}>
              <Route path="/owner" element={<OwnerDashboardPage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['pending_owner']} />}>
              <Route path="/owner/pending" element={<OwnerPendingPage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['rejected_owner']} />}>
              <Route path="/owner/rejected" element={<OwnerRejectedPage />} />
            </Route>
          </Route>

          {/* Admin Console Routes (Protected by role='admin') */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="applications" element={<OwnerApplicationsPage />} />
              <Route path="messes" element={<MessManagementPage />} />
              <Route path="reviews" element={<ReviewsManagementPage />} />
            </Route>
          </Route>

          {/* Catch-all fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
