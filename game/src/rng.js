// Seeded random number generator (Mulberry32)
export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    next() {
      state += 0x6D2B79F5;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    nextInt(max) {
      return Math.floor(this.next() * max);
    },
    nextRange(min, max) {
      return min + this.nextInt(max - min + 1);
    },
    shuffle(array) {
      for (let i = array.length - 1; i > 0; i--) {
        const j = this.nextInt(i + 1);
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    },
  };
}