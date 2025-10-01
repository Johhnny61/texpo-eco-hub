import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useApp } from '@/contexts/AppContext';
import { QrCode, CheckCircle, XCircle, AlertCircle, LogOut, Search } from 'lucide-react';
import { toast } from 'sonner';

const Validate = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser, getUserByTicketId, validateEntry, roles, logout } = useApp();
  const [ticketId, setTicketId] = useState('');
  const [scannedUser, setScannedUser] = useState<ReturnType<typeof getUserByTicketId>>(undefined);

  useEffect(() => {
    const ticket = searchParams.get('ticket');
    if (ticket) {
      setTicketId(ticket);
      handleValidate(ticket);
    }
  }, [searchParams]);

  const handleValidate = (ticket?: string) => {
    const id = ticket || ticketId;
    if (!id) {
      toast.error('Введите номер билета');
      return;
    }

    const user = getUserByTicketId(id);
    setScannedUser(user);

    if (!user) {
      toast.error('Билет не найден');
    }
  };

  const handleConfirmEntry = () => {
    if (scannedUser?.ticketId) {
      validateEntry(scannedUser.ticketId);
      toast.success('Вход подтвержден');
      setScannedUser({ ...scannedUser, entryValidated: true });
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Вы вышли из системы');
    navigate('/');
  };

  const userRole = currentUser ? roles.find((r) => r.id === currentUser.roleId) : null;
  const scannedUserRole = scannedUser ? roles.find((r) => r.id === scannedUser.roleId) : null;

  const canViewFullInfo = currentUser && (userRole?.canValidateTickets || userRole?.canAccessAdminPanel);

  // Check if entry is allowed today
  const getCurrentDay = () => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  };

  const isEntryAllowed = scannedUserRole?.allowedDays.includes(getCurrentDay());

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto max-w-4xl px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Веб-сканер билетов</h1>
            {currentUser && (
              <p className="text-sm text-muted-foreground">
                {currentUser.firstName} {currentUser.lastName}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {currentUser && (
              <>
                <Button onClick={() => navigate('/dashboard')} variant="outline">
                  Личный кабинет
                </Button>
                <Button onClick={handleLogout} variant="outline">
                  <LogOut className="w-4 h-4 mr-2" />
                  Выйти
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="container mx-auto max-w-4xl px-4 py-8 space-y-6">
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <QrCode className="w-6 h-6 text-primary" />
              <CardTitle>Сканировать билет</CardTitle>
            </div>
            <CardDescription>
              Введите номер билета или отсканируйте QR-код
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="ticketId">Номер билета</Label>
              <div className="flex gap-2">
                <Input
                  id="ticketId"
                  placeholder="TICKET-XXX-XXX"
                  value={ticketId}
                  onChange={(e) => setTicketId(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleValidate()}
                />
                <Button onClick={() => handleValidate()}>
                  <Search className="w-4 h-4 mr-2" />
                  Проверить
                </Button>
              </div>
            </div>

            <div className="text-sm text-muted-foreground">
              <p>Для теста используйте один из номеров:</p>
              <ul className="mt-2 space-y-1">
                <li>• TICKET-ADMIN-001</li>
                <li>• TICKET-USER-001</li>
                <li>• TICKET-VOL-001</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {scannedUser && (
          <Card className={`shadow-lg border-2 ${
            scannedUser.paymentStatus !== 'confirmed'
              ? 'border-destructive/50'
              : scannedUser.entryValidated
              ? 'border-muted'
              : isEntryAllowed
              ? 'border-success/50'
              : 'border-warning/50'
          }`}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {scannedUser.paymentStatus !== 'confirmed' ? (
                    <XCircle className="w-8 h-8 text-destructive" />
                  ) : scannedUser.entryValidated ? (
                    <CheckCircle className="w-8 h-8 text-muted-foreground" />
                  ) : isEntryAllowed ? (
                    <CheckCircle className="w-8 h-8 text-success" />
                  ) : (
                    <AlertCircle className="w-8 h-8 text-warning" />
                  )}
                  <div>
                    <CardTitle>
                      {scannedUser.paymentStatus !== 'confirmed'
                        ? 'Билет недействителен'
                        : scannedUser.entryValidated
                        ? 'Вход уже подтвержден'
                        : isEntryAllowed
                        ? 'Билет действителен'
                        : 'Вход не разрешен сегодня'}
                    </CardTitle>
                    <CardDescription>
                      {scannedUser.paymentStatus !== 'confirmed'
                        ? 'Оплата не подтверждена'
                        : scannedUser.entryValidated
                        ? 'Этот билет уже был использован'
                        : isEntryAllowed
                        ? 'Владелец может пройти на выставку'
                        : 'Роль не имеет доступа в этот день'}
                    </CardDescription>
                  </div>
                </div>
                {scannedUserRole && (
                  <Badge variant="secondary">{scannedUserRole.name}</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {canViewFullInfo ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Имя</p>
                      <p className="font-medium">
                        {scannedUser.firstName} {scannedUser.lastName}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Email</p>
                      <p className="font-medium">{scannedUser.email}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Телефон</p>
                      <p className="font-medium">{scannedUser.phone}</p>
                    </div>
                    {scannedUser.company && (
                      <div>
                        <p className="text-muted-foreground">Компания</p>
                        <p className="font-medium">{scannedUser.company}</p>
                      </div>
                    )}
                  </div>

                  {scannedUserRole && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Разрешенные дни:</p>
                      <div className="flex flex-wrap gap-2">
                        {scannedUserRole.allowedDays.map((day) => (
                          <Badge
                            key={day}
                            variant={day === getCurrentDay() ? 'default' : 'outline'}
                            className="text-xs"
                          >
                            {day === 'monday' && 'ПН'}
                            {day === 'tuesday' && 'ВТ'}
                            {day === 'wednesday' && 'СР'}
                            {day === 'thursday' && 'ЧТ'}
                            {day === 'friday' && 'ПТ'}
                            {day === 'saturday' && 'СБ'}
                            {day === 'sunday' && 'ВС'}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {scannedUser.paymentStatus === 'confirmed' &&
                    !scannedUser.entryValidated &&
                    isEntryAllowed && (
                      <Button onClick={handleConfirmEntry} className="w-full bg-success hover:bg-success/90">
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Подтвердить вход
                      </Button>
                    )}
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-muted-foreground">
                    {scannedUser.paymentStatus === 'confirmed'
                      ? 'Билет действителен'
                      : 'Билет недействителен'}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Войдите в систему для просмотра полной информации
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Validate;
