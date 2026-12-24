---
version: Rust 1.100.1
---
```rust
let first = &beats[0];
beats.push(Beat { at: 7.0, force: 0.5 });
beats[0].force = 0.2;
println!("{}", first.force);
```

---

```text
error[E0502]: cannot borrow `beats` as mutable because it is also borrowed as immutable
 --> rust.rs:7:5
  |
6 |     let first = &beats[0];
  |                  ----- immutable borrow occurs here
7 |     beats.push(Beat { at: 7.0, force: 0.5 });
  |     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ mutable borrow occurs here
8 |     beats[0].force = 0.2;
9 |     println!("{}", first.force);
  |                    ----------- immutable borrow later used here

```
