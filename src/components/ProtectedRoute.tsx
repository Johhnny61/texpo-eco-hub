import { ReactNode, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
  requireVolunteer?: boolean;
}

export const ProtectedRoute = ({ children, requireAdmin = false, requireVolunteer = false }: ProtectedRouteProps) => {
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [emailConfirmed, setEmailConfirmed] = useState<boolean>(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setEmailConfirmed(Boolean(session?.user?.email_confirmed_at));
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setEmailConfirmed(Boolean(session?.user?.email_confirmed_at));
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (!error) {
      setProfile(data);
    } else {
      setProfile(null);
    }
    if (data) {
      // Check stages completion
      const { data: stages } = await supabase
        .from('stages')
        .select('id')
        .eq('is_active', true);
      const { data: participantStages } = await supabase
        .from('participant_stages')
        .select('stage_id, status')
        .eq('participant_id', userId);

      const stageIds = (stages || []).map((s: any) => s.id);
      const statusById: Record<string, string> = {};
      (participantStages || []).forEach((ps: any) => (statusById[ps.stage_id] = ps.status));
      const isAdmin = data.role === 'admin';
      const allApproved = isAdmin || stageIds.length === 0 || stageIds.every((id: string) => statusById[id] === 'approved');
      setNeedsOnboarding(!allApproved && !isAdmin);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // When already on onboarding, never redirect again (avoid blank due to potential routing edge cases)
  if (location.pathname === '/onboarding') {
    return <>{children}</>;
  }

  // Force email verification before onboarding/dashboard for non-admins
  if (!requireAdmin && !requireVolunteer && profile?.role !== 'admin' && !emailConfirmed) {
    return <Navigate to="/validate" replace />;
  }

  if (!requireAdmin && !requireVolunteer && needsOnboarding && profile?.role !== 'admin') {
    return <Navigate to="/onboarding" replace />;
  }

  if (requireAdmin && profile?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  if (requireVolunteer && profile?.role !== 'volunteer' && profile?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
