import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './core/auth/ProtectedRoute.jsx';
import { AdminShell } from './layouts/AdminShell.jsx';
import { LoginPage } from './features/auth/pages/LoginPage.jsx';
import { ResetPinPage } from './features/auth/pages/ResetPinPage.jsx';
import { CommandCenterPage } from './features/dashboard/pages/CommandCenterPage.jsx';
import { CatalogPage } from './features/catalog/pages/CatalogPage.jsx';
import { FarmersPage } from './features/farmers/pages/FarmersPage.jsx';
import { HubsPage } from './features/hubs/pages/HubsPage.jsx';
import { IntakePage } from './features/intake/pages/IntakePage.jsx';
import { OrdersPage } from './features/orders/pages/OrdersPage.jsx';
import { PayoutsPage } from './features/payouts/pages/PayoutsPage.jsx';
import { PricingPage } from './features/pricing/pages/PricingPage.jsx';
import { SupportPage } from './features/support/pages/SupportPage.jsx';
import { UiKitShowcasePage } from './features/ui-kit/pages/UiKitShowcasePage.jsx';
import { ACTIONS } from './core/rbac/actions.js';
import { ROUTES } from './core/constants/index.js';

export function App() {
  return (
    <Routes>
      <Route path={ROUTES.LOGIN} element={<LoginPage />} />
      <Route path={ROUTES.RESET_PIN} element={<ResetPinPage />} />
      <Route path={ROUTES.AUTH_LOGIN_LEGACY} element={<Navigate to={ROUTES.LOGIN} replace />} />
      <Route path={ROUTES.AUTH_RESET_PIN_LEGACY} element={<Navigate to={ROUTES.RESET_PIN} replace />} />

      <Route
        path={ROUTES.DASHBOARD}
        element={
          <ProtectedRoute>
            <AdminShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<CommandCenterPage />} />
        <Route
          path="pricing"
          element={
            <ProtectedRoute requiredAction={ACTIONS.MANDI_RATE.VIEW}>
              <PricingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="catalog"
          element={
            <ProtectedRoute requiredAction={ACTIONS.CROP.VIEW}>
              <CatalogPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="hubs"
          element={
            <ProtectedRoute requiredAction={ACTIONS.HUB.READ}>
              <HubsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="kyc"
          element={
            <ProtectedRoute requiredAction={ACTIONS.FARMER_KYC.VIEW}>
              <FarmersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="intake"
          element={
            <ProtectedRoute requiredAction={ACTIONS.GRN.VIEW}>
              <IntakePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders"
          element={
            <ProtectedRoute requiredAction={ACTIONS.ORDER.VIEW}>
              <OrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance"
          element={
            <ProtectedRoute requiredAction={ACTIONS.PAYOUT.VIEW}>
              <PayoutsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="support"
          element={
            <ProtectedRoute requiredAction={ACTIONS.DISPUTE.VIEW}>
              <SupportPage />
            </ProtectedRoute>
          }
        />
        <Route path="ui-kit" element={<UiKitShowcasePage />} />
      </Route>

      <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
    </Routes>
  );
}

export default App;
