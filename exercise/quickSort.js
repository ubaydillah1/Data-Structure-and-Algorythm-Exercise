function quickSort(arr) {
  if (arr.length <= 1) return arr;

  const leftArray = [];
  const rightArray = [];
  const pivot = arr[arr.length - 1];

  for (let i = 0; i < arr.length - 1; i++) {
    if (pivot > arr[i]) {
      leftArray.push(arr[i]);
    } else {
      rightArray.push(arr[i]);
    }
  }

  return [...quickSort(leftArray), pivot, ...quickSort(rightArray)];
}

console.log(quickSort([6, 4, 3, 2, 1, 2, 3, 4, 5]));
