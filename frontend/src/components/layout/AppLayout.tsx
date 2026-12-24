import React from 'react';
import { Outlet, useMatch } from 'react-router-dom';
import { Navbar } from './Navbar';

export const AppLayout: React.FC = () => {
  const isWorkspace = Boolean(useMatch('/practice/:slug'));

  return (
    <div
      className="min-h-screen flex flex-col font-sans"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <Navbar />

      <main
        className={
          isWorkspace
            ? 'flex-1 w-full px-2 sm:px-3 py-2.5 overflow-hidden'
            : 'flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-6'
        }
      >
        <Outlet />
      </main>
    </div>
  );
};
