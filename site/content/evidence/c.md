---
version: Clang 21.1.8
---
```c
Beat *first = &beats[0];
beats = realloc(beats, 14 * sizeof(Beat));
beats[7].force = 0.5;
beats[0].force = 0.2;
printf("%g\n", first->force);
```

---

```text
4.57258e-41
4.04134e-41
4.02159e-41
with -O2:
0.8
```
