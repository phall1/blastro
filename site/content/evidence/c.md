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
4.54609e-41
4.30437e-41
4.57552e-41
with -O2:
0.8
```
