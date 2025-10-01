import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useApp } from '@/contexts/AppContext';
import { LogOut, CheckCircle, XCircle, Upload, Plus, Edit } from 'lucide-react';
import { toast } from 'sonner';

const Admin = () => {
  const navigate = useNavigate();
  const { currentUser, users, roles, updatePaymentStatus, createRole, updateRole, uploadTicketTemplate, logout } = useApp();
  const [newRole, setNewRole] = useState({
    name: '',
    canValidateTickets: false,
    canAccessAdminPanel: false,
    allowedDays: [] as string[],
  });
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);

  if (!currentUser) {
    navigate('/login');
    return null;
  }

  const userRole = roles.find((r) => r.id === currentUser.roleId);
  if (!userRole?.canAccessAdminPanel) {
    navigate('/dashboard');
    return null;
  }

  const pendingUsers = users.filter((u) => u.paymentStatus === 'awaiting_verification');

  const handleApprove = (userId: string) => {
    updatePaymentStatus(userId, 'confirmed');
    toast.success('Платеж подтвержден');
  };

  const handleReject = (userId: string) => {
    updatePaymentStatus(userId, 'rejected');
    toast.error('Платеж отклонен');
  };

  const handleCreateRole = () => {
    if (!newRole.name) {
      toast.error('Введите название роли');
      return;
    }
    createRole(newRole);
    toast.success('Роль создана');
    setNewRole({
      name: '',
      canValidateTickets: false,
      canAccessAdminPanel: false,
      allowedDays: [],
    });
  };

  const handleUpdateRole = (roleId: string) => {
    const role = roles.find((r) => r.id === roleId);
    if (role) {
      updateRole(roleId, role);
      toast.success('Роль обновлена');
      setEditingRoleId(null);
    }
  };

  const toggleDay = (day: string, forRole?: string) => {
    if (forRole) {
      const role = roles.find((r) => r.id === forRole);
      if (role) {
        const newDays = role.allowedDays.includes(day)
          ? role.allowedDays.filter((d) => d !== day)
          : [...role.allowedDays, day];
        updateRole(forRole, { allowedDays: newDays });
      }
    } else {
      setNewRole({
        ...newRole,
        allowedDays: newRole.allowedDays.includes(day)
          ? newRole.allowedDays.filter((d) => d !== day)
          : [...newRole.allowedDays, day],
      });
    }
  };

  const handleUploadTemplate = () => {
    const mockTemplate = `template-${Date.now()}.png`;
    uploadTicketTemplate(mockTemplate);
    toast.success('Шаблон загружен');
  };

  const handleLogout = () => {
    logout();
    toast.success('Вы вышли из системы');
    navigate('/');
  };

  const days = [
    { id: 'monday', label: 'ПН' },
    { id: 'tuesday', label: 'ВТ' },
    { id: 'wednesday', label: 'СР' },
    { id: 'thursday', label: 'ЧТ' },
    { id: 'friday', label: 'ПТ' },
    { id: 'saturday', label: 'СБ' },
    { id: 'sunday', label: 'ВС' },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto max-w-7xl px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Админ-панель</h1>
            <p className="text-sm text-muted-foreground">{currentUser.firstName} {currentUser.lastName}</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => navigate('/dashboard')} variant="outline">
              Личный кабинет
            </Button>
            <Button onClick={handleLogout} variant="outline">
              <LogOut className="w-4 h-4 mr-2" />
              Выйти
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto max-w-7xl px-4 py-8">
        <Tabs defaultValue="applications" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="applications">
              Заявки
              {pendingUsers.length > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {pendingUsers.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="roles">Управление ролями</TabsTrigger>
            <TabsTrigger value="template">Шаблон билета</TabsTrigger>
          </TabsList>

          <TabsContent value="applications" className="space-y-4">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>Заявки на подтверждение</CardTitle>
                <CardDescription>
                  Пользователи, ожидающие проверки платежа
                </CardDescription>
              </CardHeader>
              <CardContent>
                {pendingUsers.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    Нет заявок на проверку
                  </p>
                ) : (
                  <div className="space-y-4">
                    {pendingUsers.map((user) => (
                      <Card key={user.id} className="border-2">
                        <CardContent className="pt-6">
                          <div className="flex justify-between items-start gap-4">
                            <div className="flex-1">
                              <h3 className="font-semibold text-lg">
                                {user.firstName} {user.lastName}
                              </h3>
                              <p className="text-sm text-muted-foreground">{user.email}</p>
                              <p className="text-sm text-muted-foreground">{user.phone}</p>
                              {user.company && (
                                <p className="text-sm text-muted-foreground">
                                  {user.company} • {user.position}
                                </p>
                              )}
                              {user.receiptUrl && (
                                <p className="text-sm text-primary mt-2">
                                  Чек: {user.receiptUrl}
                                </p>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleApprove(user.id)}
                                size="sm"
                                className="bg-success hover:bg-success/90"
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Подтвердить
                              </Button>
                              <Button
                                onClick={() => handleReject(user.id)}
                                size="sm"
                                variant="destructive"
                              >
                                <XCircle className="w-4 h-4 mr-1" />
                                Отклонить
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="roles" className="space-y-4">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>Создать новую роль</CardTitle>
                <CardDescription>
                  Добавьте новую роль с настройками прав доступа
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="roleName">Название роли</Label>
                  <Input
                    id="roleName"
                    placeholder="Например: Спикер"
                    value={newRole.name}
                    onChange={(e) => setNewRole({ ...newRole, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="canValidate"
                      checked={newRole.canValidateTickets}
                      onCheckedChange={(checked) =>
                        setNewRole({ ...newRole, canValidateTickets: !!checked })
                      }
                    />
                    <Label htmlFor="canValidate">Может валидировать билеты</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="canAdmin"
                      checked={newRole.canAccessAdminPanel}
                      onCheckedChange={(checked) =>
                        setNewRole({ ...newRole, canAccessAdminPanel: !!checked })
                      }
                    />
                    <Label htmlFor="canAdmin">Доступ к админ-панели</Label>
                  </div>
                </div>
                <div>
                  <Label>Разрешенные дни посещения</Label>
                  <div className="flex gap-2 mt-2">
                    {days.map((day) => (
                      <Button
                        key={day.id}
                        variant={newRole.allowedDays.includes(day.id) ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => toggleDay(day.id)}
                      >
                        {day.label}
                      </Button>
                    ))}
                  </div>
                </div>
                <Button onClick={handleCreateRole}>
                  <Plus className="w-4 h-4 mr-2" />
                  Создать роль
                </Button>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>Существующие роли</CardTitle>
                <CardDescription>
                  Управление правами и настройками ролей
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {roles.map((role) => (
                  <Card key={role.id} className="border-2">
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold text-lg">{role.name}</h3>
                          <div className="flex gap-2 mt-2">
                            {role.canValidateTickets && (
                              <Badge variant="secondary">Валидация билетов</Badge>
                            )}
                            {role.canAccessAdminPanel && (
                              <Badge variant="secondary">Админ-панель</Badge>
                            )}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setEditingRoleId(editingRoleId === role.id ? null : role.id)
                          }
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Редактировать
                        </Button>
                      </div>

                      {editingRoleId === role.id && (
                        <div className="space-y-4 pt-4 border-t">
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id={`validate-${role.id}`}
                                checked={role.canValidateTickets}
                                onCheckedChange={(checked) =>
                                  updateRole(role.id, { canValidateTickets: !!checked })
                                }
                              />
                              <Label htmlFor={`validate-${role.id}`}>Может валидировать билеты</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id={`admin-${role.id}`}
                                checked={role.canAccessAdminPanel}
                                onCheckedChange={(checked) =>
                                  updateRole(role.id, { canAccessAdminPanel: !!checked })
                                }
                              />
                              <Label htmlFor={`admin-${role.id}`}>Доступ к админ-панели</Label>
                            </div>
                          </div>
                          <div>
                            <Label>Разрешенные дни</Label>
                            <div className="flex gap-2 mt-2">
                              {days.map((day) => (
                                <Button
                                  key={day.id}
                                  variant={role.allowedDays.includes(day.id) ? 'default' : 'outline'}
                                  size="sm"
                                  onClick={() => toggleDay(day.id, role.id)}
                                >
                                  {day.label}
                                </Button>
                              ))}
                            </div>
                          </div>
                          <Button size="sm" onClick={() => handleUpdateRole(role.id)}>
                            Сохранить изменения
                          </Button>
                        </div>
                      )}

                      <div>
                        <Label className="text-sm text-muted-foreground">Разрешенные дни:</Label>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {role.allowedDays.map((day) => (
                            <Badge key={day} variant="outline" className="text-xs">
                              {days.find((d) => d.id === day)?.label}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="template">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>Шаблон билета</CardTitle>
                <CardDescription>
                  Загрузите изображение для фона билета
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={handleUploadTemplate}>
                  <Upload className="w-4 h-4 mr-2" />
                  Загрузить шаблон
                </Button>
                <p className="text-sm text-muted-foreground">
                  Рекомендуемый размер: 800x400 пикселей
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;
