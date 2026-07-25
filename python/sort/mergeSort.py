def mergeSort(arr: list[int]) -> list[int]:
    if len(arr) <= 1:
        return arr

    mid = len(arr) // 2
    leftArr = arr[:mid]
    rightArr = arr[mid:]

    return merge(mergeSort(leftArr), mergeSort(rightArr))


def merge(leftArr: list[int], rightArr: list[int]) -> list[int]:
    sortedArray: list[int] = []

    while len(leftArr) and len(rightArr):
        if leftArr[0] >= rightArr[0]:
            sortedArray.append(rightArr.pop(0))
        else:
            sortedArray.append(leftArr.pop(0))

    return sortedArray + rightArr + leftArr


print(mergeSort([4, 6, 6, -4, -6, -6, -2]))
