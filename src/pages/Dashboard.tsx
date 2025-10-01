import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useApp } from '@/contexts/AppContext';
import { LogOut, Upload, QrCode, CheckCircle, Clock, XCircle, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import QRCode from 'react-qr-code';

const Dashboard = () => {
  const navigate = useNavigate();
  const { currentUser, logout, uploadReceipt, roles } = useApp();

  if (!currentUser) {
    navigate('/login');
    return null;
  }

  const handleLogout = () => {
    logout();
    toast.success('Вы вышли из системы');
    navigate('/');
  };

  const handleUploadReceipt = () => {
    const mockReceiptUrl = `receipt-${Date.now()}.jpg`;
    uploadReceipt(currentUser.id, mockReceiptUrl);
    toast.success('Чек загружен и отправлен на проверку');
  };

  const userRole = roles.find((r) => r.id === currentUser.roleId);

  const getStatusInfo = () => {
    switch (currentUser.paymentStatus) {
      case 'pending':
        return {
          icon: Clock,
          label: 'Ожидание оплаты',
          color: 'bg-warning/10 text-warning border-warning/20',
          description: 'Пожалуйста, загрузите чек об оплате',
        };
      case 'awaiting_verification':
        return {
          icon: AlertCircle,
          label: 'На проверке',
          color: 'bg-primary/10 text-primary border-primary/20',
          description: 'Администратор проверяет ваш платеж',
        };
      case 'confirmed':
        return {
          icon: CheckCircle,
          label: 'Оплата подтверждена',
          color: 'bg-success/10 text-success border-success/20',
          description: 'Ваш билет готов',
        };
      case 'rejected':
        return {
          icon: XCircle,
          label: 'Оплата отклонена',
          color: 'bg-destructive/10 text-destructive border-destructive/20',
          description: 'Пожалуйста, загрузите корректный чек',
        };
    }
  };

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto max-w-6xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Личный кабинет</h1>
          <Button onClick={handleLogout} variant="outline">
            <LogOut className="w-4 h-4 mr-2" />
            Выйти
          </Button>
        </div>
      </header>

      <div className="container mx-auto max-w-6xl px-4 py-8 space-y-6">
        {/* User Info */}
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-2xl">
                  {currentUser.firstName} {currentUser.lastName}
                </CardTitle>
                <CardDescription className="mt-2 space-y-1">
                  <p>{currentUser.email}</p>
                  <p>{currentUser.phone}</p>
                  {currentUser.company && <p>{currentUser.company} • {currentUser.position}</p>}
                </CardDescription>
              </div>
              <Badge variant="secondary" className="text-sm">
                {userRole?.name}
              </Badge>
            </div>
          </CardHeader>
        </Card>

        {/* Payment Status */}
        <Card className={`shadow-lg border-2 ${statusInfo.color}`}>
          <CardHeader>
            <div className="flex items-center gap-3">
              <StatusIcon className="w-8 h-8" />
              <div>
                <CardTitle>{statusInfo.label}</CardTitle>
                <CardDescription>{statusInfo.description}</CardDescription>
              </div>
            </div>
          </CardHeader>
          {currentUser.paymentStatus !== 'confirmed' && (
            <CardContent>
              {(currentUser.paymentStatus === 'pending' || currentUser.paymentStatus === 'rejected') && (
                <Button onClick={handleUploadReceipt} className="w-full sm:w-auto">
                  <Upload className="w-4 h-4 mr-2" />
                  Загрузить чек
                </Button>
              )}
              {currentUser.receiptUrl && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Чек загружен: {currentUser.receiptUrl}
                </p>
              )}
            </CardContent>
          )}
        </Card>

        {/* Ticket */}
        {currentUser.paymentStatus === 'confirmed' && currentUser.ticketId && (
          <Card className="shadow-lg">
            <CardHeader>
              <div className="flex items-center gap-2">
                <QrCode className="w-6 h-6 text-primary" />
                <CardTitle>Ваш билет</CardTitle>
              </div>
              <CardDescription>
                Покажите этот QR-код на входе
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center space-y-4">
              <div className="bg-white p-4 rounded-lg">
                <QRCode value={currentUser.ticketId} size={200} />
              </div>
              <div className="text-center space-y-2">
                <p className="font-mono text-sm text-muted-foreground">
                  {currentUser.ticketId}
                </p>
                {userRole && (
                  <div className="mt-4 p-4 bg-muted rounded-lg">
                    <p className="text-sm font-medium mb-2">Разрешенные дни посещения:</p>
                    <div className="flex flex-wrap gap-2 justify-center">
                      {userRole.allowedDays.map((day) => (
                        <Badge key={day} variant="secondary">
                          {day === 'monday' && 'Понедельник'}
                          {day === 'tuesday' && 'Вторник'}
                          {day === 'wednesday' && 'Среда'}
                          {day === 'thursday' && 'Четверг'}
                          {day === 'friday' && 'Пятница'}
                          {day === 'saturday' && 'Суббота'}
                          {day === 'sunday' && 'Воскресенье'}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Links */}
        {userRole?.canAccessAdminPanel && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Быстрые ссылки</CardTitle>
            </CardHeader>
            <CardContent className="flex gap-4">
              <Button onClick={() => navigate('/admin')} variant="outline">
                Админ-панель
              </Button>
              {userRole?.canValidateTickets && (
                <Button onClick={() => navigate('/validate')} variant="outline">
                  Веб-сканер
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {userRole?.canValidateTickets && !userRole.canAccessAdminPanel && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Быстрые ссылки</CardTitle>
            </CardHeader>
            <CardContent>
              <Button onClick={() => navigate('/validate')} variant="outline">
                Веб-сканер
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
