---
order: 5
title: Property tests
line: Let the test runner find a failing input and shrink it.
---
## A missing cent

This function splits a bill and returns what each person pays. Amounts are in cents. A `u64` is a whole number, zero or more.

```blood
fn split(total: u64, people: u64) -> Vec<u64> {
    let share = total / people
    let shares: Vec<u64> = []
    for _ in 0..people { shares.push(share) }
    shares
}
```

You test it with $10.00 between 4 people. Each pays $2.50, and the test passes. But Blood drops the remainder when it divides whole numbers. Split $24.65 between 8 people and each pays $3.08, which makes $24.64. One cent is missing.

## How Blood finds it

A property test states a rule, and the test runner generates the inputs. The rule here is that the shares must add up to the bill:

```blood
test "a split bill adds up" (seed: u64, mut random: std.Tape) {
    let total = random.pick(10_000)
    let people = 1 + random.pick(12)
    let sum: u64 = 0
    for share in split(total, people) { sum += share }
    assert sum == total
}
```

The runner supplies both parameters. `random.pick(12)` picks a whole number from 0 to 11, and `seed` lets you repeat a run with the same picks.

When an input fails, the runner tries smaller ones and keeps each one that still fails. This is called shrinking. It leaves you with a small input that you can check by hand.

## Try it

1. Press "run the one example". It passes.
2. Press "run the property test", and watch the failing bill shrink.
3. Tick "the fix". The loop in the code changes. Run the property test again.

---

## Why the small input helps

The demo stops at 1 cent between 2 people. Each pays nothing, and the function loses the cent.

The demo imitates Blood's test runner. When we ran this test with `blood test`, it first failed on $24.65 between 8 people and shrank that to the same 1 cent between 2 people.

The fix hands out the remainder: if 5 cents are left over, the first 5 people pay one extra cent each. A passing property test is weaker than a proof, because it tries only some of the inputs.
