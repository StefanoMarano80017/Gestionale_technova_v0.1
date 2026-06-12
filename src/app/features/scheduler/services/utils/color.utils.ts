
export const colorUtils = {
  generateProjectColor(seed: string | number | undefined): string {
    if (seed === undefined || seed === null) return 'hsl(210, 20%, 50%)';
    const str = seed.toString().trim();

    // FNV-1a 32-bit con Math.imul per overflow corretto a 32 bit
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    hash >>>= 0;

    // Finalizzatore Wang: mescola tutti i bit eliminando il clustering
    hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
    hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
    hash ^= (hash >>> 16);
    hash >>>= 0;

    // Angolo aureo (137.508°): garantisce la massima distanza percettiva tra tonalità
    const hue = Math.round((hash * 137.508) % 360);
    // Bit range separati per saturation e lightness: introduce varietà nella terza dimensione
    const saturation = 75 + ((hash >>> 8) % 20);   // 75–94%
    const lightness  = 45 + ((hash >>> 16) % 10);  // 45–54%

    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  }
}