

export const colorUtils = {
  generateProjectColor(seed: string | number | undefined): string {
    if (seed === undefined || seed === null) return 'hsl(210, 20%, 50%)';
    const str = seed.toString().trim();
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash *= 16777619;
      hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }
    hash >>>= 0;
    const hue = (hash * 137.508) % 360;
    return `hsl(${hue.toFixed(0)}, 70%, 45%)`;
  }
}