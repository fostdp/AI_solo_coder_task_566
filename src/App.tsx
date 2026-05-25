import { BrowserRouter as Router, Routes, Route, NavLink, useLocation } from "react-router-dom";
import { Activity, BarChart3, History, Settings } from "lucide-react";
import { RecordPage } from "./pages/RecordPage";
import { ReportPage } from "./pages/ReportPage";
import { HistoryPage } from "./pages/HistoryPage";
import { SettingsPage } from "./pages/SettingsPage";
import { GaitAnalysisProvider } from "./providers/GaitAnalysisProvider";

const Navigation = () => {
  const location = useLocation();
  const showNav = !location.pathname.startsWith('/report/');

  if (!showNav) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur border-t border-gray-800 pb-safe">
      <div className="max-w-lg mx-auto flex justify-around py-3">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-4 py-2 transition-colors ${
              isActive ? 'text-orange-500' : 'text-gray-500 hover:text-gray-300'
            }`
          }
        >
          <Activity className="w-6 h-6" />
          <span className="text-xs">采集</span>
        </NavLink>
        
        <NavLink
          to="/report"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-4 py-2 transition-colors ${
              isActive ? 'text-orange-500' : 'text-gray-500 hover:text-gray-300'
            }`
          }
        >
          <BarChart3 className="w-6 h-6" />
          <span className="text-xs">报告</span>
        </NavLink>
        
        <NavLink
          to="/history"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-4 py-2 transition-colors ${
              isActive ? 'text-orange-500' : 'text-gray-500 hover:text-gray-300'
            }`
          }
        >
          <History className="w-6 h-6" />
          <span className="text-xs">历史</span>
        </NavLink>
        
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-4 py-2 transition-colors ${
              isActive ? 'text-orange-500' : 'text-gray-500 hover:text-gray-300'
            }`
          }
        >
          <Settings className="w-6 h-6" />
          <span className="text-xs">设置</span>
        </NavLink>
      </div>
    </nav>
  );
};

export default function App() {
  return (
    <GaitAnalysisProvider>
      <Router>
        <div className="pb-20">
          <Routes>
            <Route path="/" element={<RecordPage />} />
            <Route path="/report" element={<ReportPage />} />
            <Route path="/report/:id" element={<ReportPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
          <Navigation />
        </div>
      </Router>
    </GaitAnalysisProvider>
  );
}
