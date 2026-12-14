import React from 'react';
import { Outlet } from 'react-router-dom';
import { AppNavbar } from './AppNavbar';
import { Footer } from './Footer';

export const StudentLayout: React.FC = () => {
  return (
    <div className="min-h-[100svh] flex flex-col bg-slate-50/70">
      <AppNavbar />
      <main className="flex-1 saas-container py-6 sm:py-8 lg:py-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};
