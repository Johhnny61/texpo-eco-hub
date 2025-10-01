-- Promote a specific user to admin by email
-- Safe to run multiple times

DO $$
DECLARE
  v_profile_id uuid;
BEGIN
  SELECT id INTO v_profile_id
  FROM public.profiles
  WHERE email = 'jediger61@gmail.com';

  IF v_profile_id IS NULL THEN
    RAISE NOTICE 'Profile with email % not found. User must register/login first.', 'jediger61@gmail.com';
  ELSE
    UPDATE public.profiles
    SET role = 'admin'
    WHERE id = v_profile_id;
    RAISE NOTICE 'User % (id=%) promoted to admin', 'jediger61@gmail.com', v_profile_id;
  END IF;
END $$;

-- Verification query (no-op in migration context but useful when run manually)
-- SELECT id, email, role FROM public.profiles WHERE email = 'jediger61@gmail.com';


