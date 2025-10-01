import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { LogOut, Upload, CheckCircle, Clock, XCircle, AlertCircle } from 'lucide-react';
import QRCode from 'react-qr-code';

const AddPaymentForm = ({ profileId, onAdded }: { profileId: string; onAdded: () => void }) => {
  const [amount, setAmount] = useState<number>(0);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleAdd = async () => {
    if (!amount || amount <= 0 || !file) {
      toast({ title: 'Ошибка', description: 'Укажите сумму и загрузите чек', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${profileId}/payments/${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('documents').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(fileName);
      const { error } = await supabase.from('payments').insert({ participant_id: profileId, amount, file_url: publicUrl });
      if (error) throw error;
      toast({ title: 'Добавлено', description: 'Платёж сохранён' });
      setAmount(0); setFile(null); onAdded();
    } catch (e: any) {
      toast({ title: 'Ошибка', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border-t pt-4">
      <div className="text-sm text-muted-foreground mb-2">Добавить оплату</div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Input inputMode="numeric" pattern="[0-9]*" value={amount || ''} onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, '')))} placeholder="Сумма" />
        <Input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <Button onClick={handleAdd} disabled={saving}>Добавить</Button>
      </div>
    </div>
  );
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [stages, setStages] = useState<any[]>([]);
  const [participantStages, setParticipantStages] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStage, setSelectedStage] = useState<any>(null);
  const [stageData, setStageData] = useState({ comment: '', file: null as File | null });
  const [lastError, setLastError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
    const ch = supabase
      .channel('dashboard_rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'participant_stages' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stages' }, () => loadData())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Load profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      setProfile(profileData);

      // Load stages
      const { data: stagesData, error: stagesErr } = await supabase
        .from('stages')
        .select('*')
        .eq('is_active', true)
        .order('order_index');
      if (stagesErr) setLastError(stagesErr.message);
      setStages(stagesData || []);

      // Load participant stages
      const { data: participantStagesData, error: psErr } = await supabase
        .from('participant_stages')
        .select('*, stages(*)')
        .eq('participant_id', user.id);
      if (psErr) setLastError(psErr.message);
      setParticipantStages(participantStagesData || []);

      // Load payments
      const { data: paymentsData } = await supabase
        .from('payments')
        .select('*')
        .eq('participant_id', user.id)
        .order('created_at', { ascending: false });
      setPayments(paymentsData || []);

    } catch (error) {
      console.error('Error loading data:', error);
      setLastError(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  };

  // removed subscribeToNotifications for users

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const handleSubmitStage = async () => {
    if (!selectedStage || !profile) return;

    try {
      let fileUrl = null;

      // Upload file if exists
      if (stageData.file) {
        const fileExt = stageData.file.name.split('.').pop();
        const fileName = `${profile.id}/${selectedStage.id}/${Date.now()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(fileName, stageData.file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('documents')
          .getPublicUrl(fileName);
        
        fileUrl = publicUrl;
      }

      // Create or update participant stage
      const { error } = await supabase
        .from('participant_stages')
        .upsert({
          participant_id: profile.id,
          stage_id: selectedStage.id,
          status: 'in_review',
          submitted_data: {
            comment: stageData.comment,
            file_url: fileUrl,
          },
          submitted_at: new Date().toISOString(),
        });

      if (error) throw error;

      toast({
        title: 'Успешно!',
        description: 'Данные отправлены на проверку',
      });

      setSelectedStage(null);
      setStageData({ comment: '', file: null });
      loadData();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getStageStatus = (stage: any) => {
    const participantStage = participantStages.find((ps) => ps.stage_id === stage.id);
    if (!participantStage) return 'pending';
    return participantStage.status;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'in_review':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'approved':
        return 'Подтверждено';
      case 'in_review':
        return 'На проверке';
      case 'rejected':
        return 'Отклонено';
      default:
        return 'Ожидает';
    }
  };

  const isAdmin = profile?.role === 'admin';
  const allStagesApproved = isAdmin ? true : stages.every((stage) => getStageStatus(stage) === 'approved');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5">
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-primary">TEXPO</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {profile?.first_name} {profile?.last_name}
            </span>
            <Badge>{profile?.role}</Badge>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Выйти
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Diagnostics */}
        {(lastError || stages.length === 0) && (
          <Card>
            <CardHeader>
              <CardTitle>Диагностика</CardTitle>
              <CardDescription>Помощь в настройке, если данные не отображаются</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {lastError && (
                <div className="p-2 rounded border text-destructive border-destructive/30">Ошибка: {lastError}</div>
              )}
              {stages.length === 0 && (
                <div className="p-2 rounded border border-yellow-300">В таблице stages нет активных этапов. Добавьте их в Supabase или через админ‑панель.</div>
              )}
              <div className="text-muted-foreground">
                Текущий пользователь: <strong>{profile?.email || '—'}</strong>; Роль: <strong>{profile?.role || '—'}</strong>;
                Этапов: <strong>{stages.length}</strong>; Ваших записей этапов: <strong>{participantStages.length}</strong>.
              </div>
            </CardContent>
          </Card>
        )}
        {/* Notifications removed for users */}

        {/* Summary when all approved */}
        {allStagesApproved && profile && (
          <Card>
            <CardHeader>
              <CardTitle>Ваш профиль и оплата</CardTitle>
              <CardDescription>Данные профиля и статус оплаты</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground">ФИО</div>
                  <div className="font-medium">{profile.first_name} {profile.last_name}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Компания</div>
                  <div className="font-medium">{profile.company}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Бренд</div>
                  <div className="font-medium">{profile.brand}</div>
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-2">Платежи</div>
                <div className="space-y-2">
                  {payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between border rounded p-2">
                      <div>Сумма: {p.amount}</div>
                      {p.file_url && <a className="text-primary hover:underline" href={p.file_url} target="_blank" rel="noopener noreferrer">Чек</a>}
                    </div>
                  ))}
                  {payments.length === 0 && <div className="text-sm text-muted-foreground">Платежей пока нет</div>}
                </div>
              </div>
              <AddPaymentForm profileId={profile.id} onAdded={loadData} />
            </CardContent>
          </Card>
        )}

        {/* Stages Progress (hidden for admins) */}
        {!isAdmin && !allStagesApproved && (
          <Card>
            <CardHeader>
              <CardTitle>Прогресс регистрации</CardTitle>
              <CardDescription>Выполните все этапы для получения билета</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {stages.map((stage) => {
                const status = getStageStatus(stage);
                const participantStage = participantStages.find((ps) => ps.stage_id === stage.id);

                return (
                  <div key={stage.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(status)}
                        <div>
                          <div className="font-semibold">{stage.name}</div>
                          <div className="text-sm text-muted-foreground">{stage.description}</div>
                        </div>
                      </div>
                      <Badge variant={status === 'approved' ? 'default' : 'secondary'}>
                        {getStatusLabel(status)}
                      </Badge>
                    </div>

                    {participantStage?.admin_comment && status === 'rejected' && (
                      <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm">
                        <strong>Комментарий администратора:</strong> {participantStage.admin_comment}
                      </div>
                    )}

                    {status === 'pending' || status === 'rejected' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        onClick={() => setSelectedStage(stage)}
                      >
                        Отправить данные
                      </Button>
                    ) : null}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* QR Code Ticket */}
        {allStagesApproved && profile && (
          <Card>
            <CardHeader>
              <CardTitle>Ваш билет</CardTitle>
              <CardDescription>Покажите этот QR-код на входе</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center">
              <div className="bg-white p-6 rounded-lg shadow-lg">
                <QRCode value={`${window.location.origin}/validate?ticket=${profile.id}`} size={200} />
              </div>
              <div className="mt-4 text-center">
                <div className="font-semibold">
                  {profile.first_name} {profile.last_name}
                </div>
                <div className="text-sm text-muted-foreground">{profile.company}</div>
                <Badge className="mt-2">{profile.role}</Badge>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Submit Stage Modal */}
      {selectedStage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle>{selectedStage.name}</CardTitle>
              <CardDescription>{selectedStage.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Комментарий</Label>
                <Textarea
                  value={stageData.comment}
                  onChange={(e) => setStageData({ ...stageData, comment: e.target.value })}
                  placeholder="Дополнительная информация..."
                />
              </div>

              <div className="space-y-2">
                <Label>Файл (опционально)</Label>
                <Input
                  type="file"
                  onChange={(e) => setStageData({ ...stageData, file: e.target.files?.[0] || null })}
                />
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setSelectedStage(null)} className="flex-1">
                  Отмена
                </Button>
                <Button onClick={handleSubmitStage} className="flex-1">
                  <Upload className="h-4 w-4 mr-2" />
                  Отправить
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
