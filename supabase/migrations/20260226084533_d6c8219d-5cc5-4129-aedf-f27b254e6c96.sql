
-- Allow service role to update profiles (for auth-guard edge function)
CREATE POLICY "Service role can update all profiles"
  ON public.profiles FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Drop the restrictive update policy and recreate it properly
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
