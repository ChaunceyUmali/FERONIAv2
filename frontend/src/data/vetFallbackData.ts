import type {
  AnimalRecord,
  ExaminationRecord,
  FollowUpRecord,
  MedicalCase,
  ObservationReport,
  TreatmentRecord,
  VetDashboardData,
  VetUser,
} from '../types/veterinary'

export function getLocalDateISO(offsetDays = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const currentVetFallback: VetUser = {
  id: 'VET-01',
  name: 'Dr. Sarah Reyes',
  initials: 'SR',
  email: 'vet@feronia.org',
  role: 'Veterinarian',
  licenseNo: 'PRC-VET-019482',
}

/**
 * Fallback dataset built from FERONIA's existing Animal Management records
 * (see src/pages/admin/Animals.tsx). Used only when backend API endpoints are unavailable.
 */
export function buildVetFallbackData(missingEndpoints: string[]): VetDashboardData {
  const today = getLocalDateISO(0)
  const tomorrow = getLocalDateISO(1)
  const inTwoDays = getLocalDateISO(2)
  const yesterday = getLocalDateISO(-1)
  const threeDaysAgo = getLocalDateISO(-3)
  const tenDaysAgo = getLocalDateISO(-10)

  const animals: AnimalRecord[] = [
    {
      id: 'ANM-089',
      name: 'Haribon',
      species: 'Philippine Eagle',
      speciesType: 'Avian · Raptor',
      gender: 'Male',
      enclosureId: 'ENC-02',
      status: 'Healthy',
      image:
        'https://images.unsplash.com/photo-1611689342806-0863700ce1e4?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-092',
      name: 'Kala',
      species: 'Reticulated Python',
      speciesType: 'Reptile · Constrictor',
      gender: 'Female',
      enclosureId: 'ENC-07',
      status: 'Under Observation',
      image:
        'https://images.unsplash.com/photo-1531386151447-fd76ad50012f?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-095',
      name: 'Bantay',
      species: 'Visayan Spotted Deer',
      speciesType: 'Mammal · Cervid',
      gender: 'Male',
      enclosureId: 'ENC-01',
      status: 'Healthy',
      image:
        'https://images.unsplash.com/photo-1484406566174-9da000fda645?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-101',
      name: 'Sari',
      species: 'Palawan Peacock-Pheasant',
      speciesType: 'Avian · Galliform',
      gender: 'Female',
      enclosureId: 'ENC-11',
      status: 'Quarantine',
      image:
        'https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-104',
      name: 'Tala',
      species: 'Philippine Tarsier',
      speciesType: 'Mammal · Primate',
      gender: 'Female',
      enclosureId: 'ENC-04',
      status: 'Under Treatment',
      image:
        'https://images.unsplash.com/photo-1540573133985-87b6da6d54a9?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-108',
      name: 'Rajah',
      species: 'Clouded Monitor Lizard',
      speciesType: 'Reptile · Varanid',
      gender: 'Male',
      enclosureId: null,
      status: 'Injured',
      image:
        'https://images.unsplash.com/photo-1504450874802-0ba2bcd9b5ae?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-112',
      name: 'Maya',
      species: 'Brahminy Kite',
      speciesType: 'Avian · Raptor',
      gender: 'Female',
      enclosureId: 'ENC-02',
      status: 'Healthy',
      image:
        'https://images.unsplash.com/photo-1444464666168-49d633b86797?auto=format&fit=crop&w=160&q=80',
    },
  ]

  const observationReports: ObservationReport[] = [
    {
      id: 'OBS-201',
      animalId: 'ANM-108',
      caseId: 'CASE-101',
      concern: 'Forelimb laceration & reduced feeding response',
      priority: 'High',
      reportedByKeeper: 'Keeper M. Santos',
      reportedAt: `${today} 07:45 AM`,
      isNew: true,
      status: 'Pending Review',
    },
    {
      id: 'OBS-202',
      animalId: 'ANM-104',
      caseId: 'CASE-102',
      concern: 'Mild nocturnal wheezing noted during misting',
      priority: 'Medium',
      reportedByKeeper: 'Keeper J. Reyes',
      reportedAt: `${today} 08:10 AM`,
      isNew: true,
      status: 'Pending Review',
    },
    {
      id: 'OBS-203',
      animalId: 'ANM-092',
      caseId: 'CASE-103',
      concern: 'Post-shed dorsal scale abrasion check',
      priority: 'Medium',
      reportedByKeeper: 'Keeper R. Alvarez',
      reportedAt: `${yesterday} 04:30 PM`,
      isNew: false,
      status: 'Pending Review',
    },
    {
      id: 'OBS-204',
      animalId: 'ANM-101',
      caseId: 'CASE-104',
      concern: 'Quarantine appetite & droppings baseline log',
      priority: 'Normal',
      reportedByKeeper: 'Keeper M. Santos',
      reportedAt: `${yesterday} 02:15 PM`,
      isNew: false,
      status: 'Pending Review',
    },
  ]

  const medicalCases: MedicalCase[] = [
    {
      id: 'CASE-101',
      animalId: 'ANM-108',
      reportedConcern: 'Forelimb laceration, reduced appetite',
      priority: 'High',
      status: 'Open',
      openedAt: yesterday,
      attendingVet: currentVetFallback.name,
      notes: 'Requires wound debridement and pain control assessment prior to enclosure transfer.',
    },
    {
      id: 'CASE-102',
      animalId: 'ANM-104',
      reportedConcern: 'Mild respiratory wheeze (Day 3 of 7)',
      priority: 'Medium',
      status: 'Under Treatment',
      openedAt: threeDaysAgo,
      attendingVet: currentVetFallback.name,
      notes: 'Responding well to nebulized antimicrobial therapy; appetite normal.',
    },
    {
      id: 'CASE-103',
      animalId: 'ANM-092',
      reportedConcern: 'Dorsal scale abrasion (Needs reassessment)',
      priority: 'Medium',
      status: 'Monitoring',
      openedAt: threeDaysAgo,
      attendingVet: currentVetFallback.name,
      notes: 'Post-shedding superficial abrasion under topical care.',
    },
    {
      id: 'CASE-104',
      animalId: 'ANM-101',
      reportedConcern: 'Quarantine intake protocol monitoring',
      priority: 'Normal',
      status: 'Monitoring',
      openedAt: threeDaysAgo,
      attendingVet: currentVetFallback.name,
      notes: 'Awaiting final avian panel clearance before release from ENC-11.',
    },
    {
      id: 'CASE-098',
      animalId: 'ANM-112',
      reportedConcern: 'Minor wing feather strain',
      priority: 'Normal',
      status: 'Cleared',
      openedAt: tenDaysAgo,
      attendingVet: currentVetFallback.name,
      clinicalOutcome: 'Full flight symmetry restored; cleared for Aviary North.',
      clearedByVet: currentVetFallback.name,
      clearedAt: yesterday,
    },
  ]

  const examinations: ExaminationRecord[] = [
    {
      id: 'EXM-401',
      caseId: null,
      animalId: 'ANM-089',
      examType: 'Routine Checkup',
      scheduledDate: today,
      scheduledTime: '09:00 AM',
      status: 'Scheduled',
      performedBy: currentVetFallback.name,
    },
    {
      id: 'EXM-402',
      caseId: null,
      animalId: 'ANM-095',
      examType: 'Regular Checkup',
      scheduledDate: today,
      scheduledTime: '10:30 AM',
      status: 'Scheduled',
      performedBy: currentVetFallback.name,
    },
    {
      id: 'EXM-403',
      caseId: null,
      animalId: 'ANM-112',
      examType: 'Periodic Health Assessment',
      scheduledDate: tomorrow,
      scheduledTime: '01:30 PM',
      status: 'Scheduled',
      performedBy: currentVetFallback.name,
    },
    {
      id: 'EXM-404',
      caseId: 'CASE-104',
      animalId: 'ANM-101',
      examType: 'Periodic Health Assessment',
      scheduledDate: inTwoDays,
      scheduledTime: '09:30 AM',
      status: 'Scheduled',
      performedBy: currentVetFallback.name,
    },
    {
      id: 'EXM-396',
      caseId: 'CASE-101',
      animalId: 'ANM-108',
      examType: 'Emergency Assessment',
      scheduledDate: yesterday,
      scheduledTime: '04:15 PM',
      status: 'Completed',
      findingStatus: 'Requires Treatment',
      vitals: 'Weight 3.2 kg · Mild dehydration',
      clinicalNotes: 'Initial trauma triage; cleaned laceration and initiated analgesia.',
      performedBy: currentVetFallback.name,
    },
    {
      id: 'EXM-395',
      caseId: 'CASE-098',
      animalId: 'ANM-112',
      examType: 'Follow-up Examination',
      scheduledDate: yesterday,
      scheduledTime: '02:00 PM',
      status: 'Completed',
      findingStatus: 'Healthy / Stable',
      vitals: 'Weight 0.64 kg · Normal wing extension',
      clinicalNotes: 'Confirmed full recovery during follow-up examination for CASE-098.',
      performedBy: currentVetFallback.name,
    },
  ]

  const treatments: TreatmentRecord[] = [
    {
      id: 'TRT-301',
      caseId: 'CASE-102',
      animalId: 'ANM-104',
      medicationName: 'Enrofloxacin Nebulization',
      dosage: '5 mg/kg',
      frequency: 'Twice daily (q12h)',
      route: 'Inhalation',
      durationDays: 7,
      currentDay: 3,
      status: 'Active',
      clinicalIndication: 'Mild lower respiratory tract wheeze',
      prescribedByVet: currentVetFallback.name,
      prescribedAt: `${threeDaysAgo} 10:00 AM`,
      dispensingStatus: 'Dispensed',
      dispensedBy: 'Vet Pharmacy · R. Alvarez',
      dispensedAt: `${threeDaysAgo} 10:25 AM`,
      administrationLogs: [
        {
          id: 'ADM-901',
          administeredAt: `${yesterday} 08:00 AM`,
          administeredBy: 'Vet Tech M. Santos',
          doseGiven: '5 mg/kg nebulized 15 min',
          notes: 'Tolerated chamber session calmly.',
        },
        {
          id: 'ADM-902',
          administeredAt: `${today} 08:00 AM`,
          administeredBy: 'Vet Tech M. Santos',
          doseGiven: '5 mg/kg nebulized 15 min',
          notes: 'Clearer breath sounds post-session.',
        },
      ],
    },
    {
      id: 'TRT-302',
      caseId: 'CASE-101',
      animalId: 'ANM-108',
      medicationName: 'Meloxicam Suspension',
      dosage: '0.2 mg/kg',
      frequency: 'Once daily (q24h)',
      route: 'Oral',
      durationDays: 5,
      currentDay: 1,
      status: 'Active',
      clinicalIndication: 'Forelimb soft-tissue pain & inflammation',
      prescribedByVet: currentVetFallback.name,
      prescribedAt: `${yesterday} 04:40 PM`,
      dispensingStatus: 'Dispensed',
      dispensedBy: 'Vet Pharmacy · R. Alvarez',
      dispensedAt: `${yesterday} 04:55 PM`,
      administrationLogs: [
        {
          id: 'ADM-903',
          administeredAt: `${yesterday} 05:15 PM`,
          administeredBy: 'Dr. Sarah Reyes',
          doseGiven: '0.2 mg/kg PO',
        },
      ],
    },
    {
      id: 'TRT-303',
      caseId: 'CASE-103',
      animalId: 'ANM-092',
      medicationName: 'Silver Sulfadiazine 1% Cream',
      dosage: 'Thin topical layer',
      frequency: 'Once daily',
      route: 'Topical',
      durationDays: 7,
      currentDay: 4,
      status: 'Active',
      clinicalIndication: 'Dorsal scale abrasion prophylaxis',
      prescribedByVet: currentVetFallback.name,
      prescribedAt: `${threeDaysAgo} 02:00 PM`,
      dispensingStatus: 'Pending Dispense',
      administrationLogs: [],
    },
  ]

  const followUps: FollowUpRecord[] = [
    {
      id: 'FUP-201',
      caseId: 'CASE-101',
      animalId: 'ANM-108',
      examinationId: 'EXM-396',
      dueDate: today,
      dueTime: '09:00 AM',
      reason: 'Reassessment – Appetite & Forelimb',
      status: 'Pending',
      vetClearanceRequired: true,
    },
    {
      id: 'FUP-202',
      caseId: 'CASE-102',
      animalId: 'ANM-104',
      dueDate: today,
      dueTime: '10:30 AM',
      reason: 'Follow-up – Respiratory Therapy',
      status: 'Pending',
      vetClearanceRequired: true,
    },
    {
      id: 'FUP-203',
      caseId: 'CASE-103',
      animalId: 'ANM-092',
      dueDate: today,
      dueTime: '01:30 PM',
      reason: 'Reassessment – Scale Healing',
      status: 'Pending',
      vetClearanceRequired: true,
    },
    {
      id: 'FUP-204',
      caseId: 'CASE-104',
      animalId: 'ANM-101',
      dueDate: tomorrow,
      dueTime: '09:30 AM',
      reason: 'Quarantine Exit Swab & Weight Check',
      status: 'Pending',
      vetClearanceRequired: true,
    },
    {
      id: 'FUP-199',
      caseId: 'CASE-098',
      animalId: 'ANM-112',
      examinationId: 'EXM-395',
      dueDate: yesterday,
      dueTime: '02:00 PM',
      reason: 'Final wing symmetry clearance review',
      status: 'Completed',
      completedAt: `${yesterday} 02:30 PM`,
      completedBy: currentVetFallback.name,
      vetClearanceRequired: true,
      notes: 'Cleared after veterinarian review.',
    },
  ]

  return {
    animals,
    observationReports,
    medicalCases,
    examinations,
    treatments,
    followUps,
    currentVet: currentVetFallback,
    dataSource: 'fallback',
    missingEndpoints,
  }
}
