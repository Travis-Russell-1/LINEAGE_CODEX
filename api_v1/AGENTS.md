# Speedrun / VODVault Backend Rules

- This is a Go-first backend. Keep core platform behavior in Go packages with testable interfaces.
- Never add password auth. Accounts are OAuth-primary plus email/code fallback only.
- Never add phone or SMS auth.
- Keep `api/src` mirror behavior separate from the native `api/v1` platform API.
- Preserve DTK and `xxhash52` consistency with `twCore.MakeIDxx52`; primary key derivation must remain cross-system stable.
- Preserve the two-step DTK-preserving Aerospike write pattern.
- Avoid hidden O(total keys) scans in listing endpoints. Listing APIs should use maintained indexes, cached metadata, pagination, or bounded queries.
- Prefer batch fetch and lookup-index patterns over per-record fanout.
- Treat `srio_v1_accounts` as the login/account layer and `srio_v1_users` as the SRC runner identity layer.
- Do not bind accounts to SRC users at registration time; SRC identity claim is a later verification flow.
- Registration POA is limited to `twitch`, `youtube`, or `email`. Additional providers may be linked later but cannot create accounts.
- Every POA auth attempt must check the matching ban lookup before account creation.
- Temporary bans self-resolve in auth/middleware using `ban_expires_at`; do not introduce cron for expiry.
