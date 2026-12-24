package main

import "fmt"

type Beat struct{ at, force float32 }

func main() {
	beats := make([]Beat, 7)
	beats[0].force = 0.8
	// show
	first := &beats[0]
	beats = append(beats, Beat{7, 0.5})
	beats[0].force = 0.2
	fmt.Println(first.force)
}
