import React, { useState } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { useAuth } from '../../contexts/AuthContext';

export const DashboardLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Simple role-based route protection
  const path = location.pathname;
  if (path.startsWith('/super-admin') && user.role !== 'SUPER_ADMIN') {
    return <Navigate to="/unauthorized" replace />;
  }
  if (path.startsWith('/owner') && user.role !== 'RESTAURANT_OWNER') {
    return <Navigate to="/unauthorized" replace />;
  }
  if (path.startsWith('/staff') && user.role !== 'STAFF') {
    return <Navigate to="/unauthorized" replace />;
  }

  // Lớp nền xanh nhạt giống ứng dụng trong ảnh thiết kế
  return (
    <div className="flex h-screen overflow-hidden bg-[#eef1fa] font-sans">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header 
          toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} 
          isSidebarOpen={isSidebarOpen} 
        />
        
        <main className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
          <div className="mx-auto w-full px-6 sm:px-8 lg:px-10 pb-10 pt-2">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
