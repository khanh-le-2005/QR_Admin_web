/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { Login } from './pages/Login';
import { Unauthorized } from './pages/Unauthorized';

// Super Admin
import { Overview } from './pages/super-admin/Overview';
import { Restaurants } from './pages/super-admin/Restaurants';
import { AddRestaurant } from './pages/super-admin/AddRestaurant';
import { Approvals } from './pages/super-admin/Approvals';
import { Accounts } from './pages/super-admin/Accounts';
import { AddAccount } from './pages/super-admin/AddAccount';
import { Revenue } from './pages/super-admin/Revenue';
import { Plans } from './pages/super-admin/Plans';
import { AddPlan } from './pages/super-admin/AddPlan';
import { Tickets } from './pages/super-admin/Tickets';
import { AuditLog } from './pages/super-admin/AuditLog';

// Owner
import { OwnerDashboard } from './pages/owner/OwnerDashboard';
import { Menu } from './pages/owner/Menu';
import { AddMenuItem } from './pages/owner/AddMenuItem';
import { WeeklyMenu } from './pages/owner/WeeklyMenu';
import { Combos } from './pages/owner/Combos';
import { AddCombo } from './pages/owner/AddCombo';
import { Tables } from './pages/owner/Tables';
import { Inventory } from './pages/owner/Inventory';
import { AddIngredient } from './pages/owner/AddIngredient';
import { ImportStock } from './pages/owner/ImportStock';
import { Promotions } from './pages/owner/Promotions';
import { AddPromotion } from './pages/owner/AddPromotion';
import { Staff } from './pages/owner/Staff';
import { AddStaff } from './pages/owner/AddStaff';
import { Settings } from './pages/owner/Settings';

// Staff
import { Orders } from './pages/staff/Orders';
import { ItemStatus } from './pages/staff/ItemStatus';
import { Profile } from './pages/staff/Profile';
import { KitchenKDS } from './pages/staff/KitchenKDS';

// Shared
import { Notifications } from './pages/Notifications';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          
          <Route element={<DashboardLayout />}>
            <Route path="notifications" element={<Notifications />} />
            
            {/* Super Admin Routes */}
            <Route path="super-admin">
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<Overview />} />
              <Route path="restaurants" element={<Restaurants />} />
              <Route path="restaurants/new" element={<AddRestaurant />} />
              <Route path="approvals" element={<Approvals />} />
              <Route path="accounts" element={<Accounts />} />
              <Route path="accounts/new" element={<AddAccount />} />
              <Route path="revenue" element={<Revenue />} />
              <Route path="plans" element={<Plans />} />
              <Route path="plans/new" element={<AddPlan />} />
              <Route path="tickets" element={<Tickets />} />
              <Route path="audit-logs" element={<AuditLog />} />
            </Route>

            {/* Restaurant Owner Routes */}
            <Route path="owner">
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<OwnerDashboard />} />
              <Route path="menu" element={<Menu />} />
              <Route path="menu/new" element={<AddMenuItem />} />
              <Route path="weekly-menu" element={<WeeklyMenu />} />
              <Route path="combos" element={<Combos />} />
              <Route path="combos/new" element={<AddCombo />} />
              <Route path="tables" element={<Tables />} />
              <Route path="inventory" element={<Inventory />} />
              <Route path="inventory/new-ingredient" element={<AddIngredient />} />
              <Route path="inventory/import" element={<ImportStock />} />
              <Route path="promotions" element={<Promotions />} />
              <Route path="promotions/new" element={<AddPromotion />} />
              <Route path="staff" element={<Staff />} />
              <Route path="staff/new" element={<AddStaff />} />
              <Route path="settings" element={<Settings />} />
              <Route path="kds" element={<KitchenKDS />} />
            </Route>

            {/* Staff Routes */}
            <Route path="staff">
              <Route index element={<Navigate to="orders" replace />} />
              <Route path="orders" element={<Orders />} />
              <Route path="item-status" element={<ItemStatus />} />
              <Route path="kds" element={<KitchenKDS />} />
              <Route path="profile" element={<Profile />} />
            </Route>
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

