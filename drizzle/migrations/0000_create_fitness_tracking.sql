CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  age integer CHECK (age IS NULL OR (age BETWEEN 13 AND 120)),
  height_in numeric(5,1) CHECK (height_in IS NULL OR (height_in BETWEEN 36 AND 108)),
  weight_lb numeric(6,1) CHECK (weight_lb IS NULL OR (weight_lb BETWEEN 50 AND 1000)),
  goal_weight_lb numeric(6,1) CHECK (goal_weight_lb IS NULL OR (goal_weight_lb BETWEEN 50 AND 1000)),
  activity_level text NOT NULL DEFAULT 'light' CHECK (activity_level IN ('sedentary','light','moderate','very_active')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.food_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  entry_date date NOT NULL,
  label text NOT NULL DEFAULT '' CHECK (char_length(label) <= 120),
  calories integer NOT NULL CHECK (calories BETWEEN 1 AND 20000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX food_entries_user_date_idx ON public.food_entries (user_id, entry_date DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.food_entries TO authenticated;
GRANT ALL ON public.food_entries TO service_role;
ALTER TABLE public.food_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own food" ON public.food_entries FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users insert own food" ON public.food_entries FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own food" ON public.food_entries FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own food" ON public.food_entries FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.workouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  entry_date date NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  calories_burned integer NOT NULL CHECK (calories_burned BETWEEN 1 AND 20000),
  duration_min integer CHECK (duration_min IS NULL OR (duration_min BETWEEN 1 AND 1440)),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX workouts_user_date_idx ON public.workouts (user_id, entry_date DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workouts TO authenticated;
GRANT ALL ON public.workouts TO service_role;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own workouts" ON public.workouts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users insert own workouts" ON public.workouts FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own workouts" ON public.workouts FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own workouts" ON public.workouts FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.weight_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  entry_date date NOT NULL,
  weight_lb numeric(6,1) NOT NULL CHECK (weight_lb BETWEEN 50 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, entry_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weight_logs TO authenticated;
GRANT ALL ON public.weight_logs TO service_role;
ALTER TABLE public.weight_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own weights" ON public.weight_logs FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users insert own weights" ON public.weight_logs FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own weights" ON public.weight_logs FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own weights" ON public.weight_logs FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, name)
  VALUES (
    NEW.id,
    left(COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''), 80)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();