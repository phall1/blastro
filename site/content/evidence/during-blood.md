---
version: Blood 0.0.22
---
```blood
fn quicken(mut heart: Heart) {
    heart.rate += 1
}

fn during(mut heart: Heart) -> f32 {
    let first: view Beat = heart.beats[0]
    quicken(mut heart)
    first.force
}
```

---

```text
0.8
```
