import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

function DashboardPage(): JSX.Element {
  return <div>Dashboard — coming soon</div>;
}

function PostsPage(): JSX.Element {
  return <div>Posts — coming soon</div>;
}

function NotFoundPage(): JSX.Element {
  return <div>404 — Page not found</div>;
}

export function App(): JSX.Element {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/posts" element={<PostsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
