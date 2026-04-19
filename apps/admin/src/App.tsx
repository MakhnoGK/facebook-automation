import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ApprovedPage } from '@/pages/ApprovedPage';
import { IncidentsPage } from '@/pages/IncidentsPage';
import { QueuePage } from '@/pages/QueuePage';
import { RejectedPage } from '@/pages/RejectedPage';
import { TopicCategoriesPage } from '@/pages/topics/TopicCategoriesPage';
import { TopicQueuePage } from '@/pages/topics/TopicQueuePage';

function NotFoundPage(): JSX.Element {
  return <Navigate to="/queue" replace />;
}

export function App(): JSX.Element {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/queue" replace />} />
          <Route path="/queue" element={<QueuePage />} />
          <Route path="/approved" element={<ApprovedPage />} />
          <Route path="/rejected" element={<RejectedPage />} />
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/topics" element={<Navigate to="/topics/queue" replace />} />
          <Route path="/topics/queue" element={<TopicQueuePage />} />
          <Route path="/topics/categories" element={<TopicCategoriesPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
