function mergeSort(arr: number[]): number[] {
  if (arr.length <= 1) return arr;

  const mid = Math.floor(arr.length / 2);
  const leftArr = arr.slice(0, mid);
  const rightArr = arr.slice(mid);

  return merge(mergeSort(leftArr), mergeSort(rightArr));
}

function merge(leftArr: number[], rightArr: number[]): number[] {
  const sortedArray: number[] = [];

  while (leftArr.length && rightArr.length) {
    if (leftArr[0] >= rightArr[0]) {
      sortedArray.push(rightArr.shift()!);
    } else {
      sortedArray.push(leftArr.shift()!);
    }
  }

  return [...sortedArray, ...rightArr, ...leftArr];
}

console.log(mergeSort([4, 6, 6, -4, -6, -6, -2]));
