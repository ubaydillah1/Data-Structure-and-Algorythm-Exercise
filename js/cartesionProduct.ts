function cartesionProduct(arr1: number[], arr2: number[]) {
  const result: number[][] = [];
  for (let i = 0; i < arr1.length; i++) {
    for (let j = 0; j < arr2.length; j++) {
      result.push([arr1[i], arr2[j]]);
    }
  }

  return result;
}

// Big O = O(mn) - it could be n^2 if same length

const a = [1, 2];
const b = [3, 4, 5];

console.log(cartesionProduct(a, b));
