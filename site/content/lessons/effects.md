---
order: 2
title: Effects
line: See which outside services a function uses, and replace them in a test.
---
## A test that fails in the evening

This function returns a greeting that depends on the time. The second line turns the clock's nanoseconds into an hour from 0 to 23.

```blood
fn greeting() -> str needs { std.sys.Clock } {
    let hour = std.sys.Clock.wall().ns / 3_600_000_000_000 % 24
    if hour < 12 { "good morning" } else { "good evening" }
}
```

Suppose a test expects "good morning". With the computer's own clock, the test passes at 09:00 and fails at 20:00.

## How Blood handles it

Reading a clock is an effect: the function uses a service outside its own code. In Blood, `needs` lists every such service. If `greeting` read the clock without listing it, the compiler would reject the function.

`std.sys.Clock` is the name of a service, and more than one clock can fill it. The caller picks one with `provide`, and every call inside that block uses it:

```blood
test "greets in the morning" {
    provide { std.sys.Clock.Fixed } {
        assert greeting() == "good morning"
    }
}
```

`Clock.Fixed` is a clock for tests. It always reads midnight on 1 January 1970. `Clock.Live` is the computer's clock.

## Try it

1. Choose `Clock.Live`. Press "09:00" and "run the test". Then press "20:00" and "run the test". These buttons set the computer's clock in the demo.
2. Choose `Clock.Fixed`, and run the test at both times again.

---

## Why the fixed clock works

`greeting` contains the same code in every run. The `provide` line decides whether the time matters. With `Clock.Live`, the function reads the computer's clock, so the result depends on when you run the test. With `Clock.Fixed`, the hour is always 0, and the test always passes.

You can replace files, the network and random numbers in the same way. A test can give a function a file system that exists only in memory, and the function writes to it without touching the disk.
