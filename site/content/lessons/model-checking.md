---
order: 4
title: Model checking
line: Test every order of events, and find the shortest one that breaks a rule.
---
## One seat, sold twice

A ticket shop has one seat left. Ada and Bo both want it. Each of them looks to see whether the seat is free, then pays.

You test the shop: Ada looks and pays, then Bo looks and finds the seat gone. The test passes. But if Bo looks before Ada pays, they both see a free seat, both pay, and the shop sells the seat twice. Your test doesn't cover that order.

## How Blood finds it

A model checker is a program that tries every order. You describe the state of the shop, the steps that can happen, and a rule that must always hold. The state here is the number of seats sold and what Ada and Bo have each done so far.

Blood's model checker is a package called `verify`. This is the rule, written for it:

```blood
fn check(_m: Self, shop: Shop, mut broken: Vec<verify.FailureId>) {
    if shop.sold > 1 { broken.push(sold_twice()) }
}
```

The checker calls `check` in every state it reaches. (`_m` is the model itself, which this rule doesn't need.) If the shop has sold more than one seat, `check` adds a failure to `broken`, and the checker reports the shortest list of steps that breaks it.

## Try it

1. Press "Ada looks", "Bo looks" and the other steps in an order that sells the seat twice. Press "start again" for another try.
2. Press "check every order", and read the shortest order that breaks the rule.
3. Tick "the fix", and press "check every order" again.

---

## What the result proves

Without the fix, the shop sells the seat twice after four steps. The `verify` package gives the same answer when you run this model as a Blood test: "sold twice after 4 steps".

With the fix, paying is one step that checks the seat again and turns the buyer away if it has gone. The checker reaches all 10 possible states, and the rule holds in each. That proves the rule for this model. It doesn't prove that the real shop's code matches the model.
