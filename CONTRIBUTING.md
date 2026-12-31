# Contributing to ThaiChess

Thank you for your interest in making ThaiChess famous worldwide! Here's how to get started.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/YOUR_USERNAME/markrukthai.git`
3. Install dependencies: `npm install`
4. Start the dev server: `npm run dev`
5. Open http://localhost:5173

## Development

The project has three main parts:

- **`shared/`** — Game engine and types (used by both client and server)
- **`server/`** — Node.js + Express + Socket.IO backend
- **`client/`** — React + TypeScript + Tailwind frontend

### Useful Commands

```bash
npm run dev              # Start both server and client
npm run dev:server       # Server only (port 3000)
npm run dev:client       # Client only (port 5173)

# Quality checks (run before opening a PR)
npm run lint             # Oxlint across client and server
npm run typecheck        # TypeScript checks for client and server
npm test                 # Vitest suites for client and server
npm run verify           # lint + typecheck + test in one command
npm run test:e2e         # Playwright end-to-end tests

# Build for production
npm run build
```

### SEO sitemap / robots

Do **not** add `client/public/sitemap.xml` or `client/public/robots.txt`. Production crawl files are generated dynamically by `server/src/routes/seo.ts` from `getIndexablePaths()` in `shared/seo.ts`. Static copies in `client/public/` go stale and can shadow the dynamic routes.

## Making Changes

1. Create a feature branch: `git checkout -b feature/my-feature`
2. Make your changes
3. Ensure TypeScript compiles: `npx tsc --noEmit` in both `client/` and `server/`
4. Ensure the client builds: `npm run build --workspace=client`
5. Test your changes locally
6. Commit with a descriptive message
7. Push and open a Pull Request

### Branch Policy

- `main` is a protected branch and should only receive changes through pull requests
- Direct pushes to `main` should be blocked for everyone, including admins/owners
- Pull requests should only be merged after the required GitHub Actions checks pass
- If you are working solo, keep the same rule for yourself to avoid bypassing CI by accident

## Areas Where Help is Needed

- **Tournaments** — Scheduled events so players have a reason to show up together
- **UI/UX improvements** — Especially mobile experience
- **Accessibility** — Screen reader support, keyboard navigation
- **Testing** — Broader coverage for gameplay, auth, and regression cases
- **Documentation** — Strategy guides and keeping docs aligned with the code
- **Distribution** — Help players discover the site (share cards, community outreach)

## Code Style

- TypeScript with strict mode
- React functional components with hooks
- Tailwind CSS for styling
- Responsive UI: follow [docs/responsive.md](docs/responsive.md) for boards, breakpoints, touch targets, text zoom, and safe areas
- Descriptive variable names
- No unnecessary comments (code should be self-explanatory)
- ESLint with react-hooks exhaustive-deps rule enforced

## Testing

### Running Tests

From the project root (preferred for CI parity):

```bash
# Client + server Vitest suites (one-shot run, not watch mode)
npm test

# Playwright end-to-end tests
npm run test:e2e
```

Client workspace only (watch / UI / coverage helpers):

```bash
cd client

# Watch mode
npm test

# One-shot run
npm run test:run

# Vitest UI
npm run test:ui

# Coverage report
npm run test:coverage

# Playwright UI mode
npm run test:e2e:ui
```

### Test Structure

Tests are co-located with source code:

- `client/src/test/engine.test.ts` - Game engine logic tests
- `client/src/test/Board.test.tsx` - Board component tests
- `client/src/test/regression/` - Regression tests for fixed bugs
- `client/e2e/` - End-to-end tests with Playwright

See `docs/test-suite-audit.md` for the test-value ranking and guidance on what belongs in the suite.

### Test Patterns

**File naming:**
- Unit tests: `*.test.ts` and `*.test.tsx`
- E2E tests: `*.spec.ts`

**Test structure:**
```typescript
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

describe('Component/Feature Name', () => {
  it('should do something specific', () => {
    // Arrange
    const props = { ... };

    // Act
    render(<Component {...props} />);

    // Assert
    expect(screen.getByText('something')).toBeInTheDocument();
  });
});
```

### What to Test

**High priority (always test):**
- Game engine logic (move validation, check/checkmate detection)
- Component rendering and user interactions
- Socket.IO event handling and cleanup
- Accessibility (ARIA labels, keyboard navigation)

**Medium priority:**
- State management logic
- Custom hook behavior
- Edge cases and error handling

**Low priority (optional):**
- Pure UI components (buttons, icons)
- Third-party library integrations

### Regression Tests

When fixing a bug, add a regression test to prevent it from recurring:

1. Create test in `client/src/test/regression/`
2. Use naming: `{bug-name}-{YYYY-MM-DD}.test.ts`
3. Document: Bug symptoms, root cause, fix date

## Code Quality

### Linting

Run ESLint before committing. CI also runs the root lint gate on pull requests.

```bash
# Lint client + server (preferred)
npm run lint

# Auto-fix issues across workspaces
npm run lint:fix

# Or lint one workspace
npm run lint --workspace=client
npm run lint --workspace=server
```

### React Hooks Rules

**CRITICAL:** All useEffect/useCallback/useMemo dependencies must be declared.

- ESLint `exhaustive-deps` rule enforces this
- **Never disable the rule** without team approval
- Missing dependencies cause stale closures and infinite loops

**Example:**
```typescript
// WRONG - missing dependencies
useEffect(() => {
  socket.on('game_state', handleGameState);
  return () => socket.off('game_state', handleGameState);
}, []); // Missing handleGameState!

// CORRECT - all dependencies declared
useEffect(() => {
  socket.on('game_state', handleGameState);
  return () => socket.off('game_state', handleGameState);
}, [handleGameState]);
```

### Socket.IO Cleanup Patterns

**Always cleanup event listeners in useEffect:**

```typescript
useEffect(() => {
  const handleEvent = (data) => {
    // Handle event
  };

  // Register listener
  socket.on('event', handleEvent);

  // Cleanup - CRITICAL: pass handler reference
  return () => {
    socket.off('event', handleEvent);
  };
}, [deps]);
```

**Anti-patterns to avoid:**

- **Missing cleanup:** Causes memory leaks and duplicate listeners
- **Cleanup without reference:** `socket.off('event')` removes ALL listeners, including from other components
- **Listeners inside connect handler:** Creates duplicates on each reconnection

**Correct pattern (from useGamePageScreen.tsx):**
```typescript
useEffect(() => {
  const handleGameState = (gs: ClientGameState) => {
    setGameState(gs);
  };

  socket.on('game_state', handleGameState);

  return () => {
    socket.off('game_state', handleGameState); // Pass reference!
  };
}, [gameId, navigate]);
```

### TypeScript

- Run `npx tsc --noEmit` to check types without building
- Fix all type errors before committing
- Use `unknown` instead of `any` for uncertain types

## Questions?

Open an issue or start a discussion on GitHub. We're friendly!
