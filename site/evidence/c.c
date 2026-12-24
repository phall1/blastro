#include <stdio.h>
#include <stdlib.h>

typedef struct { float at, force; } Beat;

int main(void) {
    Beat *beats = calloc(7, sizeof(Beat));
    beats[0].force = 0.8;
    Beat *gap = malloc(56);
    // show
    Beat *first = &beats[0];
    beats = realloc(beats, 14 * sizeof(Beat));
    beats[7].force = 0.5;
    beats[0].force = 0.2;
    printf("%g\n", first->force);
}
