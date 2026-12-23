# Foews

## Who would you be today?

Every newsroom has its own rhythm. Some people chase the next story, some keep an eye on the details, and some make sure the whole place keeps moving. Pick a point of view and step into the feed.

### Alex Morgan
*The curious regular*

Alex is where the day begins: a reader with an eye for the story worth sharing, and a community voice that is always ready to join the conversation.

alex.morgan@example.com

### Maya Chen
*The editor in the room*

Maya keeps the bigger picture in focus. She leads the newsroom, brings original stories to life, and makes sure every piece has a place.

maya.chen@example.com

### Elena Fischer
*The sharp eye*

Elena looks a little closer. When a claim needs checking and a detail matters, she is the person who takes the time to get it right.

elena.fischer@example.com

### Jordan Blake
*The guest voice*

Jordan brings a fresh perspective from outside the usual newsroom circle. A guest contributor, always with another angle to add to the conversation.

jordan.blake@example.com

### Dave Wilson
*The steady hand*

Dave balances the view from the editor’s desk with a fact-checker’s instinct. He helps keep the newsroom thoughtful, careful, and moving forward.

admin@foews.example

### Theo Park
*The quiet observer*

Theo takes it all in. His account is here for reading and keeping up with the stories, without the noise of publishing or editing.

banned@foews.example

## Running Foews

Use Node.js 24 to match the Vercel runtime. From the project root, run `npm ci` and `npm run dev`. Use `npm run check` and `npm run build` before deployment. Run `npm run preview` to try the production build locally.

The demo gives each browser session its own workspace. On a development machine, the default is `~/.foews/v1`. Set `FOEWS_DATA_DIR` to use a different private directory outside the project. Vercel uses temporary storage on each function instance, so demo changes can disappear between requests or deployments. Use sample data and the provided test card.

## Connecting a backend

The server hook calls `createNewsroom` in `src/lib/server/newsroom.ts` for each request. Replace the demo factory there with an adapter implementing `Newsroom` from `src/lib/server/port.ts`. The route handlers already use `locals.newsroom`.

- Authenticate the request in the factory. Derive access from the signed-in user. Omit `personas` to hide the demo switcher and reject the `switch` command on the server.
- Keep the data and command contracts in `src/lib/domain.ts` and `src/lib/validate.ts` aligned with the adapter. Only supply `managedAccounts` to authorized administrators on the Writers page. Return key availability in the overview and keep key values out of page data.
- Enforce permission checks on every read, download and mutation. Use database transactions for role changes, including membership suspension and restoration. Keep attachments in durable object storage and verify ownership and size before associating an upload with a story.
- Replace the demo password and test checkout flows with identity and payment providers. Grant paid access only after server-side payment confirmation. Keep provider credentials in private server configuration.

## Interface conventions

Use `RoleBadge.svelte` for roles and `--person-size` for the matching avatar and circle dimensions. Keep shared colors and motion in `src/lib/theme.css`. Use `createFeedback()` with `Feedback.svelte` for local confirmations and `getPageFeedback()` for actions that close a dialog or change pages. Field errors stay next to the input until corrected.
