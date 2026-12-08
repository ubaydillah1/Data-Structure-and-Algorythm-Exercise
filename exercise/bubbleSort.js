function bubbleSort(arr) {
  let isContinue = true;

  while (isContinue) {
    isContinue = false;

    for (let i = 0; i < arr.length - 1; i++) {
      if (arr[i] > arr[i + 1]) {
        let temp = arr[i];
        arr[i] = arr[i + 1];
        arr[i + 1] = temp;

        isContinue = true;
      }
    }
  }

  return arr;
}

console.log(bubbleSort([3, 2, 3, 4, 2, 4, 5, 5, 55, 1]));
