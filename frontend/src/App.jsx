import { Routes, Route, Navigate } from 'react-router-dom';
import CheckoutPage from './pages/CheckoutPage';
import PaymentResultPage from './pages/PaymentResultPage';
import NotFoundPage from './pages/NotFoundPage';
import AdminConsolePage from './pages/AdminConsolePage';
import CheckoutSuccessPage from './pages/CheckoutSuccessPage';
import CheckoutCancelledPage from './pages/CheckoutCancelledPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<CheckoutPage />} />
      <Route path="/payment-complete" element={<PaymentResultPage />} />
    <Route path="/payment-error" element={<PaymentResultPage variant="error" />} />
    <Route path="/payments/success" element={<CheckoutSuccessPage />} />
    <Route path="/payments/cancelled" element={<CheckoutCancelledPage />} />
    <Route path="/admin/payments" element={<AdminConsolePage />} />
      <Route path="/not-found" element={<NotFoundPage />} />
      <Route path="*" element={<Navigate to="/not-found" replace />} />
    </Routes>
  );
}

export default App;
