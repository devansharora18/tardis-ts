---
title: Async data
description: Load, refetch, and cancel data with createResource and createMutation.
group: Guides
order: 4
---

# Async data

This page loads data, refetches it, and cancels stale requests.

## Goal

Fetch a list, show loading and error states, refetch on demand, and submit a mutation.

## Final code

```tsx
import '@devansharora18/tardis-ts/web'
import {
  createMutation,
  createResource,
  render,
} from '@devansharora18/tardis-ts/scene'

type Item = { id: number; title: string }

function App() {
  const people = createResource<Item[]>((signal) =>
    fetch("/api/people", { signal }).then((response) => response.json()),
  )
  const save = createMutation<{ title: string }, Item>((input, signal) =>
    fetch("/api/people", {
      method: "POST",
      body: JSON.stringify(input),
      signal,
    }).then((response) => response.json()),
  )

  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>People</h1>
      <button onClick={() => people.refetch()}>Refetch</button>
      {people.loading() ? <p>Loading...</p> : null}
      {people.error() ? <p>{people.error()?.message}</p> : null}
      {(people.data() ?? []).map((item) => (
        <p key={item.id}>{item.title}</p>
      ))}
      <button
        onClick={() => void save.mutate({ title: "New person" })}
        disabled={save.loading()}
      >
        {save.loading() ? 'Saving...' : 'Add person'}
      </button>
    </main>
  )
}

render(<App />)
```

## Walkthrough

`createResource` calls the fetcher immediately. It passes an `AbortSignal`.
The previous request aborts on `refetch` and on dispose.
A stale response is ignored. The last request wins.

`createMutation` starts idle. `mutate` sets loading, aborts the previous call, and stores the latest result.

## Variations

- Pass `{ initial: [] }` to `createResource` for an empty state.
- Use `onSuccess` to update a local list.
- Use `onError` to show a message.
- Use `dispose` to cancel without unmounting.

## Limits

- No Suspense and no async transitions.
- No cache shared across components.
- No retry policy. Call `refetch` yourself.
- The fetcher must return a Promise. Synchronous values are not supported.

## See also

- [createResource](../reference/api/createResource.md)
- [createMutation](../reference/api/createMutation.md)
- [Forms](forms.md)
