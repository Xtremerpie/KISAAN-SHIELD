import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { HomePage } from './pages/HomePage';
import { ExhibitionPage } from './pages/ExhibitionPage';

const MandiConnectPage = lazy(() =>
  import('./pages/MandiConnectPage').then((m) => ({ default: m.MandiConnectPage }))
);
const CropKnowledgePage = lazy(() =>
  import('./pages/CropKnowledgePage').then((m) => ({ default: m.CropKnowledgePage }))
);
const Farm2ForkPage = lazy(() =>
  import('./pages/Farm2ForkPage').then((m) => ({ default: m.Farm2ForkPage }))
);
const AgriculturalHelperPage = lazy(() =>
  import('./pages/AgriculturalHelperPage').then((m) => ({ default: m.AgriculturalHelperPage }))
);
const KisaanAIPage = lazy(() =>
  import('./pages/KisaanAIPage').then((m) => ({ default: m.KisaanAIPage }))
);
const FieldMonitorPage = lazy(() =>
  import('./pages/FieldMonitorPage').then((m) => ({ default: m.FieldMonitorPage }))
);
const GovServicesPage = lazy(() =>
  import('./pages/GovServicesPage').then((m) => ({ default: m.GovServicesPage }))
);
const HelpPage = lazy(() =>
  import('./pages/HelpPage').then((m) => ({ default: m.HelpPage }))
);
const ArchitecturePage = lazy(() =>
  import('./pages/ArchitecturePage').then((m) => ({ default: m.ArchitecturePage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const AboutLegalPage = lazy(() =>
  import('./pages/AboutLegalPage').then((m) => ({ default: m.AboutLegalPage }))
);

function RouteLoader() {
  return (
    <div className="ks-card flex items-center justify-center p-10 text-sm font-semibold text-brand-700 dark:text-brand-400">
      Loading KISAAN SHIELD...
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Layout>
              <Suspense fallback={<RouteLoader />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/exhibition" element={<ExhibitionPage />} />
                  <Route path="/mandi-connect" element={<MandiConnectPage />} />
                  <Route path="/crop-knowledge" element={<CropKnowledgePage />} />
                  <Route path="/farm2fork" element={<Farm2ForkPage />} />
                  <Route path="/agricultural-helper" element={<AgriculturalHelperPage />} />
                  <Route path="/kisaan-ai" element={<KisaanAIPage />} />
                  <Route path="/field-monitor" element={<FieldMonitorPage />} />
                  <Route path="/gov-services" element={<GovServicesPage />} />
                  <Route path="/help" element={<HelpPage />} />
                  <Route path="/architecture" element={<ArchitecturePage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/about" element={<AboutLegalPage />} />
                  <Route path="*" element={<HomePage />} />
                </Routes>
              </Suspense>
            </Layout>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
