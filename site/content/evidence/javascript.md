---
version: Node v24.22.0
---
```javascript
const first = beats[0];
beats.push({ at: 7, force: 0.5 });
beats[0].force = 0.2;
console.log(first.force);
```

---

```text
0.2
```
