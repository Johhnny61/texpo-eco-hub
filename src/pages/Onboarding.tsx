import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, CheckCircle, Clock, Upload } from 'lucide-react';

type Stage = { id: string; name: string; description: string };
type ParticipantStage = { id: string; stage_id: string; status: string };

export default function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [participantStages, setParticipantStages] = useState<ParticipantStage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [maxParticipants, setMaxParticipants] = useState(4);

  // Forms state
  const [regForm, setRegForm] = useState({
    fullName: '',
    company: '',
    tariff: 'standard' as 'standard' | 'vip',
    place: '',
  });

  const [payForm, setPayForm] = useState({
    amount: 0,
    file: null as File | null,
  });

  const [dataForm, setDataForm] = useState({
    participantsCount: 1,
    participants: [{ fullName: '', phone: '', email: '', position: '' }],
    brand: '',
    logo: null as File | null,
  });

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          navigate('/login');
          return;
        }
        setProfileId(user.id);

        // Load settings (fallback silently to default on RLS errors)
        try {
          const { data: settingsRows, error: settingsErr } = await (supabase as any)
            .from('settings')
            .select('key, value');
          if (!settingsErr) {
            const s = Object.fromEntries((settingsRows || []).map((r: any) => [r.key, r.value?.value]));
            setMaxParticipants(s.max_participants ?? 4);
          } else {
            setMaxParticipants(4);
          }
        } catch {
          setMaxParticipants(4);
        }

        const { data: stagesData } = await supabase
          .from('stages')
          .select('id, name, description')
          .eq('is_active', true)
          .order('order_index');

        setStages(stagesData || []);

        const { data: psData } = await supabase
          .from('participant_stages')
          .select('id, stage_id, status')
          .eq('participant_id', user.id);

        setParticipantStages(psData || []);
      } catch (e: any) {
        setError(e?.message || 'Ошибка загрузки');
      } finally {
        setLoading(false);
      }
    })();
  }, [navigate]);

  // Realtime updates for current user stages
  useEffect(() => {
    if (!profileId) return;
    const channel = supabase
      .channel('onboarding_rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'participant_stages', filter: `participant_id=eq.${profileId}` }, async () => {
        const { data: psData } = await supabase
          .from('participant_stages')
          .select('id, stage_id, status')
          .eq('participant_id', profileId);
        setParticipantStages(psData || []);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [profileId]);

  const statusByStageId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const ps of participantStages) map[ps.stage_id] = ps.status;
    return map;
  }, [participantStages]);

  const allApproved = useMemo(() =>
    stages.length > 0 && stages.every(s => statusByStageId[s.id] === 'approved')
  , [stages, statusByStageId]);

  const currentStageIndex = useMemo(() => {
    if (stages.length === 0) return -1;
    const idx = stages.findIndex((s) => statusByStageId[s.id] !== 'approved');
    return idx === -1 ? stages.length - 1 : idx;
  }, [stages, statusByStageId]);

  const canEditStage = (stage: Stage) => {
    const idx = stages.findIndex((x) => x.id === stage.id);
    // Предыдущие все должны быть approved
    for (let i = 0; i < idx; i++) {
      if (statusByStageId[stages[i].id] !== 'approved') return false;
    }
    const status = statusByStageId[stage.id];
    // Можно редактировать, если pending или rejected. Если уже in_review — ждём
    return !status || status === 'pending' || status === 'rejected';
  };

  const ensureRows = async () => {
    if (!profileId) return;
    setError(null);
    for (const s of stages) {
      if (!statusByStageId[s.id]) {
        const { error: insErr } = await supabase
          .from('participant_stages')
          .insert({ participant_id: profileId, stage_id: s.id, status: 'pending' });
        if (insErr) {
          setError(
            'Не удалось создать записи этапов. Вероятно, нет политики INSERT. Запустите в Supabase SQL:\n\n' +
            'CREATE POLICY "Users can insert their own stages"\n  ON public.participant_stages FOR INSERT\n  WITH CHECK (auth.uid() = participant_id);'
          );
          return;
        }
      }
    }

    const { data: psData } = await supabase
      .from('participant_stages')
      .select('id, stage_id, status')
      .eq('participant_id', profileId);
    setParticipantStages(psData || []);
  };

  const approveAll = async () => {
    if (!profileId) return;
    await ensureRows();
    const { error: updErr } = await supabase
      .from('participant_stages')
      .update({ status: 'approved', reviewed_at: new Date().toISOString() })
      .eq('participant_id', profileId);
    if (updErr) {
      setError(updErr.message);
      return;
    }
    const { data: psData } = await supabase
      .from('participant_stages')
      .select('id, stage_id, status')
      .eq('participant_id', profileId);
    setParticipantStages(psData || []);
  };

  const uploadToBucket = async (path: string, file: File) => {
    const { error } = await supabase.storage.from('documents').upload(path, file, { upsert: true });
    if (error) throw error;
    const { data } = supabase.storage.from('documents').getPublicUrl(path);
    return data.publicUrl;
  };

  const submitRegistration = async () => {
    if (!profileId) return;
    if (!regForm.fullName || !regForm.company) {
      setError('Укажите ФИО и компанию');
      return;
    }
    setSubmitting(true);
    try {
      await ensureRows();
      const stage = stages.find(s => s.name.includes('Регистрация'));
      if (!stage) throw new Error('Этап "Регистрация" не найден');
      // sync to profiles
      await supabase.from('profiles').update({
        first_name: regForm.fullName.split(' ')[0] || null,
        last_name: regForm.fullName.split(' ').slice(1).join(' ') || null,
        company: regForm.company,
      }).eq('id', profileId);
      const payload = { ...regForm };
      await supabase.from('participant_stages').upsert({
        participant_id: profileId,
        stage_id: stage.id,
        status: 'in_review',
        submitted_data: payload,
        submitted_at: new Date().toISOString(),
      }, { onConflict: 'participant_id,stage_id' });
      // create admin notification
      // notification to admins happens via realtime in Admin page
      await refreshParticipantStages();
    } catch (e: any) {
      setError(e?.message || 'Ошибка отправки');
    } finally {
      setSubmitting(false);
    }
  };

  const submitPayment = async () => {
    if (!profileId) return;
    // basic validation: first payment amount + file
    const valid = Boolean(payForm.file && payForm.amount && payForm.amount > 0);
    if (!valid) {
      setError('Добавьте хотя бы один платёж с суммой и файлом');
      return;
    }
    setSubmitting(true);
    try {
      await ensureRows();
      const stage = stages.find(s => s.name.includes('Оплата'));
      if (!stage) throw new Error('Этап "Оплата" не найден');

      const totalDue = regForm.tariff === 'vip' ? 250000 : 150000;
      const files: string[] = [];
      const amounts: number[] = [];
      if (payForm.file && payForm.amount && payForm.amount > 0) {
        const path = `${profileId}/payments/${Date.now()}_${payForm.file.name}`;
        const url = await uploadToBucket(path, payForm.file);
        files.push(url);
        amounts.push(payForm.amount);
      }
      const paidSum = amounts.reduce((a, b) => a + b, 0);
      const remaining = Math.max(0, totalDue - paidSum);
      const payload = { tariff: regForm.tariff, totalDue, paymentsCount: 1, files, amounts, paidSum, remaining };

      // Persist payments rows
      if (amounts.length > 0) {
        await (supabase as any).from('payments').insert({ participant_id: profileId, amount: amounts[0], file_url: files[0] });
      }
      await supabase.from('participant_stages').upsert({
        participant_id: profileId,
        stage_id: stage.id,
        status: 'in_review',
        submitted_data: payload,
        submitted_at: new Date().toISOString(),
      }, { onConflict: 'participant_id,stage_id' });
      // notification to admins happens via realtime in Admin page
      await refreshParticipantStages();
    } catch (e: any) {
      setError(e?.message || 'Ошибка оплаты');
    } finally {
      setSubmitting(false);
    }
  };

  const submitData = async () => {
    if (!profileId) return;
    if (!dataForm.brand) {
      setError('Укажите название бренда');
      return;
    }
    setSubmitting(true);
    try {
      await ensureRows();
      const stage = stages.find(s => s.name.includes('Заполнение данных'));
      if (!stage) throw new Error('Этап "Заполнение данных" не найден');

      let logoUrl: string | null = null;
      if (dataForm.logo) {
        logoUrl = await uploadToBucket(`${profileId}/brand/logo_${Date.now()}_${dataForm.logo.name}`, dataForm.logo);
      }
      // sync brand to profiles
      await (supabase as any).from('profiles').update({ brand: dataForm.brand }).eq('id', profileId);
      const payload = {
        participantsCount: dataForm.participantsCount,
        participants: dataForm.participants.slice(0, dataForm.participantsCount),
        brand: dataForm.brand,
        logoUrl,
      };
      await supabase.from('participant_stages').upsert({
        participant_id: profileId,
        stage_id: stage.id,
        status: 'in_review',
        submitted_data: payload,
        submitted_at: new Date().toISOString(),
      }, { onConflict: 'participant_id,stage_id' });
      // notification to admins happens via realtime in Admin page
      await refreshParticipantStages();
    } catch (e: any) {
      setError(e?.message || 'Ошибка отправки данных');
    } finally {
      setSubmitting(false);
    }
  };

  const refreshParticipantStages = async () => {
    if (!profileId) return;
    const { data: psData } = await supabase
      .from('participant_stages')
      .select('id, stage_id, status')
      .eq('participant_id', profileId);
    setParticipantStages(psData || []);
  };

  useEffect(() => {
    if (allApproved) {
      navigate('/dashboard', { replace: true });
    }
  }, [allApproved, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5">
      <div className="max-w-3xl mx-auto px-6 py-10">
        <Card>
          <CardHeader>
            <CardTitle>Перед началом</CardTitle>
            <CardDescription>Завершите обязательные этапы регистрации</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            
            {error && (
              <div className="p-3 rounded border border-destructive/40 text-sm text-destructive whitespace-pre-wrap">
                {error}
              </div>
            )}

            {!error && stages.length === 0 && (
              <div className="p-3 rounded border border-yellow-300 text-sm text-muted-foreground">
                Нет активных этапов. Добавьте этапы в Supabase таблицу <strong>public.stages</strong> или через админ‑панель. Затем обновите страницу.
              </div>
            )}

            {stages
              .filter((stage, idx) => {
                // route-driven filtering
                const path = location.pathname;
                if (path.endsWith('/registration')) return stage.name.includes('Регистрация');
                if (path.endsWith('/payment')) return stage.name.includes('Оплата');
                if (path.endsWith('/data')) return stage.name.includes('Заполнение данных');
                // default: current or approved
                return idx === currentStageIndex || statusByStageId[stages[idx].id] === 'approved';
              })
              .map((s, idxFiltered) => {
              const status = statusByStageId[s.id] || 'pending';
                const icon = status === 'approved' ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : status === 'in_review' ? (
                <Clock className="h-5 w-5 text-yellow-500" />
              ) : (
                <AlertCircle className="h-5 w-5 text-gray-400" />
              );

              return (
                  <div key={s.id} className="border rounded-lg p-4">
                  <div className="flex items-start gap-3 justify-between">
                    {icon}
                    <div>
                      <div className="font-semibold">{s.name}</div>
                      <div className="text-sm text-muted-foreground">{s.description}</div>
                    </div>
                    <Badge variant={status === 'approved' ? 'default' : 'secondary'}>
                      {status === 'approved' ? 'Готово' : status === 'in_review' ? 'На проверке' : 'Ожидает'}
                    </Badge>
                  </div>

                  {/* Dynamic forms by stage name */}
                  {s.name.includes('Регистрация') && (
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>ФИО</Label>
                        <Input value={regForm.fullName} onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })} />
                      </div>
                      <div className="space-y-2">
                        <Label>Название компании</Label>
                        <Input value={regForm.company} onChange={(e) => setRegForm({ ...regForm, company: e.target.value })} />
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Тариф</Label>
                        <Select value={regForm.tariff} onValueChange={(v) => setRegForm({ ...regForm, tariff: v as 'standard' | 'vip' })}>
                          <SelectTrigger><SelectValue placeholder="Выберите тариф" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="standard">Стандарт</SelectItem>
                            <SelectItem value="vip">VIP</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <Label>Место</Label>
                        <Input value={regForm.place} onChange={(e) => setRegForm({ ...regForm, place: e.target.value })} />
                      </div>
                      <div className="md:col-span-2">
                        <Button disabled={submitting || !canEditStage(s)} onClick={submitRegistration}>
                          {statusByStageId[s.id] === 'in_review' ? 'Ожидание проверки' : 'Отправить'}
                        </Button>
                      </div>
                    </div>
                  )}

                  {s.name.includes('Оплата') && (
                    <div className="mt-4 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>Тариф</Label>
                          <Input value={regForm.tariff === 'vip' ? 'VIP (250000)' : 'Стандарт (150000)'} readOnly />
                        </div>
                        <div className="space-y-2">
                          <Label>Сумма первой оплаты</Label>
                          <Input type="number" min={1} value={payForm.amount}
                            onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Чек первой оплаты</Label>
                          <Input type="file" onChange={(e) => setPayForm({ ...payForm, file: (e.target.files && e.target.files[0]) || null })} />
                        </div>
                      </div>
                      <Button disabled={submitting || !canEditStage(s)} onClick={submitPayment}>
                        <Upload className="h-4 w-4 mr-2" /> {statusByStageId[s.id] === 'in_review' ? 'Ожидание проверки' : 'Отправить оплату'}
                      </Button>
                    </div>
                  )}

                  {s.name.includes('Заполнение данных') && (
                    <div className="mt-4 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>Количество участников (1-{maxParticipants})</Label>
                          <Input
                            type="number"
                            min={1}
                            max={maxParticipants}
                            value={dataForm.participantsCount}
                            onChange={(e) => {
                              const cnt = Math.max(1, Math.min(maxParticipants, Number(e.target.value)));
                              const list = [...dataForm.participants];
                              while (list.length < cnt) list.push({ fullName: '', phone: '', email: '', position: '' });
                              setDataForm({ ...dataForm, participantsCount: cnt, participants: list });
                            }}
                          />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                          <Label>Название бренда</Label>
                          <Input value={dataForm.brand} onChange={(e) => setDataForm({ ...dataForm, brand: e.target.value })} />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Логотип (необязательно)</Label>
                        <Input type="file" onChange={(e) => setDataForm({ ...dataForm, logo: (e.target.files && e.target.files[0]) || null })} />
                      </div>
                      <div className="space-y-4">
                        {Array.from({ length: dataForm.participantsCount }).map((_, idx) => (
                          <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-4 border rounded p-3">
                            <div className="space-y-2">
                              <Label>ФИО</Label>
                              <Input value={dataForm.participants[idx]?.fullName || ''} onChange={(e) => {
                                const list = [...dataForm.participants];
                                list[idx].fullName = e.target.value;
                                setDataForm({ ...dataForm, participants: list });
                              }} />
                            </div>
                            <div className="space-y-2">
                              <Label>Телефон</Label>
                              <Input value={dataForm.participants[idx]?.phone || ''} onChange={(e) => {
                                const list = [...dataForm.participants];
                                list[idx].phone = e.target.value;
                                setDataForm({ ...dataForm, participants: list });
                              }} />
                            </div>
                            <div className="space-y-2">
                              <Label>Email</Label>
                              <Input type="email" value={dataForm.participants[idx]?.email || ''} onChange={(e) => {
                                const list = [...dataForm.participants];
                                list[idx].email = e.target.value;
                                setDataForm({ ...dataForm, participants: list });
                              }} />
                            </div>
                            <div className="space-y-2">
                              <Label>Должность</Label>
                              <Input value={dataForm.participants[idx]?.position || ''} onChange={(e) => {
                                const list = [...dataForm.participants];
                                list[idx].position = e.target.value;
                                setDataForm({ ...dataForm, participants: list });
                              }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      <Button disabled={submitting || !canEditStage(s)} onClick={submitData}>
                        {statusByStageId[s.id] === 'in_review' ? 'Ожидание проверки' : 'Отправить данные'}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}

            
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


