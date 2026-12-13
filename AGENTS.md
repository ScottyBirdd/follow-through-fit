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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Calorie maths lives in `src/lib/calories.ts` as pure functions, tested in `src/test/calories.test.ts`; screens never recompute it. Why: one source for the deficit/surplus rule.
- Signed-in screens read and write through `src/lib/fit-data.ts` (browser client, row-level security, TanStack Query); pages use `useFit()`. Why: one place for queries and cache invalidation.
- Signed-in pages live under `src/routes/_authenticated/_shell/` (nav + profile-complete check); `/onboarding` sits outside the shell. Why: people without a profile must not reach the app screens.
- Weight is stored in pounds and height in inches. Why: the owner chose imperial units.
- The app is dark-only: `class="dark"` on `<html>`, tokens in the `.dark` block; deficit uses `loss` tokens, surplus uses `surplus` tokens.
