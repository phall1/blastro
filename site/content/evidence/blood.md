---
version: Blood 0.0.22
---
```blood
let first: view Beat = beats[0]
beats.push(Beat { at: 7.0, force: 0.5 })
beats[0].force = 0.2
std.sys.Stdio.write_out("${first.force}\n")?
```

---

```text
[access] rejected live_view: cannot mutate or move `beats` while a view of it is still live
  --> blood/push/push.blood:10:5
   |
10 |     beats.push(Beat { at: 7.0, force: 0.5 })
 at blood/push/push.blood:9:28 (expr 13): borrowed here
 --> blood/push/push.blood:9:28
  |
9 |     let first: view Beat = beats[0]
```
