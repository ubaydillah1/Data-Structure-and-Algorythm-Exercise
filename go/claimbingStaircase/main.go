package main

import "fmt"

func climbingStaircase(n int) int {
	if n <= 0 {
		return 0
	}

	if n <= 2 {
		return n
	}

	previous := 1
	current := 2

	for i := 3; i <= n; i++ {
		previous, current = current, previous+current
	}

	return current
}

func main() {
	fmt.Println(climbingStaircase(4))
	fmt.Println(climbingStaircase(5))
}
