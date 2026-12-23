---
order: 1
title: Ownership
line: Tell from a function call whether the function reads your list, changes it or takes it.
---
## What a call leaves out

You have a list of guests, and you pass it to a function.

```js
const guests = ["Ada", "Bo"]
archive(guests)
```

In JavaScript, this call doesn't say what happens to the list. `archive` might read it, add a name, or keep it and change it later. To find out, you have to read `archive`.

## How Blood shows it

In Blood, every value has one owner: the variable or function responsible for freeing its memory. A function's parameters say what it may do with each value you pass. `Vec<str>` is a list of strings.

```blood
fn show(guests: Vec<str>)                    // may read the list
fn invite(mut guests: Vec<str>, name: str)   // may change the list
fn archive(move guests: Vec<str>)            // becomes the owner
```

You repeat `mut` or `move` when you call the function: `show(guests)`, `invite(mut guests, "Cy")`, `archive(move guests)`. The compiler rejects a call that leaves the word out.

These words apply only to parameters. You can always change a variable that you declared with `let`.

Reading one item, as in `let first = guests[0]`, copies nothing. `first` is a view: it points into the list's memory, and the list still owns the item.

## Try it

1. Start with program 1. Press "it compiles" or "the compiler rejects it".
2. Read the note beside each line. It says who owns the list at that point.
3. Press "next program", and work through all six.

---

## Why two programs fail

In program 3, `archive` becomes the owner of the list, so `guests` no longer owns anything. The compiler rejects the next line that uses `guests`. Program 4 gives `archive` a copy, and `guests` keeps the original.

In program 5, `first` is a view into the list. When a list outgrows its memory, `push` moves it somewhere larger and frees the old memory. `first` would then point at freed memory, so the compiler rejects the `push`. In program 6, the last use of `first` comes before the `push`, so the `push` compiles.

The compiler makes these checks before the program runs. Because it knows the owner of every value, it also knows when to free the memory, and Blood needs no garbage collector.
