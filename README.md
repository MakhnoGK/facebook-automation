# Facebook Page Automation

A self-hosted automation system for a tech/science Facebook page.

## Setup

## AI Topic Review

- Pending topic suggestions now auto-expire hourly in the API when `expires_at` is in the past. Disable it with `TOPIC_REVIEW_CRON_ENABLED=false` if needed.
- The admin suggestions queue is available at `/topics/queue`, including approve/reject/retry actions.
- The admin UI for topic categories is available at `/topics/categories`.

### Pipeline

```
┌──────────────┐   daily 06:00   ┌──────────────────┐   per category   ┌────────────────┐
│   n8n cron   │ ──────────────> │  topic-reviewer  │ ───────────────> │  Claude + web  │
└──────────────┘                 │     (n8n)        │                  │    search      │
                                 └──────────────────┘                  └────────────────┘
                                          │
                                          ▼
                        POST /api/internal/topic-suggestions/review
                                          │
                                          ▼
                       ┌──────────────────────────────────┐
                       │   topic_suggestions              │
                       │   status = pending_approval      │
                       └──────────────────────────────────┘
                                          │
                             admin approves via /topics/queue
                                          │
                                          ▼
                       POST /api/topic-suggestions/:id/approve
                                          │
                 ┌────────────────────────┴────────────────────────┐
                 │ 1. flip to approved + bump generationAttemptCount
                 │ 2. call content-generator webhook (n8n)
                 │ 3. revert + lastGenerationError on webhook failure
                 └────────────────────────┬────────────────────────┘
                                          ▼
                         ┌────────────────────────────────┐
                         │  content-generator (n8n)       │
                         │  source: 'topic_suggestion'    │
                         │  Claude rewrite → Post created │
                         └────────────────────────────────┘
                                          │
                         success ┌────────┴────────┐ failure
                                 ▼                 ▼
        POST /api/internal/topic-suggestions/   POST /api/internal/topic-suggestions/
             :id/mark-generated                      :id/mark-generation-failed
                    { postId }                           { errorMessage, failedStage }
                          │                                      │
                          ▼                                      ▼
                  status = generated              lastGenerationError set; admin
                  generatedPostId = N             can retry via /retry-generation
```

On generation failure the suggestion stays in `approved` state with `lastGenerationError` populated. The admin UI surfaces a "Повторити генерацію" button that calls `POST /api/topic-suggestions/:id/retry-generation` to re-fire the content-generator webhook.

### n8n workflow: `content-generator` (webhook branch)

The existing cron-driven `content-generator` workflow was extended with a new webhook trigger at path `/webhook/content-generator`. It accepts:

```json
{
  "source": "topic_suggestion",
  "suggestionId": "<uuid>",
  "titleUk": "...",
  "summaryUk": "...",
  "sources": [{ "url": "...", "title": "..." }],
  "categorySlug": "...",
  "categoryNameUk": "...",
  "promptHints": "..."
}
```

Authentication is via the `x-internal-api-key` header (matches `INTERNAL_API_KEY`). On success the workflow calls `mark-generated`; on failure it calls `mark-generation-failed` with `errorMessage` and `failedStage` ∈ {`rewrite`, `post_create`, `image_generate`, ...}.

Required n8n env vars (in addition to the cron path's existing vars):

```sh
CONTENT_GENERATOR_WEBHOOK_URL=http://n8n:5678/webhook/content-generator
INTERNAL_API_KEY=your-random-32-char-string-here
```

Set `CONTENT_GENERATOR_MOCK_MODE=true` on the API to bypass the HTTP call (logs only) during local development.

### n8n workflow: `topic-reviewer`

Import [n8n-workflows/topic-reviewer.json](/Users/hryhorii.khyzhniakov/projects/facebook-automation/n8n-workflows/topic-reviewer.json) into n8n.

Purpose:

- runs the morning AI topic review for every active topic category
- calls `POST /api/internal/topic-suggestions/review` per category
- aggregates the results, logs the workflow run and per-category operations, and sends one Telegram summary

Schedule:

- daily at `0 6 * * *` UTC

Expected n8n environment variables:

```sh
NESTJS_API_URL=http://localhost:3001
NESTJS_API_KEY=your-random-32-char-string-here
APP_URL=http://localhost:5173
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_CHAT_ID=545811706
```

If you run n8n through this repository's Docker Compose, `NESTJS_API_URL`, `NESTJS_API_KEY`, and `APP_URL` are already mapped into the `n8n` container. `NESTJS_API_KEY` reuses `INTERNAL_API_KEY`, and Telegram delivery still uses plain HTTP requests with `TELEGRAM_BOT_TOKEN` plus `TELEGRAM_CHAT_ID`, so no separate n8n credentials are required.

Manual test flow:

1. Ensure at least two enabled topic categories exist, for example `astronomy` and `ai`.
2. Open `topic-reviewer` in the n8n UI and click `Execute Workflow`.
3. Verify that each enabled category triggers `POST /api/internal/topic-suggestions/review`.
4. Verify a `workflow_runs` row is created with `workflow_name = 'topic-reviewer'`.
5. Verify `workflow_operations` rows are created for every reviewed category, plus `category_review_failed` rows when a category fails.
6. Verify the Telegram summary arrives with the expected totals and that new `topic_suggestions` rows are created with `status = 'pending_approval'`.
7. To test the total-failure path, temporarily remove or invalidate the Anthropic key inside the running stack, execute the workflow again, and verify the run is marked `failed` and Telegram receives the failure alert.

### GitHub Secrets

Configure the following secrets in **Settings → Secrets and variables → Actions** for your GitHub repository.

---

#### Tailscale (required for CI/CD networking)

| Secret | Description | How to obtain |
|--------|-------------|---------------|
| `TS_OAUTH_CLIENT_ID` | Tailscale OAuth client ID | Go to [tailscale.com/settings/oauth](https://login.tailscale.com/admin/settings/oauth), create a new OAuth client with `devices:core` scope and the `tag:ci` tag |
| `TS_OAUTH_SECRET` | Tailscale OAuth client secret | Generated alongside the client ID in the same OAuth screen |
| `HOME_SERVER_TAILSCALE_HOSTNAME` | Tailscale MagicDNS hostname of your home server (e.g. `homeserver`) | Run `tailscale status` on the home server and use the MagicDNS name shown |

> The Tailscale OAuth client must be allowed to act as `tag:ci`. Ensure that tag is defined in your [ACL policy](https://login.tailscale.com/admin/acls) before creating the client.

---

#### SSH access to home server

| Secret | Description | How to obtain |
|--------|-------------|---------------|
| `SSH_PRIVATE_KEY` | Private SSH key used by CI to connect to the home server | Generate a dedicated key pair: `ssh-keygen -t ed25519 -C "github-actions" -f ~/.ssh/github_actions`. Add the **public** key to `~/.ssh/authorized_keys` on the home server. Paste the **private** key here. |
| `SSH_USER` | Linux username on the home server (e.g. `ubuntu`) | The user that owns the project directory on the server |
| `SSH_HOST_PATH` | Absolute path to the project root on the home server (e.g. `/home/ubuntu/fb-page-automation`) | Path where you cloned this repo on the server |

---

### Home server prerequisites

1. Clone this repo to the path you set in `SSH_HOST_PATH`:
   ```sh
   git clone https://github.com/<your-org>/facebook-automation.git ~/fb-page-automation
   ```

2. Create `.env.prod` from the example:
   ```sh
   cp .env.example .env.prod
   # fill in all values
   ```

3. Ensure Docker with the Compose plugin and Git are installed.

4. Ensure the `prod` branch exists and is checked out on the server. The deploy script runs `git pull origin prod` automatically.

---

### Deployment flow

- Every pull request triggers **CI** (lint + typecheck + build).
- Merging or pushing directly to the `prod` branch triggers the **Deploy** workflow, which SSHes into the home server over Tailscale and runs `infra/scripts/deploy.sh`.
- n8n workflow exports are triggered manually via **Actions → Export n8n Workflows → Run workflow**.

## Facebook Token Bootstrap

The Facebook page token is now stored in the `facebook_credentials` table and refreshed outside the app lifecycle. The app still supports `FACEBOOK_ACCESS_TOKEN` during migration, but the primary path is DB-backed credentials.

### Required environment variables

Make sure these values are present in `.env.local`, `.env.prod`, or your deployment environment:

```sh
FACEBOOK_PAGE_ID=your_page_id
FACEBOOK_APP_ID=your_app_id
FACEBOOK_APP_SECRET=your_app_secret
INTERNAL_API_KEY=your-random-32-char-string-here
```

### First-time bootstrap with SQL

Run the migrations first:

```sh
pnpm db:migrate:local
```

Insert the initial long-lived user token and page token manually:

```sql
INSERT INTO facebook_credentials (
  app_id,
  app_secret,
  user_access_token,
  page_access_token,
  token_expires_at,
  last_refreshed_at
)
VALUES (
  'YOUR_FACEBOOK_APP_ID',
  'YOUR_FACEBOOK_APP_SECRET',
  'YOUR_LONG_LIVED_USER_ACCESS_TOKEN',
  'YOUR_PAGE_ACCESS_TOKEN',
  NOW() + INTERVAL '60 days',
  NOW()
);
```

Only one row must exist in `facebook_credentials`. The service enforces this singleton contract and will fail fast if multiple rows appear.

### How to obtain the first token

Per Meta's official access token flow, you first need a short-lived **User** token, then exchange it for a long-lived User token, and only after that request the Page token from `/accounts` ([Meta docs](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived)).

1. In Meta for Developers, create or open your app and make sure your Facebook account has access to that app in development mode.
2. Make sure the same Facebook account has a role on the target Facebook Page.
3. Open Graph API Explorer and generate a short-lived **User** token for your app.
4. Grant the page-related permissions your automation needs. At minimum for bootstrap, the token must be able to list pages; for posting/comment automation you will typically also need the page publishing/engagement permissions already used by your app.
5. Exchange that short-lived token for a long-lived User token:

```sh
curl "https://graph.facebook.com/v22.0/oauth/access_token?grant_type=fb_exchange_token&client_id=$FACEBOOK_APP_ID&client_secret=$FACEBOOK_APP_SECRET&fb_exchange_token=$SHORT_LIVED_USER_TOKEN"
```

6. Use the returned long-lived User token to fetch the Page token:

```sh
curl "https://graph.facebook.com/v22.0/me/accounts?access_token=$LONG_LIVED_USER_TOKEN&fields=id,name,access_token"
```

7. In the response, find the object where `id` equals your `FACEBOOK_PAGE_ID` and copy its `access_token`.
8. Bootstrap the app with either:
   SQL insert into `facebook_credentials`, or
   `PATCH /api/credentials/facebook` with the long-lived User token and expiry date.

If `/me/accounts` does not return your page, the usual cause is one of these:

- the token belongs to a different Facebook user
- that user does not have a role on the page
- the app did not receive the needed page permissions
- you generated a Page token too early instead of starting from a User token

### Bootstrap via internal API

If you already have a refreshed user token and want the backend to resolve/store the page token for you:

```sh
curl -X PATCH http://localhost:3001/api/credentials/facebook \
  -H 'Content-Type: application/json' \
  -H 'x-internal-key: YOUR_INTERNAL_API_KEY' \
  -d '{
    "user_access_token": "YOUR_LONG_LIVED_USER_ACCESS_TOKEN",
    "expires_at": "YOUR_TOKEN_EXPIRES_AT_ISO_UTC"
  }'
```

If you are bootstrapping manually and do not have the exact expiry timestamp from Facebook yet, use the real refresh time plus 60 days. For example, if the token was refreshed on April 11, 2026 at 17:36 in Kyiv time, the matching UTC timestamp is:

```text
2026-06-10T14:36:00.000Z
```

### n8n workflow

Import [n8n-workflows/token-refresher.json](/Users/hryhorii.khyzhniakov/projects/facebook-automation/n8n-workflows/token-refresher.json) into n8n.

Expected n8n environment variables:

```sh
NESTJS_API_URL=http://localhost:3001
NESTJS_API_KEY=your-random-32-char-string-here
FACEBOOK_APP_ID=your_app_id
FACEBOOK_APP_SECRET=your_app_secret
FACEBOOK_PAGE_ID=your_page_id
TELEGRAM_CHAT_ID=your_chat_id
```

If you run n8n through this repository's Docker Compose, `NESTJS_API_KEY` is already mapped from `INTERNAL_API_KEY`, so both values should be the same secret.
`FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, and `FACEBOOK_PAGE_ID` must also be available inside the `n8n` container, not only inside the API container.

For local development, keep the same values in `.env.local` as well, especially:

```sh
FACEBOOK_APP_ID=your_app_id
FACEBOOK_APP_SECRET=your_app_secret
FACEBOOK_PAGE_ID=your_page_id
INTERNAL_API_KEY=your-random-32-char-string-here
NESTJS_API_KEY=your-random-32-char-string-here
NESTJS_API_URL=http://localhost:3001
TELEGRAM_CHAT_ID=your_chat_id
```

The workflow sends Telegram messages through plain HTTP requests using `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`, so no separate Telegram credential is required in n8n. The workflow now owns the whole automation:

- manual trigger or every 50 days: refreshes the Facebook user token, resolves the page token, persists both via the internal API, and sends success/failure alerts
- daily at 09:00: checks `days_remaining` from the internal status endpoint and sends `⚠️ FB token expires in {N} days. Refresh needed.` when the token is within 7 days of expiry
