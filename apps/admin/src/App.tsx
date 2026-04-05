import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ApprovedPage } from '@/pages/ApprovedPage';
import { IncidentsPage } from '@/pages/IncidentsPage';
import { QueuePage } from '@/pages/QueuePage';
import { RejectedPage } from '@/pages/RejectedPage';

function NotFoundPage() {
  return <Navigate to="/queue" replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/queue" replace />} />
          <Route path="/queue" element={<QueuePage />} />
          <Route path="/approved" element={<ApprovedPage />} />
          <Route path="/rejected" element={<RejectedPage />} />
          <Route path="/incidents" element={<IncidentsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
