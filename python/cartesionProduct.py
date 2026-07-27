def cartesion_product(arr1: list[int], arr2: list[int]) -> list[list[int]]:
    result = []

    for i in range(len(arr1)):
        for j in range(len(arr2)):
            result.append([arr1[i], arr2[j]])

    return result


# Big O = O(mn) - it could be n^2 if same length

a: list[int] = [1, 2]
b: list[int] = [3, 4, 5]

print(cartesion_product(a, b))
