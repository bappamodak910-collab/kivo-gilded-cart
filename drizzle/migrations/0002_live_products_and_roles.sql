ALTER TABLE public.products
  ADD COLUMN category text NOT NULL DEFAULT 't-shirts',
  ADD COLUMN mrp integer NOT NULL DEFAULT 0,
  ADD COLUMN images jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN fabric text NOT NULL DEFAULT '',
  ADD COLUMN sizes jsonb NOT NULL DEFAULT '["S","M","L","XL"]'::jsonb,
  ADD COLUMN stock integer NOT NULL DEFAULT 0,
  ADD COLUMN is_new boolean NOT NULL DEFAULT false,
  ADD COLUMN is_trending boolean NOT NULL DEFAULT false,
  ADD COLUMN owner_id uuid,
  ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
UPDATE public.products SET category='t-shirts', mrp=999, images='["/data/images/p-tee-cream.jpg", "/data/images/p-oversized-black.jpg"]'::jsonb, description='A thick, structured crew-neck tee that keeps its shape wash after wash.', fabric='260 GSM cotton jersey, pre-shrunk, ribbed collar.', sizes='["S", "M", "L", "XL"]'::jsonb, stock=60, is_new=false, is_trending=false WHERE id='sand-heavyweight-tee';
UPDATE public.products SET category='shirts', mrp=2299, images='["/data/images/p-linen-white.jpg", "/data/images/p-oxford-navy.jpg"]'::jsonb, description='A breathable full-sleeve linen shirt for warm days and late dinners.', fabric='100% pure linen, garment-washed, mother-of-pearl style buttons.', sizes='["S", "M", "L", "XL"]'::jsonb, stock=18, is_new=false, is_trending=false WHERE id='ivory-linen-shirt';
UPDATE public.products SET category='shirts', mrp=2799, images='["/data/images/p-satin-black.jpg", "/data/images/p-linen-white.jpg"]'::jsonb, description='Liquid-smooth black satin with engraved gold buttons. Made for the night.', fabric='Viscose satin blend with a soft sheen, regular fit.', sizes='["M", "L", "XL"]'::jsonb, stock=9, is_new=true, is_trending=false WHERE id='onyx-satin-shirt';
UPDATE public.products SET category='shirts', mrp=1999, images='["/data/images/p-oxford-navy.jpg", "/data/images/p-linen-white.jpg"]'::jsonb, description='A button-down oxford in deep navy with a chest pocket. Office to weekend.', fabric='Cotton oxford weave, button-down collar, slim-regular fit.', sizes='["S", "M", "L", "XL"]'::jsonb, stock=30, is_new=false, is_trending=false WHERE id='midnight-oxford-shirt';
UPDATE public.products SET category='oversized', mrp=1499, images='["/data/images/p-oversized-black.jpg", "/data/images/p-tee-cream.jpg", "/data/images/p-graphic-olive.jpg"]'::jsonb, description='Our signature drop-shoulder tee with a tiny gold monogram on the chest.', fabric='240 GSM combed cotton, bio-washed for a soft hand-feel.', sizes='["S", "M", "L", "XL"]'::jsonb, stock=42, is_new=true, is_trending=false WHERE id='noir-oversized-tee';
UPDATE public.products SET category='oversized', mrp=1599, images='["/data/images/p-graphic-olive.jpg", "/data/images/p-oversized-black.jpg"]'::jsonb, description='Olive oversized tee with a fine gold line-art print on the front.', fabric='240 GSM cotton, puff-free soft print that won''t crack.', sizes='["S", "M", "L", "XL"]'::jsonb, stock=25, is_new=true, is_trending=false WHERE id='higher-ground-tee';
CREATE INDEX products_active_category_idx ON public.products (active, category, created_at DESC);
CREATE INDEX products_owner_idx ON public.products (owner_id);
CREATE TYPE public.app_role AS ENUM ('admin', 'seller');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;