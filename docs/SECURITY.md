# Security model

## Trust boundaries

- Minecraft client: untrusted input.
- Behavior Pack observations: validate before forwarding.
- Bridge service: policy enforcement boundary.
- AI provider output: untrusted.
- Action controller: final enforcement point.

## Required controls

- Authenticate server-to-bridge connections.
- Keep secrets out of source control and Behavior Pack files.
- Use TLS across untrusted networks.
- Apply payload limits, timeouts, and rate limits.
- Validate every field against a schema.
- Allowlist action types and parameter ranges.
- Require explicit approval at autonomy Level 2.
- Make pause/stop available without contacting the AI provider.
- Avoid logging credentials or unnecessary personal data.

## Vulnerability reports

Do not publish secrets, exploit details, or private server information in public issues. Use a private reporting channel once configured.
