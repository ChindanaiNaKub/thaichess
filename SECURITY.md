# Security Policy

## Reporting a vulnerability

Please report security issues privately instead of opening a public issue.

- Use GitHub's **Report a vulnerability** flow on the repository's Security tab when it is available.
- Include the affected route or component, steps to reproduce, and the impact you expect.

We will acknowledge the report, investigate it, and coordinate a fix and disclosure timeline with you.
Please avoid accessing other users' data, disrupting live games, or running automated load tests against production while validating a finding.

## Scope

In scope:

- Authentication, sessions, and two-factor flows
- Rate limiting, CORS, and CSRF/origin checks
- Game state integrity, rated Elo updates, and saved game data
- Uploaded avatars and any route that accepts user content

Out of scope:

- Findings that require access to a user's own account or browser only
- Best-practice suggestions without a demonstrated security impact
- Denial-of-service reports from unauthenticated traffic that are already mitigated by rate limits

## Supported versions

The repository is deployed from `main`; security fixes land there directly.
