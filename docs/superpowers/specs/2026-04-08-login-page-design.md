# Login Page Redesign

Date: 2026-04-08
Status: Proposed
Direction: Friendly Welcome Split

## Goal

Redesign the sign-in page so it feels warm, clear, and easy to trust.

The page should work for:

- first-time casual players who want reassurance before signing in
- returning players who want the fastest path back to their account
- a mixed audience, with Google kept as the clear primary action

## Problems In The Current Page

- The page reads like two equal-weight panels instead of one guided flow.
- The current copy sounds too much like a migration notice rather than a player-facing welcome.
- The hierarchy is weak. The Google action is present, but the page does not strongly guide users toward it.
- The benefit tiles are visually repetitive and do not add much warmth or clarity.
- The Thai CTA `ใช้ Google ต่อ` sounds unnatural in product UI.

## Design Direction

Use a `Friendly Welcome Split` layout:

- a warm welcome panel on the left
- a compact sign-in action card on the right
- clear reassurance that casual play still works without forcing account creation
- softer, more natural copy in both English and Thai

The visual tone should stay consistent with ThaiChess:

- dark warm surfaces
- green as the action accent
- friendlier spacing and hierarchy
- less “system screen” energy

## Layout

### Desktop

Use a two-column layout with stronger hierarchy:

- Left column: welcome label, headline, short support paragraph, two compact reassurance points, back-to-play action
- Right column: sign-in card with Google as the primary action, email as a fallback action, inline email flow when expanded

The left side explains the value of signing in. The right side is where the decision happens.

### Mobile

Stack in this order:

1. welcome content
2. primary Google action
3. email fallback action
4. expanded email flow when requested
5. back-to-play action if not already visible in the natural scroll path

This preserves the friendly introduction while keeping the primary action near the top.

## Components

### 1. Welcome Panel

Purpose:

- reduce friction for first-time users
- explain the value of signing in without making it feel mandatory

Content:

- `Sign in` label
- short, friendly headline
- supporting paragraph
- two concise reassurance points
- back-to-play button

The reassurance points should replace the current three equal tiles. They should read more like quick comfort cues than feature cards.

### 2. Sign-In Action Card

Purpose:

- make the primary decision obvious
- give returning players a fast path

Content:

- short action-oriented title
- one sentence of support copy
- primary Google button
- secondary email button

The Google button should visually dominate through color, contrast, and placement. The email action should remain available but quieter.

### 3. Email Fallback Section

Purpose:

- provide a backup path without competing with the primary action

Behavior:

- hidden by default
- expands inline within the sign-in card
- preserves the current two-step flow: enter email, then verify code

Presentation:

- clearer step labels
- calmer spacing
- feedback messages placed close to the form that triggered them

## Copy Direction

The page copy should sound welcoming, plain, and direct.

Avoid:

- technical rollout language
- repeated explanations
- stiff “method chooser” phrasing

Prefer:

- short, player-centered sentences
- clear explanation that Google is fastest
- clear reassurance that email is still available if needed

### Thai Copy Decisions

Replace:

- `ใช้ Google ต่อ`

With:

- `เข้าสู่ระบบด้วย Google`

Keep the fallback CTA as:

- `ใช้อีเมลแทน`

This keeps the Thai copy natural and explicit.

## Data And Behavior

No API, schema, or auth-flow changes are required.

Reuse the existing behavior:

- `signInWithGoogle()` for the primary action
- `requestCode()` and `verifyCode()` for the email fallback
- current redirect to `/account` after successful sign-in
- current redirect away from the page when a user is already authenticated

Preserve:

- anonymous play messaging
- inline email verification flow
- existing loading, success, and error states

## Error Handling

- Keep Google and email loading states explicit on their own actions.
- Keep success and error messages inline within the sign-in card.
- Do not let the email fallback feel broken if the user switches between steps.
- Clear stale notices when changing between Google and email actions.

## Testing

Focus testing on:

- Google remains the primary visible sign-in action
- email fallback remains available and expandable
- the page still does not render any Facebook sign-in action
- updated English and Thai CTA text renders correctly
- the inline email flow still shows the correct step content

## Scope

In scope:

- login page layout redesign
- copy rewrite for sign-in messaging
- Thai CTA correction for Google sign-in
- refinement of the inline email fallback presentation

Out of scope:

- changes to auth providers
- changes to the backend sign-in flow
- onboarding beyond this page
- account dashboard changes

## Recommendation

Implement this as a focused UI and copy pass on the existing login route.

This keeps the technical risk low, improves the first impression immediately, and fixes the Thai copy issue without expanding the auth scope.
