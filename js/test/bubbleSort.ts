function bubbleSort(arr: number[]): number[] {
  let isSwapped = false;

  do {
    isSwapped = false;
    for (let i = 0; i < arr.length - 1; i++) {
      if (arr[i] > arr[i + 1]) {
        [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
        isSwapped = true;
      }
    }
  } while (isSwapped);

  return arr;
}

console.log(bubbleSort([2, 4, -6, 4, -3]));
