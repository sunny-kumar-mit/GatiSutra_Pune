import { useState, useEffect } from 'react';
import { createBrowserRouter, RouterProvider, Outlet } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import Dashboard from '@/pages/Dashboard';
import TrafficControl from '@/pages/TrafficControl';
import TrafficControlAutomated from '@/pages/TrafficControlAutomated';
import LiveTrafficStream from '@/pages/LiveTrafficStream';
import EmergencyPage from '@/pages/Emergency';
import PollutionPage from '@/pages/Pollution';
import EventsPage from '@/pages/Events';
import AnalyticsPage from '@/pages/Analytics';
import PublicView from '@/pages/PublicView';
import SettingsPage from '@/pages/Settings';
import NotFound from '@/pages/NotFound';

const queryClient = new QueryClient();

const App = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const sidebarWidth = sidebarCollapsed ? 72 : 256;

  // Initialize dark mode
  useEffect(() => {
    const stored = localStorage.getItem('gati-theme');
    const prefersDark = stored === 'dark' || (!stored);
    document.documentElement.classList.toggle('dark', prefersDark);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        {/* Router with v7 future flags and a layout route */}
        {/* Layout defined inside App so it can access sidebar state */}
        {(() => {
          const Layout = () => (
            <div className="min-h-screen bg-background">
              <Sidebar
                isCollapsed={sidebarCollapsed}
                onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
              />
              <Header sidebarWidth={sidebarWidth} />
              <main
                className="pt-16 transition-all duration-300"
                style={{ marginLeft: sidebarWidth }}
              >
                <div className="p-6">
                  <Outlet />
                </div>
              </main>
            </div>
          );

          const router = createBrowserRouter(
            [
              {
                path: '/',
                element: <Layout />,
                children: [
                  { index: true, element: <Dashboard /> },
                  { path: 'traffic', element: <TrafficControl /> },
                  { path: 'traffic-automated', element: <TrafficControlAutomated /> },
                  { path: 'live-stream', element: <LiveTrafficStream /> },
                  { path: 'emergency', element: <EmergencyPage /> },
                  { path: 'pollution', element: <PollutionPage /> },
                  { path: 'events', element: <EventsPage /> },
                  { path: 'analytics', element: <AnalyticsPage /> },
                  { path: 'public', element: <PublicView /> },
                  { path: 'settings', element: <SettingsPage /> },
                  { path: '*', element: <NotFound /> },
                ],
              },
            ],
            {
              future: {
                v7_startTransition: true,
                v7_relativeSplatPath: true,
              },
            }
          );

          return <RouterProvider router={router} />;
        })()}
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
