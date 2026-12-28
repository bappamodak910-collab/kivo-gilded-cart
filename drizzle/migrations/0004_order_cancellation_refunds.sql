
-- KIVO Cancellation and Refund Tracking
-- Migration: 0004

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS cancellation_reason text,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz,
  ADD COLUMN IF NOT EXISTS refund_status text NOT NULL DEFAULT 'not_applicable',
  ADD COLUMN IF NOT EXISTS razorpay_refund_id text,
  ADD COLUMN IF NOT EXISTS refund_amount integer,
  ADD COLUMN IF NOT EXISTS refund_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS refund_error text;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_refund_status_check
  CHECK (
    refund_status IN (
      'not_applicable',
      'pending',
      'processing',
      'refunded',
      'failed'
    )
  );

ALTER TABLE public.orders
  ADD CONSTRAINT orders_refund_amount_check
  CHECK (refund_amount IS NULL OR refund_amount >= 0);

CREATE INDEX IF NOT EXISTS orders_refund_status_idx
  ON public.orders (refund_status, refund_updated_at DESC);

CREATE INDEX IF NOT EXISTS orders_cancelled_at_idx
  ON public.orders (cancelled_at DESC)
  WHERE cancelled_at IS NOT NULL;
