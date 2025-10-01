import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

type PaymentStatus = 'confirmed' | 'pending' | 'failed';

type Role = {
  id: string;
  name: string;
  allowedDays: Array<'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday'>;
  canValidateTickets?: boolean;
  canAccessAdminPanel?: boolean;
};

type ScannableUser = {
  ticketId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company?: string;
  paymentStatus: PaymentStatus;
  entryValidated: boolean;
  roleId: Role['id'];
};

type CurrentUser = {
  id: string;
  email: string | null;
  roleId: Role['id'];
  firstName?: string | null;
  lastName?: string | null;
} | null;

type AppContextValue = {
  currentUser: CurrentUser;
  roles: Role[];
  getUserByTicketId: (ticketId: string) => ScannableUser | undefined;
  validateEntry: (ticketId: string) => void;
  logout: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

const demoRoles: Role[] = [
  {
    id: 'role_admin',
    name: 'admin',
    allowedDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
    canValidateTickets: true,
    canAccessAdminPanel: true,
  },
  {
    id: 'role_volunteer',
    name: 'volunteer',
    allowedDays: ['friday', 'saturday', 'sunday'],
    canValidateTickets: true,
    canAccessAdminPanel: false,
  },
  {
    id: 'role_user',
    name: 'visitor',
    allowedDays: ['saturday', 'sunday'],
    canValidateTickets: false,
    canAccessAdminPanel: false,
  },
];

const initialScannableUsers: ScannableUser[] = [
  {
    ticketId: 'TICKET-ADMIN-001',
    firstName: 'Админ',
    lastName: 'Тестовый',
    email: 'admin@example.com',
    phone: '+7 000 000 00 01',
    paymentStatus: 'confirmed',
    entryValidated: false,
    roleId: 'role_admin',
  },
  {
    ticketId: 'TICKET-USER-001',
    firstName: 'Гость',
    lastName: 'Пользователь',
    email: 'user@example.com',
    phone: '+7 000 000 00 02',
    paymentStatus: 'confirmed',
    entryValidated: false,
    roleId: 'role_user',
  },
  {
    ticketId: 'TICKET-VOL-001',
    firstName: 'Волонтёр',
    lastName: 'Команды',
    email: 'volunteer@example.com',
    phone: '+7 000 000 00 03',
    paymentStatus: 'confirmed',
    entryValidated: false,
    roleId: 'role_volunteer',
  },
];

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [roles] = useState<Role[]>(demoRoles);
  const [users, setUsers] = useState<ScannableUser[]>(initialScannableUsers);
  const [currentUser, setCurrentUser] = useState<CurrentUser>(null);

  useEffect(() => {
    let isMounted = true;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!isMounted) return;
      const authUser = session?.user ?? null;
      if (!authUser) {
        setCurrentUser(null);
        return;
      }

      // Try to load role from profiles table if exists; fallback to visitor
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, first_name, last_name')
        .eq('id', authUser.id)
        .single();

      const roleName = (profile?.role as string | undefined) || 'visitor';
      const roleId =
        roles.find((r) => r.name === roleName)?.id || roles.find((r) => r.name === 'visitor')!.id;

      setCurrentUser({
        id: authUser.id,
        email: authUser.email,
        roleId,
        firstName: (profile as any)?.first_name ?? null,
        lastName: (profile as any)?.last_name ?? null,
      });
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const authUser = session?.user ?? null;
      if (!authUser) {
        setCurrentUser(null);
        return;
      }
      // keep role stable; a real app would re-fetch
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [roles]);

  const getUserByTicketId = useCallback(
    (ticketId: string) => users.find((u) => u.ticketId.trim().toUpperCase() === ticketId.trim().toUpperCase()),
    [users]
  );

  const validateEntry = useCallback(
    (ticketId: string) => {
      setUsers((prev) =>
        prev.map((u) => (u.ticketId === ticketId ? { ...u, entryValidated: true } : u))
      );
    },
    []
  );

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({ currentUser, roles, getUserByTicketId, validateEntry, logout }),
    [currentUser, roles, getUserByTicketId, validateEntry, logout]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};


