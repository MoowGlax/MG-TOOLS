import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AppProvider } from './contexts/AppContext';
import { DownloadProvider } from './contexts/DownloadContext';
import { ServiceStatusProvider } from './contexts/ServiceStatusContext';
import { ModuleProvider, useModules } from './contexts/ModuleContext';
import { Layout } from './components/layout/Layout';
import { Home } from './pages/Home';
import { Settings } from './pages/Settings';
import { Modules } from './pages/Modules';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster } from 'sonner';
import { DownloadManager } from './components/DownloadManager';

const PageTransition = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.2 }}
    className="h-full"
  >
    {children}
  </motion.div>
);

function AnimatedRoutes() {
  const location = useLocation();
  const { modules } = useModules();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Layout />}>
          <Route index element={<PageTransition><Home /></PageTransition>} />
          <Route path="settings" element={<PageTransition><Settings /></PageTransition>} />
          <Route path="modules" element={<PageTransition><Modules /></PageTransition>} />
          {modules.map((mod) => (
            <Route
              key={mod.config.id}
              path={mod.config.path.replace(/^\//, '')}
              element={<PageTransition><mod.Component /></PageTransition>}
            />
          ))}
        </Route>
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  return (
    <AppProvider>
      <DownloadProvider>
        <ServiceStatusProvider>
          <ModuleProvider>
            <HashRouter>
              <Toaster position="top-right" richColors />
              <DownloadManager />
              <AnimatedRoutes />
            </HashRouter>
          </ModuleProvider>
        </ServiceStatusProvider>
      </DownloadProvider>
    </AppProvider>
  );
}

export default App;
