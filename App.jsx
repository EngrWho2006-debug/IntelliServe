import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import OverviewPage from './pages/OverviewPage';
import ChatPage from './pages/ChatPage';
import QueriesPage from './pages/QueriesPage';
import SentimentPage from './pages/SentimentPage';
import FraudPage from './pages/FraudPage';
import DocumentsPage from './pages/DocumentsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Dashboard Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/queries" element={<QueriesPage />} />
              <Route path="/sentiment" element={<SentimentPage />} />
              <Route path="/fraud" element={<FraudPage />} />
              <Route path="/documents" element={<DocumentsPage />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
