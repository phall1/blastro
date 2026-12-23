---
order: 3
title: Concurrency
line: Start several requests at once, and decide what happens to the rest when one finishes or fails.
---
## Requests that keep running

Three servers hold the same file. You ask all three at once, to get the file sooner. One of them fails. The other two are still working.

In many languages, those two requests keep running unless you write code to stop them. They hold their connections open, and their results arrive after your program has moved on.

## How Blood handles it

In Blood, you start the requests inside a block:

```blood
let file = race_ok {
    fetch("us")?,
    fetch("eu")?,
    fetch("asia")?,
}
```

The word before the block decides when it ends:

- `all` waits until every request succeeds. The first failure ends the block, and the block fails.
- `race` takes the first request to finish, even if it failed.
- `race_ok` takes the first request to succeed. It fails only if they all fail.

When the block ends early, Blood cancels the requests that are still running and waits for them to stop. The line after the block runs only when none are left. In Blood, a call that can fail needs a `?` after it, which passes any error on. Here it passes the error to the block.

## Try it

1. Press `all`, `race` and `race_ok` in turn. Compare when each block ends and what it returns.
2. Untick "the Asia server is broken", and press all three again.

---

## What each word did

With Asia broken, its failure arrives first, after 140 ms. It ends `all`, which needs every result, and it ends `race`, which takes whatever comes first. `race_ok` ignores the failure and returns the file from the US server at 220 ms.

With Asia working, `all` takes 340 ms because it waits for Europe, the slowest server. The other two return Asia's file at 140 ms and cancel the rest.

The demo is a simulation. We ran the same blocks in Blood, with three tasks that sleep for 220, 340 and 140 ms, and the results and times agree.
