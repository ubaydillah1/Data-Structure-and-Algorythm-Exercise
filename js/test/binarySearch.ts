function binarySearch(arr: number[], target: number): number {
  let leftIndex = 0;
  let righIndex = arr.length - 1;

  while (leftIndex <= righIndex) {
    const mid = Math.floor((leftIndex + righIndex) / 2);

    if (mid === target) return mid;

    if (mid > leftIndex) {
      leftIndex = mid + 1;
    } else {
      righIndex = mid - 1;
    }
  }

  return -1;
}

console.log(binarySearch([2, 3, 4, 5, 6, 7], 4));
