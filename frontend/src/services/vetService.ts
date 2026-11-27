import { buildVetFallbackData } from '../data/vetFallbackData'
import type { VetDashboardData } from '../types/veterinary'

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:5000'

const EXPECTED_ENDPOINTS = [
  '/api/animals',
  '/api/vet/observations',
  '/api/vet/cases',
  '/api/vet/examinations',
  '/api/vet/treatments',
  '/api/vet/follow-ups',
]

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 1500): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    return (await response.json()) as T
  } finally {
    window.clearTimeout(timer)
  }
}

/**
 * Loads veterinary dashboard data from the FERONIA backend API when available.
 * If backend endpoints do not exist yet, falls back cleanly to an isolated
 * fallback dataset built from FERONIA's existing Animal Management records.
 */
export async function fetchVetDashboardData(): Promise<VetDashboardData> {
  try {
    const [
      animals,
      observationReports,
      medicalCases,
      examinations,
      treatments,
      followUps,
    ] = await Promise.all([
      fetchJsonWithTimeout<VetDashboardData['animals']>(`${API_BASE_URL}/api/animals`),
      fetchJsonWithTimeout<VetDashboardData['observationReports']>(
        `${API_BASE_URL}/api/vet/observations`,
      ),
      fetchJsonWithTimeout<VetDashboardData['medicalCases']>(`${API_BASE_URL}/api/vet/cases`),
      fetchJsonWithTimeout<VetDashboardData['examinations']>(
        `${API_BASE_URL}/api/vet/examinations`,
      ),
      fetchJsonWithTimeout<VetDashboardData['treatments']>(`${API_BASE_URL}/api/vet/treatments`),
      fetchJsonWithTimeout<VetDashboardData['followUps']>(`${API_BASE_URL}/api/vet/follow-ups`),
    ])

    const fallbackBase = buildVetFallbackData([])
    return {
      animals,
      observationReports,
      medicalCases,
      examinations,
      treatments,
      followUps,
      currentVet: fallbackBase.currentVet,
      dataSource: 'api',
      missingEndpoints: [],
    }
  } catch {
    return buildVetFallbackData(EXPECTED_ENDPOINTS)
  }
}
