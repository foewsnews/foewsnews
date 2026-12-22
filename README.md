# Foews • What happened today

Foews is a dark, image-led SvelteKit prototype. The ZIP includes the application, the local server, all 50 sample stories, a directory of 15 writers, the region and topic catalogs, the Foews SVGs, maps and optimized artwork. It runs without a cloud account or Supabase.

## Start locally

Use Node.js 24 and npm. Open the extracted `foews` folder in a terminal and run

```sh
npm ci
npm run dev
```

Open the URL Vite prints. The first install downloads the locked packages. The site serves its artwork, icons and fonts locally.

For the built app, run

```sh
npm run check
npm run build
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Use this exact address for the default build so the browser and server agree on the origin for form submissions. The check command fails on either a Svelte warning or a type error. `npm run format` formats the source.

To try the layout on a phone on your own trusted network, run `npm run dev -- --host` and open Vite’s network URL on the phone. Each browser has an independent workspace. Use fictional information and avoid sharing the development server publicly.

## Try the site

- Start in World. The artwork rotates every 12 seconds while visible. Use the controls to pause, step forward or go back. Reduced motion starts the slideshow paused.
- Free editions mix subscription prompts into the feed. A six-story edition gets two different prompts, separated by at least two stories. A shorter feed has at most one. Positions and artwork vary on a new visit and stay in place during reactions. Paid readers, administrators and read-only accounts see none.
- Select a topic twice to clear its filter. Writers supports first and last name searches. Edition, topic, writer and story URLs work with browser history.
- Swipe left on a story or use the chevron on the right edge to open its actions. Swipe right to close. On a keyboard, Tab reaches the same controls. The fact-check summary expands to show sources and attachments.
- Choose Account and edit the name, email or phone in place. Press Enter or Save to commit, or Escape to cancel. Tap either half of the portrait to change it. The portrait saves automatically. For a password change the initial password for each sample account is `Foews!Reader42`.
- Write a title and body in the composer. Enter moves from the title into the story. The feed preview comes from the first nonempty paragraph and is limited to 480 characters. Readers see the full text once. Stories with existing editorial summaries keep them. A story may have up to three distinct links. Fact-checks require exactly three. Files share a 10 MiB allowance per story across article and verification attachments. Deleted stories can be restored in Account.
- Open Membership and choose a plan. Select **Fill test card** to complete checkout. Only the test number `4242 4242 4242 4242` is accepted, with an unexpired MM/YY and a three or four digit CVC. The browser sends the plan and a simulation marker. Card details stay in the form.
- **Plus** costs $1.99 per month and unlocks every Foews Original. **Pro** costs $4.99 per month and includes Plus and separate local keys for `quotidiano` and `giornalista`. A revealed key hides on window blur or after 30 seconds. Revoking or replacing one leaves the other unchanged. Leaving Pro revokes both.

## Sample accounts

Use **Settings → Switch account**. Accounts in one workspace share published stories and retain their own membership, likes, profile, password and reading preferences. The switcher is a prototype control.

| Initial name | Access |
| --- | --- |
| Alex Morgan | Free reader and community writer. The starting account. |
| Maya Chen | Administrator. Reads and publishes Originals and can delete or restore any story. |
| Elena Fischer | Fact-checker. Can review another writer’s unchecked post. |
| Jordan Blake | Guest contributor. The free badge grants no editorial or subscription access. |
| Dave Wilson | Administrator and fact-checker. |
| Theo Park | Read-only. The account badge opens the appeal contact. |

Roles use the fixed identity addresses in `src/lib/server/roles.ts`. Editing the contact address preserves the account’s permissions. Stable author IDs keep bylines and ownership intact through profile edits. Administrators select a byline and a separate named reviewer for an Original. Administrators need the checker role to verify existing community posts.

## Application boundary

| File | Responsibility |
| --- | --- |
| `src/hooks.server.ts` | Selects a workspace and attaches the request’s `Newsroom` implementation. |
| `src/lib/server/port.ts` | Defines the server contract for `overview`, `read`, `file` and `execute`. |
| `src/lib/domain.ts` | Shared response types, permissions, plans and writer grouping. |
| `src/lib/validate.ts` | Zod command schemas, field checks and link comparison. |
| `src/lib/server/prototype.ts` | Enforces access, performs mutations, controls previews and file downloads. |
| `src/lib/server/story.ts` | Splits submitted text into paragraphs and builds feed previews. |
| `src/lib/reading/promotions.ts` | Chooses prompt positions, copy and artwork from a server-provided seed. |
| `src/lib/server/repository.ts` | Initializes accounts, serializes writes per workspace and stores files. |
| `src/lib/server/fixtures.json` | Initial editorial content, writers, sample verification records and sources. |
| `src/lib/client.ts` | Submits changes and refreshes the affected page data through SvelteKit. |
| `src/lib/art.ts`, `catalog.ts`, `theme.css` | Artwork, gallery sequences, topics and shared styling. |

SvelteKit loads read from `event.locals.newsroom`. `POST /api/actions` takes multipart form data with a JSON `command`, repeated `file` parts for article attachments and repeated `proof` parts for verification evidence. The server validates commands and returns an `Outcome` with success data or field errors. The report limit is three per account in a rolling 15-minute window. A fourth submission returns HTTP 429. `GET /api/files/[id]/[file]` checks story access before serving a download. Locked article text and attachments stay on the server. Publishing accepts `title` and `body` for the text. The server derives the preview. Membership commands use `free`, `plus` and `pro`. Earlier `originals` subscriptions load as `plus` and retain access.

To connect another backend, implement `Newsroom` and change the construction in `src/hooks.server.ts`. Keep the shared types, route data and command responses stable. Replace the sample account switcher with authenticated sessions, derive permissions from trusted identity data, and connect your own payment, identity, file storage, moderation and tool services. Remove the switch command and persona list before any public deployment.

## Storage and scope

The Node server writes to `~/.foews/v1` by default. Set `FOEWS_DATA_DIR` to an absolute writable path outside the project to change it. The 90-day HTTP-only `foews` cookie identifies the browser workspace. A new private browser session starts from the fixtures. Removing the cookie starts a new workspace and leaves the previous files on disk. Keep one server process per data directory. This prototype uses JSON and attachment files, with no background cleanup.

For the Node build, `HOST` defaults to `127.0.0.1`, `PORT` to `3000` and `BODY_SIZE_LIMIT` to `12M` including multipart overhead. Set `ORIGIN` to the exact browser origin, including scheme and any nonstandard port, when using a different hostname or a reverse proxy.

The sample accounts and reporting queue are local. No payment, SMS, email or external moderation request is sent. The seeded reporting and verification metadata illustrate the interface. Keys are local placeholders for the two proposed tools and are stored in the workspace so they can be revealed again. No external API, terminal client or Python library is required or bundled. Use only test data.

## Assets

The supplied Japan and Circuit collections provide 46 images in three WebP sizes. The six continent silhouettes are optimized from the supplied PNGs. The world SVG uses Natural Earth via world-atlas, projected with D3. The two logo SVGs follow the supplied Foews mark. The chevron geometry and contact dialog behavior reference [Wowpolis](https://github.com/wowpolis/wowpolis). Additional iconography uses Lucide. Inter and IBM Plex Mono ship through local font packages. See `notices/` for credits and license text.
