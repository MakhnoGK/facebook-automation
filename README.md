# Facebook Page Automation

A self-hosted automation system for a tech/science Facebook page.

## Setup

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
