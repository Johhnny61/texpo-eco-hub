import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
// --- ИЗМЕНЕНИЕ: Добавлены компоненты для выпадающего списка ---
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { LogOut, Plus, Check, X, UserPlus, Save } from 'lucide-react';

type UserRole = 'standard' | 'vip' | 'admin' | 'volunteer';
const allowedRoles: UserRole[] = ['standard', 'vip', 'admin', 'volunteer'];

export default function Admin() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [participants, setParticipants] = useState<any[]>([]);
  const [stages, setStages] = useState<any[]>([]);
  const [participantStages, setParticipantStages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newStage, setNewStage] = useState({ name: '', description: '' });
  const [newVolunteer, setNewVolunteer] = useState({ email: '', password: '', firstName: '', lastName: '' });
  const [reviewStage, setReviewStage] = useState<any>(null);
  const [reviewComment, setReviewComment] = useState('');
  const [settings, setSettings] = useState<{ max_participants: number }>({ max_participants: 4 });
  const [savingSettings, setSavingSettings] = useState(false);
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);
  const [paymentsMap, setPaymentsMap] = useState<Record<string, number>>({});
  const [tariffMap, setTariffMap] = useState<Record<string, 'standard' | 'vip'>>({});
  const [editUser, setEditUser] = useState<any>(null);
  // --- ИЗМЕНЕНИЕ: Используем более строгий тип UserRole ---
  const [editForm, setEditForm] = useState<{ phone: string; company: string; role: UserRole }>({ phone: '', company: '', role: 'standard' });
  const [showCreateParticipant, setShowCreateParticipant] = useState(false);
  const [newParticipant, setNewParticipant] = useState<{ email: string; password: string; role: 'standard' | 'vip' }>({ email: '', password: '', role: 'standard' });
  const [viewUser, setViewUser] = useState<any>(null);
  const [viewPayments, setViewPayments] = useState<any[]>([]);
  const [viewRegData, setViewRegData] = useState<any>(null);

  useEffect(() => {
    loadData();
    // realtime subscriptions for admin lists
    const ch = supabase
      .channel('admin_rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'participant_stages' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, () => loadData())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const loadData = async () => {
    try {
      // Load all participants
      const { data: participantsData } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      setParticipants(participantsData || []);

      // Load stages
      const { data: stagesData } = await supabase
        .from('stages')
        .select('*')
        .order('order_index');
      setStages(stagesData || []);

      // Load participant stages with profile info
      const { data: participantStagesData } = await supabase
        .from('participant_stages')
        .select('*, stages(*), profiles!participant_stages_participant_id_fkey(*)')
        .eq('status', 'in_review');
      setParticipantStages(participantStagesData || []);

      // Load settings
      const { data: settingsRows } = await (supabase as any)
        .from('settings')
        .select('key, value');
      const s = Object.fromEntries((settingsRows || []).map((r: any) => [r.key, r.value?.value]));
      setSettings({ max_participants: s.max_participants ?? 4 });

      // Load payments and aggregate per participant
      const { data: paymentsRows } = await (supabase as any)
        .from('payments')
        .select('participant_id, amount');
      const pm: Record<string, number> = {};
      (paymentsRows || []).forEach((r: any) => {
        pm[r.participant_id] = (pm[r.participant_id] || 0) + Number(r.amount || 0);
      });
      setPaymentsMap(pm);

      // Load tariffs from participant_stages (registration stage)
      const { data: regRows } = await supabase
        .from('participant_stages')
        .select('participant_id, submitted_data, stages(name)');
      const tm: Record<string, 'standard' | 'vip'> = {};
      (regRows || []).forEach((r: any) => {
        const t = r?.submitted_data?.tariff;
        if (t === 'vip' || t === 'standard') tm[r.participant_id] = t;
      });
      setTariffMap(tm);

    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSavingSettings(true);
    try {
      const { error } = await (supabase as any)
        .from('settings')
        .upsert({ key: 'max_participants', value: { value: settings.max_participants } });
      if (error) throw error;
      toast({ title: 'Сохранено', description: 'Настройки обновлены' });
    } catch (e: any) {
      toast({ title: 'Ошибка', description: e.message, variant: 'destructive' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const handleCreateStage = async () => {
    if (!newStage.name) {
      toast({
        title: 'Ошибка',
        description: 'Введите название этапа',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('stages')
        .insert({
          name: newStage.name,
          description: newStage.description,
          order_index: stages.length + 1,
        });

      if (error) throw error;

      toast({
        title: 'Успешно!',
        description: 'Этап создан',
      });

      setNewStage({ name: '', description: '' });
      loadData();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleReviewStage = async (approve: boolean) => {
    if (!reviewStage) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error: updateError } = await supabase
        .from('participant_stages')
        .update({
          status: approve ? 'approved' : 'rejected',
          admin_comment: reviewComment,
          reviewed_at: new Date().toISOString(),
          reviewed_by: user?.id,
        })
        .eq('id', reviewStage.id);

      if (updateError) throw updateError;

      // Create notification
      const { error: notifError } = await supabase
        .from('notifications')
        .insert({
          user_id: reviewStage.participant_id,
          title: approve ? 'Этап подтвержден' : 'Этап отклонен',
          message: approve 
            ? `Ваш этап "${reviewStage.stages.name}" был подтвержден`
            : `Ваш этап "${reviewStage.stages.name}" был отклонен. Комментарий: ${reviewComment}`,
          type: approve ? 'approval' : 'rejection',
          related_stage_id: reviewStage.id,
        });

      if (notifError) throw notifError;

      toast({
        title: 'Успешно!',
        description: approve ? 'Этап подтвержден' : 'Этап отклонен',
      });

      setReviewStage(null);
      setReviewComment('');
      loadData();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const renderSubmittedData = (ps: any) => {
    const data = ps?.submitted_data || {};
    const stageName = ps?.stages?.name || '';
    return (
      <div className="space-y-3 text-sm">
        {/* Registration */}
        {(stageName.includes('Регистрация') || data.fullName || data.company) && (
          <div className="border rounded p-3">
            <div className="font-semibold mb-2">Данные регистрации</div>
            {data.fullName && (<div><span className="text-muted-foreground">ФИО: </span>{data.fullName}</div>)}
            {data.company && (<div><span className="text-muted-foreground">Компания: </span>{data.company}</div>)}
            {data.tariff && (<div><span className="text-muted-foreground">Тариф: </span>{data.tariff}</div>)}
            {data.place && (<div><span className="text-muted-foreground">Место: </span>{data.place}</div>)}
          </div>
        )}

        {/* Payment */}
        {(stageName.includes('Оплата') || data.amount || data.paymentsCount) && (
          <div className="border rounded p-3">
            <div className="font-semibold mb-2">Оплата</div>
            {data.amount && (<div><span className="text-muted-foreground">Сумма: </span>{data.amount}</div>)}
            {data.paymentsCount && (<div><span className="text-muted-foreground">Кол-во платежей: </span>{data.paymentsCount}</div>)}
            {Array.isArray(data.files) && data.files.length > 0 && (
              <div className="space-y-1 mt-2">
                {data.files.map((u: string, i: number) => (
                  <div key={i}>
                    <a href={u} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Файл {i+1}</a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Participants/data */}
        {(stageName.includes('Заполнение данных') || data.participants || data.brand) && (
          <div className="border rounded p-3">
            <div className="font-semibold mb-2">Данные участника</div>
            {data.brand && (<div><span className="text-muted-foreground">Бренд: </span>{data.brand}</div>)}
            {data.logoUrl && (
              <div className="mt-2">
                <a href={data.logoUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Логотип</a>
              </div>
            )}
            {Array.isArray(data.participants) && data.participants.length > 0 && (
              <div className="mt-2 space-y-2">
                {data.participants.map((p: any, i: number) => (
                  <div key={i} className="border rounded p-2">
                    <div><span className="text-muted-foreground">ФИО: </span>{p.fullName || '—'}</div>
                    <div><span className="text-muted-foreground">Телефон: </span>{p.phone || '—'}</div>
                    <div><span className="text-muted-foreground">Email: </span>{p.email || '—'}</div>
                    <div><span className="text-muted-foreground">Должность: </span>{p.position || '—'}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const handleCreateVolunteer = async () => {
    if (!newVolunteer.email || !newVolunteer.password || !newVolunteer.firstName || !newVolunteer.lastName) {
      toast({
        title: 'Ошибка',
        description: 'Заполните все поля',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: newVolunteer.email,
        password: newVolunteer.password,
        options: {
          data: {
            first_name: newVolunteer.firstName,
            last_name: newVolunteer.lastName,
            role: 'volunteer',
          },
        },
      });

      if (error) throw error;

      toast({
        title: 'Успешно!',
        description: 'Волонтёр добавлен',
      });

      setNewVolunteer({ email: '', password: '', firstName: '', lastName: '' });
      loadData();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getParticipantStageStatus = (participantId: string, stageId: string) => {
    const allParticipantStages = participantStages.filter(
      (ps) => ps.participant_id === participantId
    );
    
    const ps = allParticipantStages.find((ps) => ps.stage_id === stageId);
    return ps?.status || 'pending';
  };

  const getTotalDue = (participantId: string) => (tariffMap[participantId] === 'vip' ? 250000 : 150000);
  const getRemaining = (participantId: string) => Math.max(0, getTotalDue(participantId) - (paymentsMap[participantId] || 0));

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
          <h1 className="text-2xl font-bold text-primary">TEXPO - Админ панель</h1>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Выйти
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <Tabs defaultValue="participants" className="space-y-6">
          <TabsList>
            <TabsTrigger value="participants">Участники</TabsTrigger>
            <TabsTrigger value="reviews">На проверке ({participantStages.length})</TabsTrigger>
            <TabsTrigger value="stages">Этапы</TabsTrigger>
            <TabsTrigger value="volunteers">Волонтёры</TabsTrigger>
            <TabsTrigger value="settings">Настройки</TabsTrigger>
          </TabsList>

          <TabsContent value="participants">
            <Card>
              <CardHeader>
                <CardTitle>Все участники</CardTitle>
                <CardDescription>Список всех зарегистрированных участников</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Имя</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Телефон</TableHead>
                      <TableHead>Компания</TableHead>
                      <TableHead>Тариф</TableHead>
                      <TableHead>Общая сумма</TableHead>
                      <TableHead>Оплачено</TableHead>
                      <TableHead>Остаток</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {participants
                      .filter((p) => p.role !== 'admin' && p.role !== 'volunteer')
                      .map((participant) => {
                        const remaining = getRemaining(participant.id);
                        const paid = paymentsMap[participant.id] || 0;
                        const highlightClass = paid > 0 && remaining > 0
                          ? 'border-2 border-red-300'
                          : remaining === 0 && paid > 0
                          ? 'border-2 border-green-300'
                          : '';
                        const tariff = tariffMap[participant.id] || 'standard';
                        const totalDue = getTotalDue(participant.id);
                        return (
                        <TableRow key={participant.id} className={highlightClass}>
                          <TableCell>
                            <button className="text-left hover:underline" onClick={async () => {
                              setViewUser(participant);
                              const { data: pays } = await (supabase as any)
                                .from('payments')
                                .select('*')
                                .eq('participant_id', participant.id)
                                .order('created_at', { ascending: false });
                              setViewPayments(pays || []);
                              const { data: regs } = await supabase
                                .from('participant_stages')
                                .select('submitted_data, stages(name)')
                                .eq('participant_id', participant.id);
                              const regRow = (regs || []).find((r: any) => String(r?.stages?.name || '').includes('Регистрация'));
                              setViewRegData(regRow?.submitted_data || null);
                            }}>
                              {participant.first_name} {participant.last_name}
                            </button>
                          </TableCell>
                          <TableCell>{participant.email}</TableCell>
                          <TableCell>{participant.phone || '—'}</TableCell>
                          <TableCell>{participant.company}</TableCell>
                          <TableCell><Badge>{tariff}</Badge></TableCell>
                          <TableCell>{new Intl.NumberFormat('ru-RU').format(totalDue)}</TableCell>
                          <TableCell>{new Intl.NumberFormat('ru-RU').format(paid)}</TableCell>
                          <TableCell>{new Intl.NumberFormat('ru-RU').format(remaining)}</TableCell>
                          <TableCell>
                            <Button variant="outline" size="sm" onClick={() => {
                              setEditUser(participant);
                              const allowed = ['standard','vip','admin','volunteer'] as const;
                              const r = allowed.includes(participant.role as any) ? (participant.role as typeof allowed[number]) : 'standard';
                              setEditForm({ phone: participant.phone || '', company: participant.company || '', role: r as any });
                            }}>Редактировать</Button>
                          </TableCell>
                        </TableRow>
                      );})}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reviews">
            <Card>
              <CardHeader>
                <CardTitle>Заявки на проверке</CardTitle>
                <CardDescription>Этапы, ожидающие вашего решения</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {participantStages.map((ps) => (
                  <div key={ps.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="font-semibold">
                          {(ps.profiles?.first_name || '')} {(ps.profiles?.last_name || '')}
                        </div>
                        <div className="text-sm text-muted-foreground">{ps.profiles?.company || '—'}</div>
                        <div className="text-sm font-medium mt-1">{ps.stages?.name || '—'}</div>
                      </div>
                      <Badge>{ps.profiles?.role || '—'}</Badge>
                    </div>

                    {ps.submitted_data?.comment && (
                      <div className="p-2 bg-muted rounded mb-2 text-sm">
                        <strong>Комментарий:</strong> {ps.submitted_data.comment}
                      </div>
                    )}

                    {ps.submitted_data?.file_url && (
                      <div className="mb-2">
                        <a
                          href={ps.submitted_data.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline"
                        >
                          Просмотреть файл
                        </a>
                      </div>
                    )}
                    {Array.isArray(ps.submitted_data?.files) && ps.submitted_data.files.length > 0 && (
                      <div className="mb-2 space-y-1">
                        {ps.submitted_data.files.map((u: string, i: number) => (
                          <div key={i}>
                            <a href={u} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">Файл {i+1}</a>
                          </div>
                        ))}
                      </div>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setReviewStage(ps)}
                    >
                      Рассмотреть
                    </Button>
                  </div>
                ))}

                {participantStages.length === 0 && (
                  <div className="text-center text-muted-foreground py-8">
                    Нет заявок на проверке
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="stages">
            <Card>
              <CardHeader>
                <CardTitle>Управление этапами</CardTitle>
                <CardDescription>Создавайте и редактируйте этапы регистрации</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  {stages.map((stage) => (
                    <div key={stage.id} className="border rounded-lg p-4">
                      <div className="font-semibold">{stage.name}</div>
                      <div className="text-sm text-muted-foreground">{stage.description}</div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-6 space-y-4">
                  <h3 className="font-semibold">Создать новый этап</h3>
                  <div className="space-y-2">
                    <Label>Название</Label>
                    <Input
                      value={newStage.name}
                      onChange={(e) => setNewStage({ ...newStage, name: e.target.value })}
                      placeholder="Например: Ожидание логотипа"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Описание</Label>
                    <Textarea
                      value={newStage.description}
                      onChange={(e) => setNewStage({ ...newStage, description: e.target.value })}
                      placeholder="Описание этапа..."
                    />
                  </div>
                  <Button onClick={handleCreateStage}>
                    <Plus className="h-4 w-4 mr-2" />
                    Создать этап
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="volunteers">
            <Card>
              <CardHeader>
                <CardTitle>Управление волонтёрами</CardTitle>
                <CardDescription>Добавляйте новых волонтёров для проверки билетов</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-4">Список волонтёров</h3>
                  <div className="space-y-2">
                    {participants
                      .filter((p) => p.role === 'volunteer')
                      .map((volunteer) => (
                        <div key={volunteer.id} className="border rounded-lg p-3">
                          <div className="font-semibold">
                            {volunteer.first_name} {volunteer.last_name}
                          </div>
                          <div className="text-sm text-muted-foreground">{volunteer.email}</div>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="border-t pt-6 space-y-4">
                  <h3 className="font-semibold">Добавить волонтёра</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Имя</Label>
                      <Input
                        value={newVolunteer.firstName}
                        onChange={(e) => setNewVolunteer({ ...newVolunteer, firstName: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Фамилия</Label>
                      <Input
                        value={newVolunteer.lastName}
                        onChange={(e) => setNewVolunteer({ ...newVolunteer, lastName: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={newVolunteer.email}
                      onChange={(e) => setNewVolunteer({ ...newVolunteer, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Пароль</Label>
                    <Input
                      type="password"
                      value={newVolunteer.password}
                      onChange={(e) => setNewVolunteer({ ...newVolunteer, password: e.target.value })}
                    />
                  </div>
                  <Button onClick={handleCreateVolunteer}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Добавить волонтёра
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>Настройки</CardTitle>
                <CardDescription>Глобальные параметры приложения</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Макс. участников (1-10)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={settings.max_participants}
                    onChange={(e) => setSettings({ max_participants: Math.max(1, Math.min(10, Number(e.target.value))) })}
                  />
                </div>
                <Button onClick={saveSettings} disabled={savingSettings}>
                  <Save className="h-4 w-4 mr-2" /> Сохранить
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Review Modal */}
      {reviewStage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle>Рассмотрение заявки</CardTitle>
              <CardDescription>
                {(reviewStage.profiles?.first_name || '')} {(reviewStage.profiles?.last_name || '')} - {reviewStage.stages?.name || ''}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {renderSubmittedData(reviewStage)}
              <div className="space-y-2">
                <Label>Комментарий (обязателен при отклонении)</Label>
                <Textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Ваш комментарий..."
                />
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setReviewStage(null);
                    setReviewComment('');
                    setShowRejectConfirm(false);
                  }}
                  className="flex-1"
                >
                  Отмена
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setShowRejectConfirm(true)}
                  className="flex-1"
                >
                  <X className="h-4 w-4 mr-2" />
                  Отклонить
                </Button>
                <Button onClick={() => handleReviewStage(true)} className="flex-1">
                  <Check className="h-4 w-4 mr-2" />
                  Подтвердить
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Edit Participant Modal */}
      {editUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle>Редактировать участника</CardTitle>
              <CardDescription>{editUser.email}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Телефон</Label>
                <Input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Компания</Label>
                <Input value={editForm.company} onChange={(e) => setEditForm({ ...editForm, company: e.target.value })} />
              </div>
              {/* --- ИЗМЕНЕНИЕ: Заменяем Input на Select --- */}
              <div className="space-y-2">
                <Label>Роль</Label>
                <Select
                  value={editForm.role}
                  onValueChange={(value: UserRole) => setEditForm({ ...editForm, role: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите роль" />
                  </SelectTrigger>
                  <SelectContent>
                    {allowedRoles.map(role => (
                      <SelectItem key={role} value={role}>
                        {role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setEditUser(null)}>Отмена</Button>
                <Button className="flex-1" onClick={async () => {
                  const { error } = await supabase
                    .from('profiles')
                    .update({ phone: editForm.phone, company: editForm.company, role: editForm.role })
                    .eq('id', editUser.id);
                  if (!error) {
                    setEditUser(null);
                    loadData();
                    toast({ title: 'Сохранено' });
                  } else {
                    toast({ title: 'Ошибка', description: error.message, variant: 'destructive' });
                  }
                }}>Сохранить</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Confirm Reject Modal */}
      {reviewStage && showRejectConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50">
          <Card className="max-w-sm w-full">
            <CardHeader>
              <CardTitle>Подтвердите отклонение</CardTitle>
              <CardDescription>Укажите причину отклонения. Это обязательное поле.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Комментарий</Label>
                <Textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Причина отклонения..."
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setShowRejectConfirm(false)}>Отмена</Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={() => { setShowRejectConfirm(false); handleReviewStage(false); }}
                  disabled={!reviewComment}
                >
                  Отклонить
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* View Participant Modal */}
      {viewUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50">
          <Card className="max-w-2xl w-full">
            <CardHeader>
              <CardTitle>Профиль участника</CardTitle>
              <CardDescription>{viewUser.email}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="text-muted-foreground">Имя</div>
                  <div className="font-medium">{viewUser.first_name} {viewUser.last_name}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Телефон</div>
                  <div className="font-medium">{viewUser.phone || '—'}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Компания</div>
                  <div className="font-medium">{viewUser.company || '—'}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Бренд</div>
                  <div className="font-medium">{viewUser.brand || '—'}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Тариф</div>
                  <div className="font-medium">{tariffMap[viewUser.id] || 'standard'}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Место</div>
                  <div className="font-medium">{viewRegData?.place || '—'}</div>
                </div>
              </div>

              <div>
                <div className="text-sm text-muted-foreground mb-2">Оплаты</div>
                <div className="space-y-2">
                  {viewPayments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between border rounded p-2 text-sm">
                      <div>Сумма: {new Intl.NumberFormat('ru-RU').format(p.amount)}</div>
                      {p.file_url && <a href={p.file_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Чек</a>}
                    </div>
                  ))}
                  {viewPayments.length === 0 && <div className="text-sm text-muted-foreground">Платежей пока нет</div>}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => { setViewUser(null); setViewPayments([]); }}>Закрыть</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}