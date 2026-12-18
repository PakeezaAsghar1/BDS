export type SequentialIdPrefix = 'BDS-D-' | 'BDS-T-' | 'BDS-A-' | 'BDS-R-';

/**
 * Generates the next unique sequential ID for Donor (BDS-D-0001),
 * Team (BDS-T-0001), Admin (BDS-A-0001), or Blood Request (BDS-R-0001)
 * without any randomness.
 */
export function generateNextSequentialId(
  prefix: SequentialIdPrefix,
  existingIds: Array<string | undefined | null>
): string {
  const upperPrefix = prefix.toUpperCase();
  const pattern = new RegExp(`^${upperPrefix}(\\d+)$`, 'i');
  const usedSet = new Set<string>();
  let maxSeq = 0;

  for (const raw of existingIds) {
    if (!raw || typeof raw !== 'string') continue;
    const normalized = raw.trim().toUpperCase();
    if (!normalized) continue;
    usedSet.add(normalized);
    const match = normalized.match(pattern);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }

  let nextSeq = maxSeq + 1;
  let candidate = `${upperPrefix}${String(nextSeq).padStart(4, '0')}`;
  while (usedSet.has(candidate)) {
    nextSeq += 1;
    candidate = `${upperPrefix}${String(nextSeq).padStart(4, '0')}`;
  }

  return candidate;
}
