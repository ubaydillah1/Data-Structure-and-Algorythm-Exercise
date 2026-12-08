function recursiveBinarySearch(arr, number) {
  return search(arr, number, 0, arr.length - 1);
}

function search(arr, number, leftIndex, rightIndex) {
  if (leftIndex > rightIndex) return -1;

  const middleIndex = Math.floor((leftIndex + rightIndex) / 2);

  if (number === arr[middleIndex]) return middleIndex;

  if (number < arr[middleIndex]) {
    return search(arr, number, leftIndex, middleIndex - 1);
  } else {
    return search(arr, number, middleIndex + 1, rightIndex);
  }
}

console.log(recursiveBinarySearch([1, 2, 3, 4, 5, 6, 10, 12], 12)); // Output: 7
console.log(recursiveBinarySearch([1, 2, 3, 4, 5, 6, 10, 12], 99)); // Output: -1
