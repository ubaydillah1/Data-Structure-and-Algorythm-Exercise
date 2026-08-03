def climbing_staircase(n):
    if n <= 0:
        return 0

    if n <= 2:
        return n

    previous = 1
    current = 2

    for _ in range(3, n + 1):
        previous, current = current, previous + current

    return current


print(climbing_staircase(4))
print(climbing_staircase(5))
