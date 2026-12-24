---
version: Go 1.27.5
---
```go
first := &beats[0]
beats = append(beats, Beat{7, 0.5})
beats[0].force = 0.2
fmt.Println(first.force)
```

---

```text
0.8
```
