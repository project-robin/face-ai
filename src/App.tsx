/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import VirtualTryOnPage from './pages/VirtualTryOnPage';
import { DirectAnalysisPage } from './pages/DirectAnalysisPage';
import { UserProfile } from './pages/UserProfile';
import { Login } from './components/Login';
import { Signup } from './components/Signup';
import { OnboardingPage } from './pages/OnboardingPage';
import { ResultsPage } from './pages/ResultsPage';
import { ReportDetail } from './pages/ReportDetail';
import { StyleCheckPage } from './pages/StyleCheckPage';
import { WeeklyCheckIn } from './pages/WeeklyCheckIn';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsOfServicePage } from './pages/TermsOfServicePage';
import { ContactPage } from './pages/ContactPage';
import { UploadPage } from './pages/UploadPage';
import { AuthProvider } from './contexts/AuthContext';
import { Navigation } from './components/Navigation';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Navigation />
      <main className="pt-16 md:pt-20">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/virtual-try-on" element={<VirtualTryOnPage />} />
          <Route path="/analysis" element={<DirectAnalysisPage />} />
          <Route path="/profile" element={<UserProfile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/report/:id" element={<ReportDetail />} />
          <Route path="/style-check" element={<StyleCheckPage />} />
          <Route path="/weekly-check-in" element={<WeeklyCheckIn />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsOfServicePage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/upload" element={<UploadPage />} />
          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </AuthProvider>
  );
};

export default App;