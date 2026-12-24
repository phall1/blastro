struct Beat { at: f32, force: f32 }

fn main() {
    let mut beats: Vec<Beat> = (0..7).map(|at| Beat { at: at as f32, force: 0.8 }).collect();
    // show
    let first = &beats[0];
    beats.push(Beat { at: 7.0, force: 0.5 });
    beats[0].force = 0.2;
    println!("{}", first.force);
}
