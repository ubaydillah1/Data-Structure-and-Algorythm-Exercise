package main

import "fmt"

func cartesionProduct(arr1 []int, arr2 []int) [][]int {
	result := [][]int{}

	for i := 0; i < len(arr1); i++ {
		for j := 0; j < len(arr2); j++ {
			result = append(result, []int{arr1[i], arr2[j]})
		}
	}

	return result
}

func main() {
	a := []int{1, 2}
	b := []int{3, 4, 5}

	fmt.Println(cartesionProduct(a, b))
}
