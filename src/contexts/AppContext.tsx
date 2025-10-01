import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface Role {
  id: string;
  name: string;
  canValidateTickets: boolean;
  canAccessAdminPanel: boolean;
  allowedDays: string[];
}

export interface User {
  id: string;
  email: string;
  password: string;
  roleId: string;
  firstName: string;
  lastName: string;
  phone: string;
  company: string;
  position: string;
  documents: string[];
  paymentStatus: 'pending' | 'awaiting_verification' | 'confirmed' | 'rejected';
  receiptUrl?: string;
  ticketId?: string;
  entryValidated?: boolean;
}

interface AppContextType {
  users: User[];
  currentUser: User | null;
  roles: Role[];
  ticketTemplate: string | null;
  login: (email: string, password: string) => boolean;
  logout: () => void;
  register: (userData: Partial<User>) => void;
  uploadReceipt: (userId: string, receiptUrl: string) => void;
  updatePaymentStatus: (userId: string, status: User['paymentStatus']) => void;
  createRole: (role: Omit<Role, 'id'>) => void;
  updateRole: (roleId: string, updates: Partial<Role>) => void;
  uploadTicketTemplate: (template: string) => void;
  getUserByTicketId: (ticketId: string) => User | undefined;
  validateEntry: (ticketId: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const defaultRoles: Role[] = [
  {
    id: 'role-admin',
    name: 'Администратор',
    canValidateTickets: true,
    canAccessAdminPanel: true,
    allowedDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
  },
  {
    id: 'role-volunteer',
    name: 'Волонтер',
    canValidateTickets: true,
    canAccessAdminPanel: false,
    allowedDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
  },
  {
    id: 'role-participant',
    name: 'Участник',
    canValidateTickets: false,
    canAccessAdminPanel: false,
    allowedDays: ['wednesday', 'thursday', 'friday'],
  },
  {
    id: 'role-vip',
    name: 'VIP Участник',
    canValidateTickets: false,
    canAccessAdminPanel: false,
    allowedDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
  },
];

const defaultUsers: User[] = [
  {
    id: 'user-admin',
    email: 'admin@test.com',
    password: 'password',
    roleId: 'role-admin',
    firstName: 'Админ',
    lastName: 'Системы',
    phone: '+7 900 123-45-67',
    company: 'TEXPO',
    position: 'Администратор',
    documents: [],
    paymentStatus: 'confirmed',
    ticketId: 'TICKET-ADMIN-001',
  },
  {
    id: 'user-1',
    email: 'user1@test.com',
    password: 'password',
    roleId: 'role-participant',
    firstName: 'Иван',
    lastName: 'Петров',
    phone: '+7 900 111-22-33',
    company: 'ООО Технологии',
    position: 'Менеджер',
    documents: [],
    paymentStatus: 'confirmed',
    ticketId: 'TICKET-USER-001',
  },
  {
    id: 'user-volunteer',
    email: 'volunteer@test.com',
    password: 'password',
    roleId: 'role-volunteer',
    firstName: 'Мария',
    lastName: 'Волонтерова',
    phone: '+7 900 555-66-77',
    company: 'TEXPO',
    position: 'Волонтер',
    documents: [],
    paymentStatus: 'confirmed',
    ticketId: 'TICKET-VOL-001',
  },
];

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [users, setUsers] = useState<User[]>(defaultUsers);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>(defaultRoles);
  const [ticketTemplate, setTicketTemplate] = useState<string | null>(null);

  const login = (email: string, password: string): boolean => {
    const user = users.find((u) => u.email === email && u.password === password);
    if (user) {
      setCurrentUser(user);
      return true;
    }
    return false;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const register = (userData: Partial<User>) => {
    const newUser: User = {
      id: `user-${Date.now()}`,
      email: userData.email || '',
      password: userData.password || 'password',
      roleId: userData.roleId || 'role-participant',
      firstName: userData.firstName || '',
      lastName: userData.lastName || '',
      phone: userData.phone || '',
      company: userData.company || '',
      position: userData.position || '',
      documents: userData.documents || [],
      paymentStatus: 'pending',
    };
    setUsers([...users, newUser]);
    setCurrentUser(newUser);
  };

  const uploadReceipt = (userId: string, receiptUrl: string) => {
    setUsers(
      users.map((user) =>
        user.id === userId
          ? { ...user, receiptUrl, paymentStatus: 'awaiting_verification' as const }
          : user
      )
    );
    if (currentUser?.id === userId) {
      setCurrentUser({ ...currentUser, receiptUrl, paymentStatus: 'awaiting_verification' });
    }
  };

  const updatePaymentStatus = (userId: string, status: User['paymentStatus']) => {
    setUsers(
      users.map((user) => {
        if (user.id === userId) {
          const updatedUser = { ...user, paymentStatus: status };
          if (status === 'confirmed' && !user.ticketId) {
            updatedUser.ticketId = `TICKET-${Date.now()}`;
          }
          return updatedUser;
        }
        return user;
      })
    );
    if (currentUser?.id === userId) {
      const updatedUser = { ...currentUser, paymentStatus: status };
      if (status === 'confirmed' && !currentUser.ticketId) {
        updatedUser.ticketId = `TICKET-${Date.now()}`;
      }
      setCurrentUser(updatedUser);
    }
  };

  const createRole = (role: Omit<Role, 'id'>) => {
    const newRole: Role = {
      ...role,
      id: `role-${Date.now()}`,
    };
    setRoles([...roles, newRole]);
  };

  const updateRole = (roleId: string, updates: Partial<Role>) => {
    setRoles(roles.map((role) => (role.id === roleId ? { ...role, ...updates } : role)));
  };

  const uploadTicketTemplate = (template: string) => {
    setTicketTemplate(template);
  };

  const getUserByTicketId = (ticketId: string): User | undefined => {
    return users.find((user) => user.ticketId === ticketId);
  };

  const validateEntry = (ticketId: string) => {
    setUsers(
      users.map((user) =>
        user.ticketId === ticketId ? { ...user, entryValidated: true } : user
      )
    );
  };

  return (
    <AppContext.Provider
      value={{
        users,
        currentUser,
        roles,
        ticketTemplate,
        login,
        logout,
        register,
        uploadReceipt,
        updatePaymentStatus,
        createRole,
        updateRole,
        uploadTicketTemplate,
        getUserByTicketId,
        validateEntry,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
