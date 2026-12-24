---
version: Rust 1.100.1
---
```rust
fn quicken(heart: &mut Heart) {
    heart.rate += 1;
}

fn during(heart: &mut Heart) -> f32 {
    let first = &heart.beats[0];
    quicken(heart);
    first.force
}
```

---

```text
error[E0502]: cannot borrow `*heart` as mutable because it is also borrowed as immutable
  --> during.rs:11:5
   |
10 |     let first = &heart.beats[0];
   |                  ----------- immutable borrow occurs here
11 |     quicken(heart);
   |     ^^^^^^^^^^^^^^ mutable borrow occurs here
12 |     first.force
   |     ----------- immutable borrow later used here

```
