struct Beat { force: f32 }
struct Heart { beats: Vec<Beat>, rate: u64 }

// show
fn quicken(heart: &mut Heart) {
    heart.rate += 1;
}

fn during(heart: &mut Heart) -> f32 {
    let first = &heart.beats[0];
    quicken(heart);
    first.force
}
// end

fn main() { println!("{}", during(&mut Heart { beats: vec![Beat { force: 0.8 }], rate: 58 })); }
