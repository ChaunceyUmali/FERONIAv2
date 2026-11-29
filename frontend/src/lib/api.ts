const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

export type AnimalStatus =
  | 'Healthy'
  | 'Injured'
  | 'Under Observation'
  | 'Under Treatment'
  | 'Quarantine'

export type AnimalGender = 'Male' | 'Female' | 'Unknown'

export interface AnimalRecord {
  id: string
  name: string
  species: string
  species_type: string
  morph: string
  gender: AnimalGender
  weight: string
  height: string
  enclosure_id: string | null
  status: AnimalStatus
  image_url: string
  archived: boolean
  created_at?: string
}

export interface EnclosureRecord {
  id: string
  name: string
  type: string
  facility: string
  species: string
  capacity: number
  occupied?: number
  temperature: string
  humidity: string
  status: 'Optimal' | 'Attention' | 'Maintenance'
  created_at?: string
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return data as T
}

export const api = {
  // Animals
  getAnimals: () => request<AnimalRecord[]>('/animals'),
  createAnimal: (payload: Omit<AnimalRecord, 'archived' | 'created_at'>) =>
    request<AnimalRecord>('/animals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  toggleAnimalArchive: (id: string, archived: boolean) =>
    request<AnimalRecord>(`/animals/${encodeURIComponent(id)}/archive`, {
      method: 'PATCH',
      body: JSON.stringify({ archived }),
    }),

  // Enclosures
  getEnclosures: () => request<EnclosureRecord[]>('/enclosures'),
  createEnclosure: (payload: Omit<EnclosureRecord, 'occupied' | 'created_at'>) =>
    request<EnclosureRecord>('/enclosures', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Photo upload
  uploadPhoto: (fileName: string, base64Data: string, contentType: string) =>
    request<{ url: string }>('/upload', {
      method: 'POST',
      body: JSON.stringify({ fileName, base64Data, contentType }),
    }),
}
