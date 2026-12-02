const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

export type AnimalStatus =
  | 'Needs Checkup'
  | 'Healthy'
  | 'Injured'
  | 'Under Observation'
  | 'Under Treatment'
  | 'Quarantine'

export type AnimalGender = 'Male' | 'Female' | 'Unknown'

export type EnclosureStatus =
  | 'Available'
  | 'Occupied'
  | 'Under Maintenance'
  | 'Full'

export type InventoryStatus =
  | 'Available'
  | 'Low Stock'
  | 'Out of Stock'
  | 'Reserved'

export type UserRole = 'Keeper' | 'Veterinarian' | 'Admin'

export type UserStatus = 'Active' | 'Inactive' | 'Suspended'

export interface UserRecord {
  user_id: string
  first_name: string
  last_name: string
  email: string
  role: UserRole
  contact_number: string
  status: UserStatus
  must_change_password?: boolean
  created_at?: string
}

export interface CreateUserResponse {
  user: UserRecord
  temporaryPassword: string
  emailSent: boolean
  emailNote?: string
}

export interface InventoryRecord {
  id: string
  item_name: string
  category: string
  quantity: number
  unit: string
  reorder_level: number
  status: InventoryStatus
  archived: boolean
  created_at?: string
}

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
  status: EnclosureStatus
  created_at?: string
}

export type InventoryStatus =
  | 'Available'
  | 'Low Stock'
  | 'Out of Stock'
  | 'Reserved'

export interface InventoryRecord {
  id: string
  item_name: string
  category: string
  quantity: number
  unit: string
  reorder_level: number
  status: InventoryStatus
  archived: boolean
  created_at?: string
}

export type UserRole = 'Keeper' | 'Veterinarian' | 'Admin'

export type UserStatus = 'Active' | 'Inactive' | 'Suspended'

export interface UserRecord {
  user_id: string
  first_name: string
  last_name: string
  email: string
  role: UserRole
  contact_number: string
  status: UserStatus
  must_change_password?: boolean
  created_at?: string
}

export interface CreateUserResponse {
  user: UserRecord
  temporaryPassword: string
  emailSent: boolean
  emailNote?: string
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
  updateAnimal: (
    id: string,
    payload: Partial<Omit<AnimalRecord, 'id' | 'archived' | 'created_at'>>,
  ) =>
    request<AnimalRecord>(`/animals/${encodeURIComponent(id)}`, {
      method: 'PUT',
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
  updateEnclosure: (
    id: string,
    payload: Partial<Omit<EnclosureRecord, 'id' | 'occupied' | 'created_at'>>,
  ) =>
    request<EnclosureRecord>(`/enclosures/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Inventory
  getInventory: () => request<InventoryRecord[]>('/inventory'),
  createInventoryItem: (payload: Omit<InventoryRecord, 'archived' | 'created_at'>) =>
    request<InventoryRecord>('/inventory', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateInventoryItem: (
    id: string,
    payload: Partial<Omit<InventoryRecord, 'id' | 'archived' | 'created_at'>>,
  ) =>
    request<InventoryRecord>(`/inventory/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  toggleInventoryArchive: (id: string, archived: boolean) =>
    request<InventoryRecord>(`/inventory/${encodeURIComponent(id)}/archive`, {
      method: 'PATCH',
      body: JSON.stringify({ archived }),
    }),

  // Users
  getUsers: () => request<UserRecord[]>('/users'),
  createUser: (payload: {
    user_id: string
    first_name: string
    last_name: string
    email: string
    role: UserRole
    contact_number: string
  }) =>
    request<CreateUserResponse>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUser: (
    userId: string,
    payload: Partial<Omit<UserRecord, 'user_id' | 'created_at'>> & {
      regenerate_temp_password?: boolean
    },
  ) =>
    request<{
      user: UserRecord
      temporaryPassword?: string
      emailSent?: boolean
      emailNote?: string
    }>(`/users/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Inventory
  getInventory: () => request<InventoryRecord[]>('/inventory'),
  createInventoryItem: (payload: Omit<InventoryRecord, 'archived' | 'created_at'>) =>
    request<InventoryRecord>('/inventory', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateInventoryItem: (
    id: string,
    payload: Partial<Omit<InventoryRecord, 'id' | 'archived' | 'created_at'>>,
  ) =>
    request<InventoryRecord>(`/inventory/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  toggleInventoryArchive: (id: string, archived: boolean) =>
    request<InventoryRecord>(`/inventory/${encodeURIComponent(id)}/archive`, {
      method: 'PATCH',
      body: JSON.stringify({ archived }),
    }),

  // Users
  getUsers: () => request<UserRecord[]>('/users'),
  createUser: (payload: {
    user_id: string
    first_name: string
    last_name: string
    email: string
    role: UserRole
    contact_number: string
  }) =>
    request<CreateUserResponse>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUser: (
    userId: string,
    payload: Partial<Omit<UserRecord, 'user_id' | 'created_at'>> & {
      regenerate_temp_password?: boolean
    },
  ) =>
    request<{
      user: UserRecord
      temporaryPassword?: string
      emailSent?: boolean
      emailNote?: string
    }>(`/users/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Photo upload
  uploadPhoto: (fileName: string, base64Data: string, contentType: string) =>
    request<{ url: string }>('/upload', {
      method: 'POST',
      body: JSON.stringify({ fileName, base64Data, contentType }),
    }),
}
