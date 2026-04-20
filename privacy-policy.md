# Privacy Policy — Науковий Фронт Automation

**Last updated:** April 20, 2026

## 1. Overview

This Privacy Policy describes how the "Науковий Фронт Automation" application
(hereinafter — "the Application") handles information in connection with its use
of the Facebook Graph API.

The Application is a self-hosted automation tool that publishes science and
technology content in Ukrainian to the Facebook Page "Науковий Фронт"
(Page ID: 1055285501002280). The Application is operated by the Page
administrator for internal, non-commercial use and is not offered to
third-party users.

## 2. Data Controller

- **Operator:** Hryhorii Khyzhniakov
- **Contact email:** [hryhorii.khyzhniakov@gmail.com]
- **Facebook Page:** https://www.facebook.com/makhnogk

## 3. Information We Access

The Application accesses the following data via the Facebook Graph API v22:

- **Page access token** — used exclusively to publish posts to the Page owned
  by the operator.
- **Page metadata** (Page ID, Page name) — used to identify the target Page
  for publishing.
- **Post Insights** (reach, engagement, reactions) — collected for internal
  analytics of the operator's own posts.
- **Comments on the Page's own posts** — processed for moderation and reply
  workflows managed by the operator.

The Application **does not** collect, store, or process personal data of
Facebook users who interact with the Page, beyond what is strictly necessary
for comment moderation (commenter public name and comment text, stored for
the sole purpose of moderation workflow).

## 4. How We Use the Information

The accessed data is used solely for the following purposes:

- Publishing science and technology content to the Page operated by the owner.
- Collecting analytics on the operator's own posts to improve content quality.
- Moderating comments on the operator's own posts (hiding toxic comments,
  drafting replies).
- Sending operational notifications to the operator via Telegram (e.g.,
  publishing errors, budget alerts).

The Application does not use accessed data for advertising, profiling of
third parties, resale, or any purpose other than operating the owner's own
Facebook Page.

## 5. Data Storage and Security

- All data is stored on a self-hosted server (PostgreSQL database) under the
  sole control of the operator.
- Access to the server is restricted via Tailscale private network.
- Facebook access tokens are stored as environment variables and are never
  committed to source control or shared with third parties.
- The Application's source code is available at
  https://github.com/MakhnoGK/facebook-automation for transparency.

## 6. Data Sharing

The Application does not share accessed Facebook data with any third party,
except for the following processors used strictly for operating the Page:

- **Anthropic (Claude API)** — used to generate and score Ukrainian-language
  post drafts. Only content drafts (not user data) are sent.
- **OpenAI (DALL-E 3 API)** — used to generate cover images. Only image
  prompts (not user data) are sent.
- **Telegram** — used to deliver operational alerts to the operator's
  personal chat. No third-party user data is sent.

## 7. Data Retention

- Posts and their metadata: retained indefinitely for analytics and archival.
- Comments data: retained for moderation purposes; may be deleted at any time.
- Access tokens: rotated every 60 days (Page tokens) or as provided by
  Facebook Business Manager (System User tokens).

## 8. User Rights

If you are a Facebook user who has interacted with the "Науковий Фронт" Page
(e.g., by commenting) and wish to request deletion of any data associated
with your interaction, please contact the operator at the email above. The
operator will process such requests within 30 days.

## 9. Data Deletion Request

To request deletion of any data the Application may hold about you, send an
email to [hryhorii.khyzhniakov@gmail.com] with the subject line "Data Deletion
Request" and include the Facebook username or user ID associated with your
interaction. The operator will confirm deletion within 30 days.

## 10. Children's Privacy

The Page and the Application are not directed to children under the age of
13. The Application does not knowingly process data of children.

## 11. Changes to This Policy

This Privacy Policy may be updated from time to time. The latest version is
always available at the URL where this document is hosted. Material changes
will be indicated by updating the "Last updated" date.

## 12. Contact

For any questions regarding this Privacy Policy, contact:
[hryhorii.khyzhniakov@gmail.com]