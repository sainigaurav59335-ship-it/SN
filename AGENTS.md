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

## CampusCare architecture
- Keep every module as a TanStack file route, with the shared CampusProvider and CampusShell around the root Outlet; this keeps navigation and records connected.
- The demo is an explicitly labelled isolated sandbox, not production authentication. Verify its opaque HTTP-only cookie against demo_workspaces on the server before accessing any visitor-created rows; demo roles never grant access to actual university accounts.
- Store each demo concept in its own Cloud table and use campus_demo_action for transactional request updates and notifications; students never receive private notes or other students’ records.
- Keep AI calls in server execution via the AI Gateway SDK and generated model contracts; browser voice uses speech recognition and synthesis with truthful fallback messaging.
- Keep support categorization, danger detection and slot validation in src/lib/campus.ts with rule tests; all referral actions require student confirmation and urgent concerns bypass routine queues.
- Keep visual colors in semantic tokens in src/styles.css and shared portal styling there; compact navy/blue university presentation stays consistent across student and staff routes without changing workflows.

- Keep the browser speech lifecycle in src/lib/voice-input.ts with injectable engine tests; preserve drafts, revise interim transcripts without duplicates, and detach callbacks on failure or navigation.
