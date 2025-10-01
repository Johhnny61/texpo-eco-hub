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
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { LogOut, Plus, Check, X, UserPlus } from 'lucide-react';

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

  useEffect(() => {
    loadData();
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

    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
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
                      <TableHead>Компания</TableHead>
                      <TableHead>Роль</TableHead>
                      {stages.map((stage) => (
                        <TableHead key={stage.id}>{stage.name}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {participants
                      .filter((p) => p.role !== 'admin' && p.role !== 'volunteer')
                      .map((participant) => (
                        <TableRow key={participant.id}>
                          <TableCell>
                            {participant.first_name} {participant.last_name}
                          </TableCell>
                          <TableCell>{participant.email}</TableCell>
                          <TableCell>{participant.company}</TableCell>
                          <TableCell>
                            <Badge>{participant.role}</Badge>
                          </TableCell>
                          {stages.map((stage) => {
                            const status = getParticipantStageStatus(participant.id, stage.id);
                            return (
                              <TableCell key={stage.id}>
                                <Badge
                                  variant={
                                    status === 'approved'
                                      ? 'default'
                                      : status === 'in_review'
                                      ? 'secondary'
                                      : status === 'rejected'
                                      ? 'destructive'
                                      : 'outline'
                                  }
                                >
                                  {status === 'approved'
                                    ? '✓'
                                    : status === 'in_review'
                                    ? '⏳'
                                    : status === 'rejected'
                                    ? '✗'
                                    : '—'}
                                </Badge>
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      ))}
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
                          {ps.profiles.first_name} {ps.profiles.last_name}
                        </div>
                        <div className="text-sm text-muted-foreground">{ps.profiles.company}</div>
                        <div className="text-sm font-medium mt-1">{ps.stages.name}</div>
                      </div>
                      <Badge>{ps.profiles.role}</Badge>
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
        </Tabs>
      </main>

      {/* Review Modal */}
      {reviewStage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle>Рассмотрение заявки</CardTitle>
              <CardDescription>
                {reviewStage.profiles.first_name} {reviewStage.profiles.last_name} - {reviewStage.stages.name}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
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
                  }}
                  className="flex-1"
                >
                  Отмена
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => handleReviewStage(false)}
                  className="flex-1"
                  disabled={!reviewComment}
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
    </div>
  );
}
