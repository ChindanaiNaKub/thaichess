# TanStack Query Patterns Guide


## Table of Contents

2. Using Queries in Components
3. [Mutations with Invalidation](#mutations-with-invalidation)
4. [Optimistic Updates](#optimistic-updates)
5. [Toast Notifications](#toast-notifications)
7. Testing Patterns
8. Best Practices


## Mutations with Invalidation

Mutations modify data and should invalidate related queries to refresh the UI.


## Optimistic Updates

Optimistic updates make the UI feel faster by updating immediately and rolling back on error.

### When to Use

| Scenario | Use Optimistic? | Reason |
|----------|----------------|---------|
| Toggle favorite | ✅ Yes | User expects immediate feedback |
| Delete item | ✅ Yes | Item should disappear immediately |
| Submit form | ❌ No | Wait for server confirmation |
| Update profile | ⚠️ Maybe | Depends on UX requirements |


## Toast Notifications

We use toast notifications to provide user feedback on mutations.


## Query Prefetching

Prefetching loads data before the user navigates, making the app feel instant.

### When to Prefetch

| Trigger | Use Case | Example |
|---------|----------|---------|
| Hover | Navigation links | Header nav items |
| Idle | Likely next page | HomePage → Games |
| Focus | Input fields | Search suggestions |
| Mount | Critical data | User profile |


## Resources

- [React Query Best Practices](https://tkdodo.eu/blog/practical-react-query)
