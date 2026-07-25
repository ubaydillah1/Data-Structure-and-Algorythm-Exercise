package main

import "fmt"

func mergeSort(arr []int) []int {
	if len(arr) <= 1 {
		return arr
	}

	mid := len(arr) / 2
	leftArr := append([]int{}, arr[:mid]...)
	rightArr := append([]int{}, arr[mid:]...)

	return merge(mergeSort(leftArr), mergeSort(rightArr))
}

func merge(leftArr []int, rightArr []int) []int {
	sortedArray := []int{}

	for len(leftArr) > 0 && len(rightArr) > 0 {
		if leftArr[0] >= rightArr[0] {
			sortedArray = append(sortedArray, rightArr[0])
			rightArr = rightArr[1:]
		} else {
			sortedArray = append(sortedArray, leftArr[0])
			leftArr = leftArr[1:]
		}
	}

	sortedArray = append(sortedArray, rightArr...)
	sortedArray = append(sortedArray, leftArr...)

	return sortedArray
}

func main() {
	fmt.Println(mergeSort([]int{4, 6, 6, -4, -6, -6, -2}))
}
