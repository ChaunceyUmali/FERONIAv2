import type {
  ExaminationRecord,
  ObservationReport,
  StandardizedCheckupType,
  TreatmentRecord,
  TreatmentUpdateMessage,
  VetDashboardData,
} from '../types/veterinary'

export const STANDARDIZED_CHECKUP_TYPES: readonly StandardizedCheckupType[] = [
  'Initial Checkup',
  'Routine Checkup',
  'Follow-up Checkup',
]

/**
 * Maps stored examination types onto FERONIA's three standardized Clinical Tasks
 * checkup classifications without mutating the underlying record meaning:
 * - Initial Checkup: first veterinary examination of an animal
 * - Routine Checkup: regularly scheduled veterinary health examination
 * - Follow-up Checkup: re-examination after a previous examination or treatment
 */
export function standardizeCheckupType(
  examination: ExaminationRecord,
  allExaminations: ExaminationRecord[] = [],
): StandardizedCheckupType {
  switch (examination.examType) {
    case 'Initial Checkup':
      return 'Initial Checkup'
    case 'Follow-up Checkup':
    case 'Follow-up Examination':
    case 'Treatment Reassessment':
      return 'Follow-up Checkup'
    case 'Routine Checkup':
    case 'Regular Checkup':
      return 'Routine Checkup'
    case 'Periodic Health Assessment':
    case 'Emergency Assessment': {
      const hasPriorExam = allExaminations.some(
        (other) =>
          other.animalId === examination.animalId &&
          other.id !== examination.id &&
          (other.status === 'Completed' || other.scheduledDate < examination.scheduledDate),
      )
      if (examination.caseId) {
        return hasPriorExam ? 'Follow-up Checkup' : 'Initial Checkup'
      }
      return 'Routine Checkup'
    }
    default: {
      if (examination.caseId) {
        const hasPriorExam = allExaminations.some(
          (other) =>
            other.animalId === examination.animalId &&
            other.id !== examination.id &&
            (other.status === 'Completed' || other.scheduledDate < examination.scheduledDate),
        )
        return hasPriorExam ? 'Follow-up Checkup' : 'Initial Checkup'
      }
      return 'Routine Checkup'
    }
  }
}

/**
 * Strictly links a Keeper's Observation to a Checkup using the selected animal's ID
 * and the observation/checkup case relationship. Never returns or falls back to
 * another animal's observation or steals an observation claimed by another active case.
 */
export function resolveLinkedObservation(
  examination: ExaminationRecord,
  observationReports: ObservationReport[],
  allExaminations: ExaminationRecord[] = [],
): ObservationReport | null {
  const sameAnimalObservations = observationReports.filter(
    (obs) => obs.animalId === examination.animalId,
  )
  if (sameAnimalObservations.length === 0) return null

  const rankObservations = (list: ObservationReport[]) =>
    [...list].sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'Pending Review' ? -1 : 1
      }
      return b.reportedAt.localeCompare(a.reportedAt)
    })

  // Case-linked checkup: match the exact caseId first, or an unlinked observation for the same animal
  if (examination.caseId) {
    const exactCaseMatches = sameAnimalObservations.filter(
      (obs) => obs.caseId === examination.caseId,
    )
    if (exactCaseMatches.length > 0) {
      return rankObservations(exactCaseMatches)[0]
    }
    const unlinkedMatches = sameAnimalObservations.filter((obs) => !obs.caseId)
    return unlinkedMatches.length > 0 ? rankObservations(unlinkedMatches)[0] : null
  }

  // Admin-scheduled checkup without explicit caseId: prefer unlinked observations first,
  // then observations for this animal not already claimed by another active checkup
  const unlinkedMatches = sameAnimalObservations.filter((obs) => !obs.caseId)
  if (unlinkedMatches.length > 0) {
    return rankObservations(unlinkedMatches)[0]
  }

  const claimedCaseIds = new Set(
    allExaminations
      .filter(
        (other) =>
          other.animalId === examination.animalId &&
          other.id !== examination.id &&
          (other.status === 'Scheduled' || other.status === 'In Progress') &&
          Boolean(other.caseId),
      )
      .map((other) => other.caseId as string),
  )

  const unclaimedMatches = sameAnimalObservations.filter(
    (obs) => !obs.caseId || !claimedCaseIds.has(obs.caseId),
  )

  return unclaimedMatches.length > 0 ? rankObservations(unclaimedMatches)[0] : null
}

/**
 * Returns the set of non-archived animal IDs currently assigned to the Veterinarian
 * (active medical cases, active treatments, case-linked scheduled examinations, or pending follow-ups).
 */
export function getAssignedAnimalIds(data: VetDashboardData | null): Set<string> {
  const ids = new Set<string>()
  if (!data) return ids

  const activeAnimalIds = new Set(
    data.animals.filter((a) => !a.archived).map((a) => a.id),
  )
  const vetName = data.currentVet.name

  data.medicalCases.forEach((mc) => {
    if (
      activeAnimalIds.has(mc.animalId) &&
      mc.status !== 'Cleared' &&
      mc.status !== 'Closed' &&
      (mc.attendingVet === vetName || Boolean(mc.attendingVet))
    ) {
      ids.add(mc.animalId)
    }
  })

  data.treatments.forEach((tr) => {
    if (
      activeAnimalIds.has(tr.animalId) &&
      tr.status === 'Active' &&
      (tr.prescribedByVet === vetName || Boolean(tr.prescribedByVet))
    ) {
      ids.add(tr.animalId)
    }
  })

  data.examinations.forEach((ex) => {
    if (
      activeAnimalIds.has(ex.animalId) &&
      (ex.status === 'Scheduled' || ex.status === 'In Progress') &&
      ex.performedBy === vetName &&
      ex.caseId !== null
    ) {
      ids.add(ex.animalId)
    }
  })

  data.followUps.forEach((fu) => {
    if (activeAnimalIds.has(fu.animalId) && fu.status === 'Pending') {
      ids.add(fu.animalId)
    }
  })

  return ids
}

/**
 * Counts Keeper treatment update messages posted after the latest Veterinarian response
 * on an active treatment plan.
 */
export function getUnreviewedKeeperUpdatesCount(treatment: TreatmentRecord): number {
  if (treatment.status !== 'Active') return 0
  const updates = treatment.updates ?? []
  if (updates.length === 0) return 0

  let lastVetIdx = -1
  for (let i = updates.length - 1; i >= 0; i--) {
    if (updates[i].senderRole === 'Veterinarian') {
      lastVetIdx = i
      break
    }
  }

  let count = 0
  for (let i = lastVetIdx + 1; i < updates.length; i++) {
    if (updates[i].senderRole === 'Keeper') {
      count += 1
    }
  }
  return count
}

export function hasUnreviewedKeeperUpdates(treatment: TreatmentRecord): boolean {
  return getUnreviewedKeeperUpdatesCount(treatment) > 0
}

export function getLatestKeeperUpdate(
  treatment: TreatmentRecord,
): TreatmentUpdateMessage | null {
  const updates = treatment.updates ?? []
  for (let i = updates.length - 1; i >= 0; i--) {
    if (updates[i].senderRole === 'Keeper') {
      return updates[i]
    }
  }
  return null
}
