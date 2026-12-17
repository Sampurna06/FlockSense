import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import AppShell from "./components/layout/AppShell";
import DashboardPage from "./pages/DashboardPage";
import ShedsAndBatchesPage from "./pages/ShedsAndBatchesPage";
import DailyRecordsPage from "./pages/DailyRecordsPage";
import FlockPulsePage from "./pages/FlockPulsePage";
import ExpensesPage from "./pages/ExpensesPage";
import AnalyticsReportsPage from "./pages/AnalyticsReportsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            borderRadius: "10px",
            border: "1px solid #E4E7E2",
            background: "#FFFFFF",
            color: "#18221B",
            fontSize: "14px",
          },
        }}
      />
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="batches" element={<ShedsAndBatchesPage />} />
          <Route path="daily-records" element={<DailyRecordsPage />} />
          <Route path="flock-pulse" element={<FlockPulsePage />} />
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="reports" element={<AnalyticsReportsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
