function recursiveBinarySearch(
  arr: number[],
  target: number,
  leftIndex = 0,
  righIndex = arr.length - 1,
): number {
  if (leftIndex > righIndex) return -1;

  const mid = Math.floor((leftIndex + righIndex) / 2);

  if (target === arr[mid]) return mid;

  if (target > arr[mid]) {
    return recursiveBinarySearch(arr, target, mid + 1, righIndex);
  }

  return recursiveBinarySearch(arr, target, leftIndex, mid - 1);
}

console.log(recursiveBinarySearch([2, 3, 4, 5, 6, 7], 4));
