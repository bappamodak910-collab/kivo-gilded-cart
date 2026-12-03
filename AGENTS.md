<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Load `/data/categories.json` first, then cache validated category files on demand through the shared store; paginate filtered shop results at 40 products and retain explicit local edits/deletions — why: browsing avoids downloading the whole catalog without changing server-verified payment prices.
- Store data (cart, admin edits, team, login, order tracking copy) still lives in `src/lib/store.tsx` localStorage; Razorpay payments use Lovable Cloud `products`/`coupons`/`orders` tables, which are the price source for online payment — why: money must be computed and verified on the server; move the rest to Cloud next.
- Razorpay: only `confirmOrderPaid` in `src/lib/razorpay.server.ts` marks an order paid, by reading Razorpay's order; signed-in checkout (owner-checked, may capture) and the unsigned webhook (sync only, never captures) call it — why: the browser and webhook callers can't be trusted.
- Price, coupon and delivery-date rules live only in `src/lib/pricing.ts` with tests in `src/test/pricing.test.ts` — why: one place to change money rules.
- Checkout shows only payment methods the admin has enabled; online methods must never mark an order paid without a real provider confirmation — why: no fake payments.
- Order alert recipients live in store.tsx `alertEmails` (localStorage) until order emails move to Lovable Cloud — why: sending needs an email domain first.
- OAuth sign-in returns to `/`; the page that starts it saves its path with `setPostLoginRedirect` (`src/lib/post-login.ts`) and the root `usePostLoginRedirect` hook sends the user there once a session exists — why: OAuth redirect_uri must be a public URL, not the protected page.
- The seller portal trusts the server `user_roles` seller role (`getSellerStatus`), not the browser-saved seller — why: local storage can be faked.
- Product uploads use `product-upload.ts` for bounded photo encoding and unique IDs within the server validator's limits — why: valid names and detailed photos must not fail during saving.
