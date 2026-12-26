import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';
import { LoadingSkeleton } from './UI';

export const ProtectedRoute: React.FC<{ roles: Role[]; children: React.ReactNode }> = ({ roles, children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    const dest =
      user.role === 'SUPER_ADMIN' ? '/admin' : user.role === 'COLLEGE_COORDINATOR' ? '/coordinator' : '/student';
    return <Navigate to={dest} replace />;
  }
  return <>{children}</>;
};
