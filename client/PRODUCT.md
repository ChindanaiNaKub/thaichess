# Product

## Product Purpose

ThaiChess is a free, open-source online platform for Makruk (Thai chess). It exists so people can play, learn, and practice authentic Makruk instantly in the browser. Success means a player can start a game in seconds, understand how Makruk differs from Western chess, and return for live play, puzzles, lessons, and (when signed in) rated games.

## Positioning

Purpose-built for Makruk — not a generic chess site with Makruk bolted on. Free and playable without an account; structured lessons, live multiplayer, puzzle practice, and bot fallback so the player is never stuck waiting alone. Distinct from multi-variant sites (e.g. PyChess, PlayOK) by Makruk-first rules, learning path, and zero-friction onboarding.

## Capabilities and Constraints

- Live multiplayer Makruk over Socket.IO; bot play when no human opponent
- Puzzles, lessons / how-to-play, ratings (Elo on rated Games), leaderboards
- Guest play without signup; User accounts for persistent profile, ratings, history
- Bilingual English / Thai product UI
- Opt-in PrivacyAnalytics only after AnalyticsConsent; no advertising identity by default
- Voluntary Donation page for hosting/development costs
- Open source (npm workspaces: React/Vite client, Express server, shared engine)

Terminology (must preserve in product copy): Product = ThaiChess; game = Makruk; User vs Guest vs Player; Game (prefer over Match in user-facing copy); Rated game; Donation.

Undecided / not captured here: formal accessibility conformance target (WCAG level not set; keyboard/SR expectations exist in CONTRIBUTING); pricing beyond free + donations.

## Brand Commitments

- Product name in UI and marketing: **ThaiChess** (not Markrukthai / MarkrukThai — those are repo/engine names)
- Voice: curious, welcoming, respectful of tradition; never elitist
- Tagline direction from existing copy: Makruk as chess that evolved differently in Thailand; playable in seconds; no signup / no waiting

## Evidence on Hand

- Live product: https://thaichess.dev
- A11y expectations are covered by component tests (labels/roles) and keyboard support guidance in CONTRIBUTING
- Do not fabricate testimonials, press quotes, user counts, or competitive win rates not already in repo docs

## Product Principles

1. Instant play over gatekeeping — Guest can start before any account wall.
3. Never leave the player stranded — bot fallback and clear learning paths when live opponents are scarce.
4. Respect identity and privacy — clear User/Guest/Player language; analytics only with consent.
5. Bilingual by default — EN and TH are first-class, not an afterthought.
