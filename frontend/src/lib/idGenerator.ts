/**
 * Generates initials from a facility name, e.g. "Main Facility" -> "MF".
 */
export function getFacilityCode(facility: string): string {
  const words = facility
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean)
  if (words.length === 0) return 'XX'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return words.map((w) => w[0].toUpperCase()).join('')
}

/**
 * Generates a unique species code from the first letters of each word
 * (e.g. "Bearded Dragon" -> "BD").
 * If another different species already uses that code, includes the next
 * letter(s) from the species words until the code is unique.
 */
export function getSpeciesCode(
  speciesName: string,
  existingSpeciesPairs: Array<{ species: string; code: string }>,
): string {
  const normalizedTarget = speciesName.trim().toLowerCase()
  if (!normalizedTarget) return ''

  // If this exact species already has a code in the DB, reuse it
  const existingMatch = existingSpeciesPairs.find(
    (p) => p.species.trim().toLowerCase() === normalizedTarget && p.code,
  )
  if (existingMatch) return existingMatch.code

  const words = speciesName
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((w) => w.replace(/[^a-zA-Z]/g, '').toUpperCase())
    .filter(Boolean)

  if (words.length === 0) return 'SP'

  const takenByOtherSpecies = (candidate: string) =>
    existingSpeciesPairs.some(
      (p) =>
        p.species.trim().toLowerCase() !== normalizedTarget &&
        p.code.toUpperCase() === candidate.toUpperCase(),
    )

  // Base code: first letter of each word (e.g. "Bearded Dragon" -> "BD")
  let code = words.map((w) => w[0]).join('')
  if (!takenByOtherSpecies(code)) return code

  // Collision: include the next letter from the words progressively
  // e.g. "Ball Python" (BP) vs "Burmese Python" -> "BUP", "BURP", etc.
  const maxLen = Math.max(...words.map((w) => w.length))
  for (let extra = 2; extra <= maxLen; extra++) {
    for (let wordIdx = 0; wordIdx < words.length; wordIdx++) {
      if (words[wordIdx].length >= extra) {
        const candidate = words
          .map((w, idx) => (idx === wordIdx ? w.slice(0, extra) : w[0]))
          .join('')
        if (!takenByOtherSpecies(candidate)) {
          return candidate
        }
      }
    }
  }

  // Fallback with numeric suffix if all letter combinations collide
  let suffix = 2
  while (takenByOtherSpecies(`${code}${suffix}`)) {
    suffix++
  }
  return `${code}${suffix}`
}

/**
 * Generates the next animal unique ID (e.g. "BD-001", "BD-002").
 */
export function generateAnimalId(
  speciesName: string,
  existingAnimals: Array<{ id: string; species: string }>,
): string {
  const existingPairs = existingAnimals.map((a) => ({
    species: a.species,
    code: a.id.split('-')[0] || '',
  }))
  const code = getSpeciesCode(speciesName, existingPairs)
  if (!code) return ''

  const matchingSeqs = existingAnimals
    .filter((a) => a.id.startsWith(`${code}-`))
    .map((a) => {
      const parts = a.id.split('-')
      const num = parseInt(parts[parts.length - 1], 10)
      return Number.isNaN(num) ? 0 : num
    })

  const nextNum = (matchingSeqs.length > 0 ? Math.max(...matchingSeqs) : 0) + 1
  return `${code}-${String(nextNum).padStart(3, '0')}`
}

/**
 * Generates the next enclosure unique ID, e.g.
 * Main Facility + Bearded Dragon -> "MF-BD-001"
 */
export function generateEnclosureId(
  facility: string,
  speciesName: string,
  existingEnclosures: Array<{ id: string; species: string }>,
): string {
  if (!facility.trim() || !speciesName.trim()) return ''

  const facilityCode = getFacilityCode(facility)
  const existingPairs = existingEnclosures.map((e) => {
    const parts = e.id.split('-')
    return {
      species: e.species,
      code: parts.length >= 2 ? parts[1] : '',
    }
  })
  const speciesCode = getSpeciesCode(speciesName, existingPairs)
  const prefix = `${facilityCode}-${speciesCode}-`

  const matchingSeqs = existingEnclosures
    .filter((e) => e.id.startsWith(prefix))
    .map((e) => {
      const parts = e.id.split('-')
      const num = parseInt(parts[parts.length - 1], 10)
      return Number.isNaN(num) ? 0 : num
    })

  const nextNum = (matchingSeqs.length > 0 ? Math.max(...matchingSeqs) : 0) + 1
  return `${prefix}${String(nextNum).padStart(3, '0')}`
}

/**
 * Generates the next sequential inventory ID, e.g. "INV-001", "INV-002".
 */
export function generateInventoryId(
  existingItems: Array<{ id: string }>,
): string {
  const prefix = 'INV-'
  const matchingSeqs = existingItems
    .filter((item) => item.id.startsWith(prefix))
    .map((item) => {
      const parts = item.id.split('-')
      const num = parseInt(parts[parts.length - 1], 10)
      return Number.isNaN(num) ? 0 : num
    })

  const nextNum = (matchingSeqs.length > 0 ? Math.max(...matchingSeqs) : 0) + 1
  return `${prefix}${String(nextNum).padStart(3, '0')}`
}

/**
 * Generates the next user ID based on role:
 * Keeper -> KPR-001, Veterinarian -> VET-001, Admin -> ADM-001
 */
export function generateUserId(
  role: 'Keeper' | 'Veterinarian' | 'Admin',
  existingUsers: Array<{ user_id: string }>,
): string {
  const prefix =
    role === 'Veterinarian' ? 'VET-' : role === 'Admin' ? 'ADM-' : 'KPR-'

  const matchingSeqs = existingUsers
    .filter((u) => u.user_id.startsWith(prefix))
    .map((u) => {
      const parts = u.user_id.split('-')
      const num = parseInt(parts[parts.length - 1], 10)
      return Number.isNaN(num) ? 0 : num
    })

  const nextNum = (matchingSeqs.length > 0 ? Math.max(...matchingSeqs) : 0) + 1
  return `${prefix}${String(nextNum).padStart(3, '0')}`
}

/**
 * Generates the next checkup request ID, e.g. "REQ-001", "REQ-002".
 */
export function generateCheckupRequestId(
  existingRequests: Array<{ id: string }>,
): string {
  const prefix = 'REQ-'
  const matchingSeqs = existingRequests
    .filter((r) => r.id.startsWith(prefix))
    .map((r) => {
      const parts = r.id.split('-')
      const num = parseInt(parts[parts.length - 1], 10)
      return Number.isNaN(num) ? 0 : num
    })

  const nextNum = (matchingSeqs.length > 0 ? Math.max(...matchingSeqs) : 0) + 1
  return `${prefix}${String(nextNum).padStart(3, '0')}`
}
