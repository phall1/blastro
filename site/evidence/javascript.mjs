const beats = Array.from({ length: 7 }, (_, at) => ({ at, force: 0.8 }));
// show
const first = beats[0];
beats.push({ at: 7, force: 0.5 });
beats[0].force = 0.2;
console.log(first.force);
