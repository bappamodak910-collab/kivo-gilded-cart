import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/razorpay-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: any;
        try { body = await request.json(); } catch { return new Response("ok"); }
        const rzpOrderId: string | undefined =
          body?.payload?.payment?.entity?.order_id ?? body?.payload?.order?.entity?.id;
        if (!rzpOrderId) return new Response("ok");
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: order } = await supabaseAdmin.from("orders").select("id").eq("razorpay_order_id", rzpOrderId).maybeSingle();
          if (!order) return new Response("ok");
          const { confirmOrderPaid } = await import("@/lib/razorpay.server");
          await confirmOrderPaid(order.id);
          return new Response("ok");
        } catch (e) {
          console.error(e);
          return new Response("retry", { status: 500 });
        }
      },
    },
  },
});
