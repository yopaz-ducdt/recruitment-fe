import React from 'react';
import { Outlet } from 'react-router-dom';
import { CandidateHeader } from '@/components/candidate/CandidateHeader';

/** Public job pages and the candidate workspace share the TopCV-style header. */
export const CandidateLayout: React.FC = () => (
  <div className="flex min-h-screen flex-col bg-canvas">
    <CandidateHeader />
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Outlet />
    </main>
  </div>
);
