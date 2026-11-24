CREATE TABLE public.products (
  id text PRIMARY KEY,
  name text NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  seller text NOT NULL DEFAULT 'KIVO',
  active boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can see products" ON public.products FOR SELECT TO anon, authenticated USING (active);

CREATE TABLE public.coupons (
  code text PRIMARY KEY,
  type text NOT NULL CHECK (type IN ('percent','flat')),
  value integer NOT NULL,
  min_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true
);
GRANT ALL ON public.coupons TO service_role;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  items jsonb NOT NULL,
  subtotal integer NOT NULL,
  discount integer NOT NULL DEFAULT 0,
  delivery integer NOT NULL DEFAULT 0,
  total integer NOT NULL,
  coupon_code text,
  address jsonb NOT NULL,
  payment text NOT NULL,
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','paid')),
  razorpay_order_id text UNIQUE,
  razorpay_payment_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

INSERT INTO public.products (id, name, price, seller) VALUES
 ('noir-oversized-tee','Noir Oversized Tee',899,'KIVO'),
 ('ivory-linen-shirt','Ivory Linen Shirt',1499,'KIVO'),
 ('sand-heavyweight-tee','Sand Heavyweight Tee',699,'KIVO'),
 ('onyx-satin-shirt','Onyx Satin Shirt',1799,'KIVO'),
 ('higher-ground-tee','Higher Ground Graphic Tee',999,'Urban Loom, Kolkata'),
 ('midnight-oxford-shirt','Midnight Oxford Shirt',1299,'KIVO');

INSERT INTO public.coupons (code, type, value, min_order, active) VALUES
 ('KIVO10','percent',10,0,true),
 ('WELCOME200','flat',200,1499,true),
 ('GOLD25','percent',25,2999,false);