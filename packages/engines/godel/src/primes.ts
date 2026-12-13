/** Primes, generated on demand and cached. */
const cache: number[] = [2, 3];

function isPrime(n: number): boolean {
  for (const p of cache) {
    if (p * p > n) return true;
    if (n % p === 0) return false;
  }
  return true;
}

/** The i-th prime, counting from 0: prime(0) = 2, prime(1) = 3. */
export function prime(i: number): number {
  let n = cache[cache.length - 1] as number;
  while (cache.length <= i) {
    n += 2;
    if (isPrime(n)) cache.push(n);
  }
  return cache[i] as number;
}

/** Whether n (a small number) is prime. */
export function isSmallPrime(n: number): boolean {
  if (n < 2 || !Number.isInteger(n)) return false;
  while ((cache[cache.length - 1] as number) ** 2 < n) prime(cache.length);
  return isPrime(n) && (n === 2 || n % 2 === 1);
}
