---
version: Blood 0.0.22
---
```blood
fn quicken(mut heart: Heart) {
    heart.rate += 1
    heart.beats.clear()
}

fn during(mut heart: Heart) -> f32 {
    let first: view Beat = heart.beats[0]
    quicken(mut heart)
    first.force
}
```

---

```text
[access] rejected live_view: cannot mutate or move `heart` while a view of it is still live
  --> blood/edited/edited.blood:14:5
   |
14 |     quicken(mut heart)
 at blood/edited/edited.blood:13:28 (expr 1): borrows `heart` here
  --> blood/edited/edited.blood:13:28
   |
13 |     let first: view Beat = heart.beats[0]
```
