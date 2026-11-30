REVOKE ALL ON public.coupons FROM anon, authenticated, PUBLIC;
REVOKE ALL ON public.orders FROM anon, authenticated, PUBLIC;
REVOKE ALL ON public.products FROM anon, authenticated, PUBLIC;
GRANT SELECT ON public.products TO anon, authenticated;
ALTER TABLE public.coupons ADD CONSTRAINT coupons_value_range CHECK (value > 0 AND (type <> 'percent' OR value <= 90));
ALTER TABLE public.orders ADD COLUMN user_id uuid;
CREATE INDEX orders_user_id_idx ON public.orders (user_id);