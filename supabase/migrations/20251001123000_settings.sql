-- Settings table for global configuration
CREATE TABLE IF NOT EXISTS public.settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- Allow authenticated read settings (DROP+CREATE since CREATE POLICY has no IF NOT EXISTS)
DROP POLICY IF EXISTS "Authenticated can read settings" ON public.settings;
CREATE POLICY "Authenticated can read settings"
  ON public.settings FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Allow admins manage settings
DROP POLICY IF EXISTS "Admins can manage settings" ON public.settings;
CREATE POLICY "Admins can manage settings"
  ON public.settings FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Seed default max participants if not exists
INSERT INTO public.settings (key, value)
VALUES ('max_participants', '{"value": 4}')
ON CONFLICT (key) DO NOTHING;


