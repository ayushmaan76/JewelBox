import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/** Keeps persisted login state in sync with API tokens */
export function AuthSync() {
  const navigate = useNavigate();
  const clearSession = useAuthStore((s) => s.clearSession);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      clearSession();
      navigate('/login', { replace: true });
    });
  }, [clearSession, navigate]);

  useEffect(() => {
    if (isAuthenticated && !api.hasValidSession()) {
      clearSession();
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, clearSession, navigate]);

  return null;
}
