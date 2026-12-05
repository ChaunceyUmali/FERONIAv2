import { jsPDF } from 'jspdf'
import type {
  AnimalRecord,
  ExaminationRecord,
  MedicalCase,
  TreatmentPlanSnapshot,
  TreatmentRecord,
} from '../types/veterinary'

export interface LinkedTreatmentSummary {
  treatmentRecord?: TreatmentRecord
  treatmentName?: string
  medicationName: string
  dosage: string
  frequency: string
  startDate?: string
  endDate?: string
  durationDays?: number
  instructionsForKeeper?: string
  prescribedBy?: string
  status?: TreatmentRecord['status']
}

export interface MedicalRecordPdfInput {
  animal: AnimalRecord
  examination: ExaminationRecord
  diagnosis?: string
  assessmentTitle?: string
  assessmentDetails?: string
  linkedTreatment: LinkedTreatmentSummary | null
  previousExams: ExaminationRecord[]
  allExaminations?: ExaminationRecord[]
  animalTreatments?: TreatmentRecord[]
  medicalCases?: MedicalCase[]
}

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function formatDisplayDate(isoDate?: string): string {
  if (!isoDate) return ''
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const year = Number(parts[0])
  const monthIdx = Number(parts[1]) - 1
  const day = Number(parts[2])
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11 || !Number.isFinite(day)) {
    return isoDate
  }
  return `${MONTHS_SHORT[monthIdx]} ${day}, ${year}`
}

function formatDateTimeString(raw?: string): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})(?:\s+(.+))?$/)
  if (!match) return trimmed
  const dateLabel = formatDisplayDate(match[1])
  const timePart = match[2]?.trim()
  return timePart ? `${dateLabel} • ${timePart}` : dateLabel
}

function formatDownloadedTimestamp(date: Date): string {
  const month = MONTHS_SHORT[date.getMonth()]
  const day = date.getDate()
  const year = date.getFullYear()
  let hours = date.getHours()
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const meridiem = hours >= 12 ? 'PM' : 'AM'
  hours = hours % 12 || 12
  return `${month} ${day}, ${year} • ${hours}:${minutes} ${meridiem}`
}

function formatDurationRange(params: {
  startDate?: string
  endDate?: string
  durationDays?: number
  multiline?: boolean
}): string {
  const { startDate, endDate, durationDays, multiline } = params
  const dateParts: string[] = []
  if (startDate && endDate) {
    const startParts = startDate.split('-')
    const startLabel =
      startParts.length === 3
        ? `${MONTHS_SHORT[Number(startParts[1]) - 1] ?? ''} ${Number(startParts[2])}`
        : startDate
    dateParts.push(`${startLabel} – ${formatDisplayDate(endDate)}`)
  } else if (startDate) {
    dateParts.push(`From ${formatDisplayDate(startDate)}`)
  }
  if (typeof durationDays === 'number' && durationDays > 0) {
    dateParts.push(`(${durationDays} ${durationDays === 1 ? 'day' : 'days'})`)
  }
  if (dateParts.length === 0) return 'As prescribed'
  return dateParts.join(multiline ? '\n' : ' ')
}

function formatUnit(raw: string, unit: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (trimmed.toLowerCase().includes(unit.toLowerCase())) return trimmed
  return `${trimmed} ${unit}`
}

function formatWeightKg(val: number): string {
  if (!Number.isFinite(val)) return ''
  return `${Number(val.toFixed(3))} kg`
}

function parseMinutesFromTime(timeStr?: string): number {
  if (!timeStr) return 0
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i)
  if (!match) return 0
  let hours = Number(match[1])
  const minutes = Number(match[2])
  const meridiem = match[3]?.toUpperCase()
  if (meridiem === 'PM' && hours < 12) hours += 12
  if (meridiem === 'AM' && hours === 12) hours = 0
  return hours * 60 + minutes
}

function parseTimestampForSort(raw?: string): number {
  if (!raw) return 0
  const match = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(.+))?$/)
  if (!match) {
    const parsed = Date.parse(raw)
    return Number.isNaN(parsed) ? 0 : parsed
  }
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const mins = parseMinutesFromTime(match[4])
  return new Date(year, month, day, Math.floor(mins / 60), mins % 60).getTime()
}

async function svgToPngDataUrl(svg: string, widthPx: number, heightPx: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = widthPx
        canvas.height = heightPx
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          URL.revokeObjectURL(url)
          reject(new Error('Canvas context unavailable'))
          return
        }
        ctx.drawImage(img, 0, 0, widthPx, heightPx)
        URL.revokeObjectURL(url)
        resolve(canvas.toDataURL('image/png'))
      } catch (err) {
        URL.revokeObjectURL(url)
        reject(err)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to render SVG'))
    }
    img.src = url
  })
}

async function renderAnimalPhotoRoundedPng(
  src: string | undefined,
  animalName: string,
  widthPx: number,
  heightPx: number,
  radiusPx: number,
): Promise<string> {
  const drawFallback = () => {
    const canvas = document.createElement('canvas')
    canvas.width = widthPx
    canvas.height = heightPx
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    ctx.beginPath()
    ctx.roundRect(0, 0, widthPx, heightPx, radiusPx)
    ctx.clip()
    ctx.fillStyle = '#E6EFE7'
    ctx.fillRect(0, 0, widthPx, heightPx)
    ctx.strokeStyle = '#BDD0C0'
    ctx.lineWidth = 4
    ctx.strokeRect(2, 2, widthPx - 4, heightPx - 4)
    ctx.fillStyle = '#184E29'
    ctx.font = `bold ${Math.round(heightPx * 0.34)}px Georgia, serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(animalName.slice(0, 2).toUpperCase(), widthPx / 2, heightPx / 2)
    return canvas.toDataURL('image/png')
  }

  if (!src) return drawFallback()

  return new Promise((resolve) => {
    let settled = false
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true
        resolve(drawFallback())
      }
    }, 2500)

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.referrerPolicy = 'no-referrer'
    img.onload = () => {
      window.clearTimeout(timer)
      if (settled) return
      settled = true
      try {
        const canvas = document.createElement('canvas')
        canvas.width = widthPx
        canvas.height = heightPx
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(drawFallback())
          return
        }
        ctx.beginPath()
        ctx.roundRect(0, 0, widthPx, heightPx, radiusPx)
        ctx.clip()

        const targetRatio = widthPx / heightPx
        const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight)
        let sx = 0
        let sy = 0
        let sWidth = img.naturalWidth
        let sHeight = img.naturalHeight

        if (imgRatio > targetRatio) {
          sWidth = img.naturalHeight * targetRatio
          sx = (img.naturalWidth - sWidth) / 2
        } else {
          sHeight = img.naturalWidth / targetRatio
          sy = (img.naturalHeight - sHeight) / 2
        }

        ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, widthPx, heightPx)
        resolve(canvas.toDataURL('image/png'))
      } catch {
        resolve(drawFallback())
      }
    }
    img.onerror = () => {
      window.clearTimeout(timer)
      if (!settled) {
        settled = true
        resolve(drawFallback())
      }
    }
    img.src = src
  })
}

const SVG_FERONIA_LOGO = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="2" y="2" width="60" height="60" rx="14" fill="#184E29"/>
  <g fill="#FFFFFF">
    <ellipse cx="21" cy="24" rx="4.2" ry="5.5" transform="rotate(-14 21 24)"/>
    <ellipse cx="32" cy="20" rx="4.3" ry="5.6"/>
    <ellipse cx="43" cy="24" rx="4.2" ry="5.5" transform="rotate(14 43 24)"/>
    <ellipse cx="14.5" cy="34" rx="3.7" ry="4.9" transform="rotate(-28 14.5 34)"/>
    <path d="M32 29c-7.2 0-12.5 5.3-12.5 11.4 0 4.2 3.3 7.1 7.2 7.1 2.2 0 3.7-.7 5.3-.7s3.1.7 5.3.7c3.9 0 7.2-2.9 7.2-7.1C44.5 34.3 39.2 29 32 29z"/>
  </g>
</svg>
`

const SVG_WILDLIFE_SILHOUETTE = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 96">
  <path d="M0 0 L280 0 L280 42 Q208 26 142 0 Z" fill="#82A98A" fill-opacity="0.72"/>
  <path d="M180 0 L280 0 L280 28 Q228 14 180 0 Z" fill="#1C522C"/>
  <path d="M0 96 Q70 86 140 84 Q212 82 280 68 L280 96 Z" fill="#1E542E"/>
  <path d="M84 96 Q155 78 280 74 L280 96 Z" fill="#164223"/>
  <path d="M196 36 Q202 33 207 40 Q212 32 219 29 Q214 39 209 44 Q216 47 222 45 Q211 50 203 46 Q197 48 193 45 Z" fill="#1A4B29"/>
  <g fill="#1A4B29">
    <path d="M122 86 L124 67 C124 61 130 57 139 57 C146 57 151 53 153 45 L155 39 L149 32 L151 30 L156 36 L160 28 L162 30 L159 38 L165 34 L166 36 L158 42 C161 43 165 44 166 47 C166 49 161 50 157 51 L153 63 L156 85 L152 85 L149 67 L136 67 L133 86 L129 86 L132 69 L126 86 Z"/>
    <path d="M155 37 L150 27 L153 27 L157 34 L162 24 L164 25 L160 35 Z"/>
  </g>
  <path d="M74 89 C76 83 82 79 90 79 C96 79 101 82 103 86 L105 90 L101 90 L99 86 L90 86 L88 91 L84 91 L86 86 L79 86 L77 91 L73 91 Z" fill="#1A4B29"/>
  <path d="M168 85 C170 76 178 72 188 72 C196 72 203 76 205 82 L208 86 L203 86 L201 82 L196 82 L195 88 L191 88 L191 81 L180 81 L179 88 L175 88 L176 82 L171 87 Z" fill="#1A4B29"/>
</svg>
`

const SVG_FOOTER_WAVE = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 44" preserveAspectRatio="none">
  <path d="M0 24 Q190 42 420 22 Q645 4 840 16 L840 44 L0 44 Z" fill="#7CA384" fill-opacity="0.72"/>
  <path d="M0 32 Q230 14 480 28 Q680 38 840 20 L840 44 L0 44 Z" fill="#194B28"/>
</svg>
`

type SectionIconKind =
  | 'exam'
  | 'diagnosis'
  | 'treatment'
  | 'measurements'
  | 'weightHistory'
  | 'history'
  | 'summary'

function makeSectionIconSvg(kind: SectionIconKind): string {
  const stroke = '#174C27'
  if (kind === 'exam') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="16" height="14" rx="2.5"/><path d="M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6"/><path d="M12 10v6M9 13h6"/></svg>`
  }
  if (kind === 'diagnosis') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2.5-6.5L13 18l2.5-6H21"/></svg>`
  }
  if (kind === 'treatment') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>`
  }
  if (kind === 'measurements') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>`
  }
  if (kind === 'weightHistory') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 8h11l1.8 11.2A2 2 0 0 1 17.3 21H6.7a2 2 0 0 1-2-1.8L6.5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M12 12v4M10 14h4"/></svg>`
  }
  if (kind === 'summary') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`
}

function makeInlineIconSvg(kind: 'female' | 'male' | 'calendar'): string {
  const stroke = '#1E3D27'
  if (kind === 'female') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5.5"/><path d="M12 14.5v6.5"/><path d="M9 18h6"/></svg>`
  }
  if (kind === 'male') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="14" r="5.5"/><path d="M14 10l6-6"/><path d="M15 4h5v5"/></svg>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M8 2v4M16 2v4M3 9h18"/><path d="M8 14h2M14 14h2M8 18h2"/></svg>`
}

interface WeightRow {
  date: string
  dateLabel: string
  weightKg: number
  weightLabel: string
  changeLabel: string
}

interface TreatmentHistoryEntry {
  badgeLabel: string
  isCurrent: boolean
  updatedAtLabel: string
  updatedBy: string
  treatmentName?: string
  newPlan: TreatmentPlanSnapshot
  previousSummary?: string
  changesMade: string
  sortTimestamp: number
}

function buildWeightHistoryRows(
  animal: AnimalRecord,
  allExams: ExaminationRecord[],
): { rows: WeightRow[]; earliestWeight?: number; latestWeight?: number } {
  const collected: Array<{
    date: string
    weightKg: number
    examId?: string
    sortOrder: number
  }> = []

  const seenExamIds = new Set<string>()
  const seenDateWeights = new Set<string>()

  ;(animal.weightHistory ?? []).forEach((entry, idx) => {
    if (!Number.isFinite(entry.weightKg) || entry.weightKg <= 0) return
    if (entry.examinationId) seenExamIds.add(entry.examinationId)
    seenDateWeights.add(`${entry.date}|${entry.weightKg}`)
    collected.push({
      date: entry.date,
      weightKg: entry.weightKg,
      examId: entry.examinationId,
      sortOrder: idx,
    })
  })

  allExams.forEach((exam, idx) => {
    const w = exam.measurements?.weightKg
    if (typeof w !== 'number' || !Number.isFinite(w) || w <= 0) return
    if (seenExamIds.has(exam.id)) return
    const key = `${exam.scheduledDate}|${w}`
    if (seenDateWeights.has(key)) return
    seenExamIds.add(exam.id)
    seenDateWeights.add(key)
    collected.push({
      date: exam.scheduledDate,
      weightKg: w,
      examId: exam.id,
      sortOrder: 1000 + idx,
    })
  })

  if (collected.length === 0) {
    return { rows: [] }
  }

  // Sort oldest -> newest to calculate exact sequential weight delta
  const chronological = [...collected].sort((a, b) => {
    const dateCmp = (a.date || '').localeCompare(b.date || '')
    if (dateCmp !== 0) return dateCmp
    return b.sortOrder - a.sortOrder
  })

  const withChange: WeightRow[] = chronological.map((item, idx) => {
    let changeLabel = '—'
    if (idx > 0) {
      const prev = chronological[idx - 1].weightKg
      const delta = item.weightKg - prev
      const sign = delta > 0 ? '+' : delta < 0 ? '-' : ''
      const absDelta = Math.abs(delta)
      const deltaStr = `${sign}${Number(absDelta.toFixed(3))} kg`
      if (prev > 0) {
        const pct = (delta / prev) * 100
        const pctSign = pct > 0 ? '+' : pct < 0 ? '-' : ''
        changeLabel = `${deltaStr} (${pctSign}${Math.abs(pct).toFixed(1)}%)`
      } else {
        changeLabel = deltaStr
      }
    }
    return {
      date: item.date,
      dateLabel: formatDisplayDate(item.date) || item.date,
      weightKg: item.weightKg,
      weightLabel: formatWeightKg(item.weightKg),
      changeLabel,
    }
  })

  const earliestWeight = chronological[0]?.weightKg
  const latestWeight = chronological[chronological.length - 1]?.weightKg

  // Reverse so newest record appears at top
  return {
    rows: withChange.reverse(),
    earliestWeight,
    latestWeight,
  }
}

function formatCompactPlanSummary(plan: TreatmentPlanSnapshot): string {
  const duration = formatDurationRange({
    startDate: plan.startDate,
    endDate: plan.endDate,
    durationDays: plan.durationDays,
    multiline: false,
  })
  return [plan.medicationName, plan.dosage, plan.frequency, duration]
    .filter(Boolean)
    .join(' • ')
}

function buildTreatmentHistoryEntries(
  animalTreatments: TreatmentRecord[],
  linkedTreatment: LinkedTreatmentSummary | null,
): TreatmentHistoryEntry[] {
  const treatments = [...animalTreatments]
  if (treatments.length === 0 && linkedTreatment?.treatmentRecord) {
    treatments.push(linkedTreatment.treatmentRecord)
  }

  const entries: TreatmentHistoryEntry[] = []

  if (treatments.length === 0 && linkedTreatment) {
    const fallbackSnapshot: TreatmentPlanSnapshot = {
      treatmentName: linkedTreatment.treatmentName,
      medicationName: linkedTreatment.medicationName,
      dosage: linkedTreatment.dosage,
      frequency: linkedTreatment.frequency,
      startDate: linkedTreatment.startDate,
      endDate: linkedTreatment.endDate,
      durationDays: linkedTreatment.durationDays || 0,
      instructionsForKeeper: linkedTreatment.instructionsForKeeper,
    }
    entries.push({
      badgeLabel: 'Treatment Plan Entry 1 (Current)',
      isCurrent: true,
      updatedAtLabel: linkedTreatment.startDate
        ? formatDisplayDate(linkedTreatment.startDate)
        : 'Recorded',
      updatedBy: linkedTreatment.prescribedBy || 'Attending Veterinarian',
      treatmentName: linkedTreatment.treatmentName,
      newPlan: fallbackSnapshot,
      changesMade: 'Initial treatment plan.',
      sortTimestamp: parseTimestampForSort(linkedTreatment.startDate),
    })
    return entries
  }

  // Sort treatments oldest to newest so entry numbering reads chronologically across the animal's care
  const sortedTreatments = [...treatments].sort(
    (a, b) => parseTimestampForSort(a.prescribedAt) - parseTimestampForSort(b.prescribedAt),
  )

  const multiTreatment = sortedTreatments.length > 1
  let globalIndex = 0

  sortedTreatments.forEach((trt, trtIdx) => {
    const isLatestTreatment = trtIdx === sortedTreatments.length - 1

    if (trt.planUpdates && trt.planUpdates.length > 0) {
      trt.planUpdates.forEach((upd, updIdx) => {
        globalIndex += 1
        const isLastUpdateOfTrt = updIdx === trt.planUpdates!.length - 1
        const isCurrent = isLatestTreatment && isLastUpdateOfTrt && trt.status === 'Active'
        const suffix = isCurrent
          ? ' (Current)'
          : upd.isInitial
            ? ' (Initial)'
            : ''
        const prefixLabel = multiTreatment
          ? `${trt.treatmentName || trt.medicationName} • Entry ${upd.entryNumber}${suffix}`
          : `Treatment Plan Entry ${globalIndex}${suffix}`

        entries.push({
          badgeLabel: prefixLabel,
          isCurrent,
          updatedAtLabel: formatDateTimeString(upd.updatedAt),
          updatedBy: upd.updatedBy,
          treatmentName: trt.treatmentName,
          newPlan: upd.newPlan,
          previousSummary: upd.previousPlan
            ? formatCompactPlanSummary(upd.previousPlan)
            : undefined,
          changesMade: upd.changesMade,
          sortTimestamp: parseTimestampForSort(upd.updatedAt),
        })
      })
      return
    }

    // Legacy fallback: synthesize from historyEvents or prescribed plan without losing anything
    const planEvents = (trt.historyEvents ?? []).filter(
      (ev) =>
        ev.action === 'Treatment Plan Prescribed' ||
        ev.action === 'Treatment Plan Updated',
    )

    if (planEvents.length > 0) {
      planEvents.forEach((ev, evIdx) => {
        globalIndex += 1
        const isInitial = evIdx === 0 && ev.action === 'Treatment Plan Prescribed'
        const isLast = evIdx === planEvents.length - 1
        const isCurrent = isLatestTreatment && isLast && trt.status === 'Active'
        const suffix = isCurrent
          ? ' (Current)'
          : isInitial
            ? ' (Initial)'
            : ''
        entries.push({
          badgeLabel: multiTreatment
            ? `${trt.treatmentName || trt.medicationName} • Entry ${evIdx + 1}${suffix}`
            : `Treatment Plan Entry ${globalIndex}${suffix}`,
          isCurrent,
          updatedAtLabel: formatDateTimeString(ev.timestamp),
          updatedBy: ev.actor || trt.prescribedByVet,
          treatmentName: trt.treatmentName,
          newPlan: {
            treatmentName: trt.treatmentName,
            medicationName: trt.medicationName,
            dosage: trt.dosage,
            frequency: trt.frequency,
            startDate: trt.startDate,
            endDate: trt.endDate,
            durationDays: trt.durationDays,
            instructionsForKeeper: trt.instructionsForKeeper,
          },
          changesMade: ev.details || (isInitial ? 'Initial treatment plan.' : 'Updated treatment plan.'),
          sortTimestamp: parseTimestampForSort(ev.timestamp),
        })
      })
    } else {
      globalIndex += 1
      const isCurrent = isLatestTreatment && trt.status === 'Active'
      const suffix = isCurrent ? ' (Current)' : ' (Initial)'
      entries.push({
        badgeLabel: multiTreatment
          ? `${trt.treatmentName || trt.medicationName} • Entry 1${suffix}`
          : `Treatment Plan Entry ${globalIndex}${suffix}`,
        isCurrent,
        updatedAtLabel: formatDateTimeString(trt.prescribedAt),
        updatedBy: trt.prescribedByVet,
        treatmentName: trt.treatmentName,
        newPlan: {
          treatmentName: trt.treatmentName,
          medicationName: trt.medicationName,
          dosage: trt.dosage,
          frequency: trt.frequency,
          startDate: trt.startDate,
          endDate: trt.endDate,
          durationDays: trt.durationDays,
          instructionsForKeeper: trt.instructionsForKeeper,
        },
        changesMade: 'Initial treatment plan.',
        sortTimestamp: parseTimestampForSort(trt.prescribedAt),
      })
    }
  })

  // Order newest entry first (matching reference Treatment Plan Entry 3 -> 2 -> 1)
  return entries.reverse()
}

export async function downloadMedicalRecordPdf(input: MedicalRecordPdfInput): Promise<void> {
  const {
    animal,
    examination,
    diagnosis,
    assessmentTitle,
    assessmentDetails,
    linkedTreatment,
    previousExams,
    allExaminations,
    animalTreatments = [],
    medicalCases = [],
  } = input

  // Deduplicate and combine all examinations for this animal (newest -> oldest)
  const combinedExamsMap = new Map<string, ExaminationRecord>()
  const rawExamList =
    allExaminations && allExaminations.length > 0
      ? allExaminations
      : [examination, ...previousExams]
  rawExamList.forEach((ex) => {
    if (ex && !combinedExamsMap.has(ex.id)) {
      combinedExamsMap.set(ex.id, ex)
    }
  })
  const allExamsSorted = Array.from(combinedExamsMap.values()).sort((a, b) => {
    const dateCmp = (b.scheduledDate || '').localeCompare(a.scheduledDate || '')
    if (dateCmp !== 0) return dateCmp
    return parseMinutesFromTime(b.scheduledTime) - parseMinutesFromTime(a.scheduledTime)
  })

  const caseById = new Map<string, MedicalCase>(medicalCases.map((c) => [c.id, c]))

  const [
    logoPng,
    wildlifePng,
    footerWavePng,
    animalPhotoPng,
    iconExam,
    iconDiagnosis,
    iconTreatment,
    iconMeasurements,
    iconWeightHistory,
    iconHistory,
    iconSummary,
    iconGender,
    iconCalendar,
  ] = await Promise.all([
    svgToPngDataUrl(SVG_FERONIA_LOGO, 128, 128),
    svgToPngDataUrl(SVG_WILDLIFE_SILHOUETTE, 560, 192),
    svgToPngDataUrl(SVG_FOOTER_WAVE, 1680, 88),
    renderAnimalPhotoRoundedPng(animal.image, animal.name, 288, 208, 22),
    svgToPngDataUrl(makeSectionIconSvg('exam'), 48, 48),
    svgToPngDataUrl(makeSectionIconSvg('diagnosis'), 48, 48),
    svgToPngDataUrl(makeSectionIconSvg('treatment'), 48, 48),
    svgToPngDataUrl(makeSectionIconSvg('measurements'), 48, 48),
    svgToPngDataUrl(makeSectionIconSvg('weightHistory'), 48, 48),
    svgToPngDataUrl(makeSectionIconSvg('history'), 48, 48),
    svgToPngDataUrl(makeSectionIconSvg('summary'), 48, 48),
    svgToPngDataUrl(
      makeInlineIconSvg(animal.gender === 'Female' ? 'female' : 'male'),
      36,
      36,
    ),
    svgToPngDataUrl(makeInlineIconSvg('calendar'), 36, 36),
  ])

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const marginX = 14
  const contentWidth = pageWidth - marginX * 2
  const headerBottomY = 24.6
  const pageStartY = 29
  const footerReservedHeight = 26
  const bottomLimit = pageHeight - footerReservedHeight

  // Colors matching the formal FERONIA reference document
  const darkForest: [number, number, number] = [18, 60, 32]
  const tableHeaderGreen: [number, number, number] = [30, 84, 43]
  const sectionBarBg: [number, number, number] = [221, 232, 222]
  const keeperBg: [number, number, number] = [235, 242, 236]
  const cardBorder: [number, number, number] = [181, 199, 185]
  const innerLine: [number, number, number] = [220, 230, 222]
  const inkDark: [number, number, number] = [25, 34, 27]
  const inkMuted: [number, number, number] = [58, 74, 62]

  const drawPageHeader = () => {
    // Upper-right wildlife decorative banner flush to top-right corner
    doc.addImage(wildlifePng, 'PNG', pageWidth - 72, 0, 72, 24.7)

    // Left logo badge
    doc.addImage(logoPng, 'PNG', marginX, 7.5, 11.5, 11.5)

    // Brand name & subtitle
    doc.setFont('times', 'bold')
    doc.setFontSize(15)
    doc.setTextColor(...darkForest)
    doc.text('FERONIA', marginX + 14.5, 12.6)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.8)
    doc.setTextColor(...inkMuted)
    doc.text('Veterinary Portal', marginX + 14.5, 17.5)

    // Vertical divider line beside brand
    doc.setDrawColor(142, 168, 148)
    doc.setLineWidth(0.35)
    doc.line(marginX + 49, 6.2, marginX + 49, 20.5)

    // MEDICAL RECORD title
    doc.setFont('times', 'bold')
    doc.setFontSize(16.5)
    doc.setTextColor(...darkForest)
    doc.text('MEDICAL RECORD', marginX + 54.5, 15.2)

    // Horizontal rule below header
    doc.setDrawColor(...darkForest)
    doc.setLineWidth(0.55)
    doc.line(marginX, headerBottomY, pageWidth - marginX, headerBottomY)
  }

  let cursorY = pageStartY

  const startNewPage = () => {
    doc.addPage()
    drawPageHeader()
    cursorY = pageStartY
  }

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > bottomLimit) {
      startNewPage()
    }
  }

  const sectionHeaderH = 8.4

  const drawSectionHeaderOnly = (title: string, iconPng: string): number => {
    const startY = cursorY
    // Light green header band
    doc.setFillColor(...sectionBarBg)
    doc.roundedRect(marginX + 0.15, startY + 0.15, contentWidth - 0.3, sectionHeaderH, 1.6, 1.6, 'F')
    doc.rect(marginX + 0.15, startY + sectionHeaderH - 2, contentWidth - 0.3, 2, 'F')

    doc.setDrawColor(...innerLine)
    doc.setLineWidth(0.25)
    doc.line(marginX, startY + sectionHeaderH, marginX + contentWidth, startY + sectionHeaderH)

    doc.addImage(iconPng, 'PNG', marginX + 4, startY + 1.8, 4.8, 4.8)
    doc.setFont('times', 'bold')
    doc.setFontSize(11.5)
    doc.setTextColor(...darkForest)
    doc.text(title, marginX + 11.2, startY + 5.7)

    return startY
  }

  const drawSectionCard = (
    title: string,
    iconPng: string,
    bodyHeightMm: number,
  ): number => {
    const totalH = sectionHeaderH + bodyHeightMm
    ensureSpace(totalH + 2)

    // Outer white rounded container
    doc.setFillColor(255, 255, 255)
    doc.setDrawColor(...cardBorder)
    doc.setLineWidth(0.28)
    doc.roundedRect(marginX, cursorY, contentWidth, totalH, 1.8, 1.8, 'FD')

    drawSectionHeaderOnly(title, iconPng)

    const bodyTopY = cursorY + sectionHeaderH
    cursorY += totalH + 4.2
    return bodyTopY
  }

  // Draw header on Page 1
  drawPageHeader()

  // =========================================================================
  // 1. ANIMAL INFORMATION
  // =========================================================================
  const photoW = 35
  const photoH = 25
  doc.addImage(animalPhotoPng, 'PNG', marginX + 3, cursorY, photoW, photoH)

  const infoX = marginX + 3 + photoW + 7
  doc.setFont('times', 'bold')
  doc.setFontSize(17.5)
  doc.setTextColor(...darkForest)
  doc.text(`${animal.id} ${animal.name}`, infoX, cursorY + 7.2)

  doc.setFont('times', 'bolditalic')
  doc.setFontSize(11.5)
  doc.setTextColor(...inkDark)
  doc.text(animal.species, infoX, cursorY + 13.8)

  let metaCursorX = infoX
  const metaY = cursorY + 21.2
  if (animal.gender) {
    doc.addImage(iconGender, 'PNG', metaCursorX, metaY - 3.3, 4.2, 4.2)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(...inkDark)
    doc.text(animal.gender, metaCursorX + 5.6, metaY)
    metaCursorX += 5.6 + doc.getTextWidth(animal.gender) + 5
  }
  if (animal.age) {
    if (animal.gender) {
      doc.setDrawColor(150, 168, 154)
      doc.setLineWidth(0.3)
      doc.line(metaCursorX, metaY - 3.6, metaCursorX, metaY + 1)
      metaCursorX += 5
    }
    doc.addImage(iconCalendar, 'PNG', metaCursorX, metaY - 3.3, 4.2, 4.2)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(...inkDark)
    doc.text(animal.age, metaCursorX + 5.6, metaY)
  }

  cursorY += photoH + 4
  doc.setDrawColor(...cardBorder)
  doc.setLineWidth(0.3)
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY)
  cursorY += 4.5

  // =========================================================================
  // 2. EXAMINATION DETAILS
  // =========================================================================
  const examRows: Array<{ label: string; value: string }> = []
  const examDateText = [formatDisplayDate(examination.scheduledDate), examination.scheduledTime]
    .filter(Boolean)
    .join(' • ')
  if (examDateText) examRows.push({ label: 'Date & Time', value: examDateText })
  if (examination.performedBy?.trim()) {
    examRows.push({ label: 'Attending Veterinarian', value: examination.performedBy.trim() })
  }
  if (examination.examType) {
    examRows.push({ label: 'Checkup Type', value: examination.examType })
  }

  if (examRows.length > 0) {
    const labelColW = 42
    const colonW = 5
    const valueColW = contentWidth - 10 - labelColW - colonW - 4
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.8)

    const measuredExamRows = examRows.map((row) => {
      const wrapped = doc.splitTextToSize(row.value, valueColW) as string[]
      const height = Math.max(7.2, wrapped.length * 4.5 + 3)
      return { ...row, wrapped, height }
    })

    const examBodyHeight =
      measuredExamRows.reduce((acc, r) => acc + r.height, 0) + 2
    const bodyY = drawSectionCard('Examination Details', iconExam, examBodyHeight)

    let rowY = bodyY + 1
    measuredExamRows.forEach((row, idx) => {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.8)
      doc.setTextColor(...inkDark)
      doc.text(row.label, marginX + 6, rowY + 4.8)
      doc.text(':', marginX + 6 + labelColW, rowY + 4.8)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.8)
      doc.setTextColor(...inkDark)
      doc.text(row.wrapped, marginX + 6 + labelColW + colonW, rowY + 4.8)

      if (idx < measuredExamRows.length - 1) {
        doc.setDrawColor(...innerLine)
        doc.setLineWidth(0.22)
        doc.line(marginX + 5, rowY + row.height, marginX + contentWidth - 5, rowY + row.height)
      }
      rowY += row.height
    })
  }

  // =========================================================================
  // 3. DIAGNOSIS & ASSESSMENT
  // =========================================================================
  const assessmentText = [assessmentDetails, !assessmentDetails ? assessmentTitle : '']
    .filter((s): s is string => Boolean(s && s.trim()))
    .join(' ')

  const diagRows: Array<{ label: string; value: string }> = []
  if (diagnosis?.trim()) {
    diagRows.push({ label: 'Diagnosis', value: diagnosis.trim() })
  }
  if (assessmentText.trim()) {
    diagRows.push({ label: 'Assessment', value: assessmentText.trim() })
  }

  if (diagRows.length > 0) {
    const labelColW = 42
    const colonW = 5
    const valueColW = contentWidth - 10 - labelColW - colonW - 4
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.8)

    const measuredDiagRows = diagRows.map((row) => {
      const wrapped = doc.splitTextToSize(row.value, valueColW) as string[]
      const height = Math.max(7.6, wrapped.length * 4.5 + 3.2)
      return { ...row, wrapped, height }
    })

    const diagBodyHeight =
      measuredDiagRows.reduce((acc, r) => acc + r.height, 0) + 2
    const bodyY = drawSectionCard('Diagnosis & Assessment', iconDiagnosis, diagBodyHeight)

    let rowY = bodyY + 1
    measuredDiagRows.forEach((row, idx) => {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.8)
      doc.setTextColor(...inkDark)
      doc.text(row.label, marginX + 6, rowY + 4.9)
      doc.text(':', marginX + 6 + labelColW, rowY + 4.9)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.8)
      doc.setTextColor(...inkDark)
      doc.text(row.wrapped, marginX + 6 + labelColW + colonW, rowY + 4.9)

      if (idx < measuredDiagRows.length - 1) {
        doc.setDrawColor(...innerLine)
        doc.setLineWidth(0.22)
        doc.line(marginX + 5, rowY + row.height, marginX + contentWidth - 5, rowY + row.height)
      }
      rowY += row.height
    })
  }

  // =========================================================================
  // 4. CURRENT TREATMENT PLAN (Shown only when linked to the examination)
  // =========================================================================
  if (linkedTreatment) {
    const innerPadX = 4.5
    const tableW = contentWidth - innerPadX * 2
    const colWidths = [tableW * 0.31, tableW * 0.17, tableW * 0.24, tableW * 0.28]
    const tableHeaderH = 6.8

    const durationStr = formatDurationRange({
      startDate: linkedTreatment.startDate,
      endDate: linkedTreatment.endDate,
      durationDays: linkedTreatment.durationDays,
      multiline: true,
    })
    const rowCells = [
      linkedTreatment.medicationName,
      linkedTreatment.dosage,
      linkedTreatment.frequency,
      durationStr,
    ]

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.2)
    const wrappedCells = rowCells.map((text, idx) =>
      doc.splitTextToSize(text, colWidths[idx] - 4) as string[],
    )
    const maxCellLines = Math.max(...wrappedCells.map((lines) => lines.length))
    const tableDataH = Math.max(9.5, maxCellLines * 4.3 + 4.2)

    const keeperText = linkedTreatment.instructionsForKeeper?.trim() || ''
    const keeperLabelW = 42
    const keeperTextW = tableW - 8 - keeperLabelW
    const wrappedKeeper = keeperText
      ? (doc.splitTextToSize(keeperText, keeperTextW) as string[])
      : []
    const keeperBoxH = keeperText ? Math.max(9.5, wrappedKeeper.length * 4.3 + 4.2) : 0

    const bodyHeight =
      3.5 +
      tableHeaderH +
      tableDataH +
      (keeperBoxH > 0 ? 3 + keeperBoxH : 0) +
      3.5

    const bodyY = drawSectionCard('Current Treatment Plan', iconTreatment, bodyHeight)

    const tableX = marginX + innerPadX
    const tableY = bodyY + 3.2

    doc.setDrawColor(...cardBorder)
    doc.setLineWidth(0.25)
    doc.roundedRect(tableX, tableY, tableW, tableHeaderH + tableDataH, 1.4, 1.4, 'S')

    doc.setFillColor(...tableHeaderGreen)
    doc.roundedRect(tableX, tableY, tableW, tableHeaderH, 1.4, 1.4, 'F')
    doc.rect(tableX, tableY + tableHeaderH - 1.6, tableW, 1.6, 'F')

    const headers = ['Medication', 'Dosage', 'Frequency', 'Duration']
    let colX = tableX
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.2)
    doc.setTextColor(255, 255, 255)
    headers.forEach((header, idx) => {
      const centerX = colX + colWidths[idx] / 2
      if (idx === 0) {
        doc.text(header, colX + 3, tableY + 4.6)
      } else {
        doc.text(header, centerX, tableY + 4.6, { align: 'center' })
      }
      colX += colWidths[idx]
    })

    const dataY = tableY + tableHeaderH
    colX = tableX
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.2)
    doc.setTextColor(...inkDark)

    wrappedCells.forEach((lines, idx) => {
      const textBlockH = lines.length * 4.2
      const startTextY = dataY + (tableDataH - textBlockH) / 2 + 3.1
      if (idx === 0) {
        doc.text(lines, colX + 3, startTextY)
      } else {
        const centerX = colX + colWidths[idx] / 2
        doc.text(lines, centerX, startTextY, { align: 'center' })
      }
      if (idx < wrappedCells.length - 1) {
        const dividerX = colX + colWidths[idx]
        doc.setDrawColor(...innerLine)
        doc.setLineWidth(0.22)
        doc.line(dividerX, dataY, dividerX, dataY + tableDataH)
      }
      colX += colWidths[idx]
    })

    if (keeperBoxH > 0) {
      const keeperY = dataY + tableDataH + 3
      doc.setFillColor(...keeperBg)
      doc.roundedRect(tableX, keeperY, tableW, keeperBoxH, 1.4, 1.4, 'F')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.2)
      doc.setTextColor(...darkForest)
      doc.text('Instruction for Keeper:', tableX + 3.5, keeperY + 5.1)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.1)
      doc.setTextColor(...inkDark)
      doc.text(wrappedKeeper, tableX + 3.5 + keeperLabelW, keeperY + 5.1)
    }
  }

  // =========================================================================
  // 5. MEASUREMENTS (CURRENT)
  // =========================================================================
  const recordedMeasurements: Array<{ label: string; value: string }> = []
  const examWeight = examination.measurements?.weightKg
  if (typeof examWeight === 'number' && Number.isFinite(examWeight) && examWeight > 0) {
    recordedMeasurements.push({ label: 'Current Weight', value: formatWeightKg(examWeight) })
  }
  if (examination.measurements?.temperatureC?.trim()) {
    recordedMeasurements.push({
      label: 'Temperature',
      value: formatUnit(examination.measurements.temperatureC, '°C'),
    })
  }
  if (examination.measurements?.heartRateBpm?.trim()) {
    recordedMeasurements.push({
      label: 'Heart Rate',
      value: formatUnit(examination.measurements.heartRateBpm, 'bpm'),
    })
  }
  if (examination.measurements?.respiratoryRateBpm?.trim()) {
    recordedMeasurements.push({
      label: 'Respiratory Rate',
      value: formatUnit(examination.measurements.respiratoryRateBpm, 'bpm'),
    })
  }

  if (recordedMeasurements.length > 0) {
    const innerPadX = 4.5
    const tableW = contentWidth - innerPadX * 2
    const mHeaderH = 6.5
    const mValueH = 8.2
    const bodyHeight = 3.2 + mHeaderH + mValueH + 3.2

    const bodyY = drawSectionCard('Measurements (Current)', iconMeasurements, bodyHeight)

    const tableX = marginX + innerPadX
    const tableY = bodyY + 3.2
    const colW = tableW / recordedMeasurements.length

    doc.setFillColor(...sectionBarBg)
    doc.roundedRect(tableX, tableY, tableW, mHeaderH, 1.3, 1.3, 'F')
    doc.rect(tableX, tableY + mHeaderH - 1.5, tableW, 1.5, 'F')

    doc.setDrawColor(...cardBorder)
    doc.setLineWidth(0.25)
    doc.roundedRect(tableX, tableY, tableW, mHeaderH + mValueH, 1.3, 1.3, 'S')
    doc.setDrawColor(...innerLine)
    doc.line(tableX, tableY + mHeaderH, tableX + tableW, tableY + mHeaderH)

    recordedMeasurements.forEach((metric, idx) => {
      const colX = tableX + idx * colW
      const centerX = colX + colW / 2

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.8)
      doc.setTextColor(...inkDark)
      doc.text(metric.label, centerX, tableY + 4.4, { align: 'center' })

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10.5)
      doc.setTextColor(...inkDark)
      doc.text(metric.value, centerX, tableY + mHeaderH + 5.4, { align: 'center' })

      if (idx < recordedMeasurements.length - 1) {
        const dividerX = colX + colW
        doc.setDrawColor(...innerLine)
        doc.setLineWidth(0.22)
        doc.line(dividerX, tableY, dividerX, tableY + mHeaderH + mValueH)
      }
    })
  }

  // =========================================================================
  // 6. WEIGHT HISTORY (All saved weight entries, auto-paginating with repeated headers)
  // =========================================================================
  const weightSummary = buildWeightHistoryRows(animal, allExamsSorted)

  if (weightSummary.rows.length > 0) {
    const innerPadX = 4.5
    const tableW = contentWidth - innerPadX * 2
    const wColWidths = [tableW * 0.34, tableW * 0.31, tableW * 0.35]
    const wHeaderH = 6.8
    const wRowH = 7.4

    let remaining = [...weightSummary.rows]
    let chunkIndex = 0

    while (remaining.length > 0) {
      const chromeH = sectionHeaderH + 3.2 + wHeaderH + 3.2
      if (cursorY + chromeH + wRowH > bottomLimit) {
        startNewPage()
      }

      const availableRowsH = Math.max(wRowH, bottomLimit - cursorY - chromeH)
      const fitCount = Math.max(1, Math.floor(availableRowsH / wRowH))
      const chunk = remaining.slice(0, fitCount)
      remaining = remaining.slice(fitCount)

      const chunkRowsH = chunk.length * wRowH
      const bodyHeight = 3.2 + wHeaderH + chunkRowsH + 3.2
      const title = chunkIndex === 0 ? 'Weight History' : 'Weight History (Continued)'
      const bodyY = drawSectionCard(title, iconWeightHistory, bodyHeight)

      const tableX = marginX + innerPadX
      const tableY = bodyY + 3.2

      doc.setDrawColor(...cardBorder)
      doc.setLineWidth(0.25)
      doc.roundedRect(tableX, tableY, tableW, wHeaderH + chunkRowsH, 1.3, 1.3, 'S')

      doc.setFillColor(...tableHeaderGreen)
      doc.roundedRect(tableX, tableY, tableW, wHeaderH, 1.3, 1.3, 'F')
      doc.rect(tableX, tableY + wHeaderH - 1.5, tableW, 1.5, 'F')

      const wHeaders = ['Date Recorded', 'Weight', 'Change (vs. Previous)']
      let cx = tableX
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.2)
      doc.setTextColor(255, 255, 255)
      wHeaders.forEach((h, idx) => {
        if (idx === 0) {
          doc.text(h, cx + 4, tableY + 4.6)
        } else {
          doc.text(h, cx + wColWidths[idx] / 2, tableY + 4.6, { align: 'center' })
        }
        cx += wColWidths[idx]
      })

      let rY = tableY + wHeaderH
      chunk.forEach((row, idx) => {
        const col1X = tableX
        const col2X = col1X + wColWidths[0]
        const col3X = col2X + wColWidths[1]

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(9.4)
        doc.setTextColor(...inkDark)
        doc.text(row.dateLabel, col1X + 4, rY + 4.9)

        doc.setFont('helvetica', 'bold')
        doc.text(row.weightLabel, col2X + wColWidths[1] / 2, rY + 4.9, { align: 'center' })

        doc.setFont('helvetica', 'normal')
        doc.text(row.changeLabel, col3X + wColWidths[2] / 2, rY + 4.9, { align: 'center' })

        // Vertical column dividers
        doc.setDrawColor(...innerLine)
        doc.setLineWidth(0.22)
        doc.line(col2X, tableY + wHeaderH, col2X, rY + wRowH)
        doc.line(col3X, tableY + wHeaderH, col3X, rY + wRowH)

        if (idx < chunk.length - 1) {
          doc.line(tableX, rY + wRowH, tableX + tableW, rY + wRowH)
        }
        rY += wRowH
      })

      chunkIndex += 1
    }
  }

  // =========================================================================
  // 7. TREATMENT PLAN HISTORY (Every saved treatment plan & update)
  // =========================================================================
  const treatmentHistoryEntries = buildTreatmentHistoryEntries(animalTreatments, linkedTreatment)

  if (treatmentHistoryEntries.length > 0) {
    const innerPadX = 4.5
    const boxW = contentWidth - innerPadX * 2
    const labelColW = 33
    const colonW = 4.5
    const valueColW = boxW - 10 - labelColW - colonW - 4

    interface PreparedPlanCard {
      entry: TreatmentHistoryEntry
      rows: Array<{ label: string; wrapped: string[]; height: number }>
      headerH: number
      totalBoxH: number
    }

    const preparedCards: PreparedPlanCard[] = treatmentHistoryEntries.map((entry) => {
      const durationLabel = formatDurationRange({
        startDate: entry.newPlan.startDate,
        endDate: entry.newPlan.endDate,
        durationDays: entry.newPlan.durationDays,
        multiline: false,
      })

      const rawRows: Array<{ label: string; value: string }> = [
        { label: 'Medication', value: entry.newPlan.medicationName },
        { label: 'Dosage', value: entry.newPlan.dosage },
        { label: 'Frequency', value: entry.newPlan.frequency },
        { label: 'Duration', value: durationLabel },
      ]
      if (entry.newPlan.instructionsForKeeper?.trim()) {
        rawRows.push({
          label: 'Instructions',
          value: entry.newPlan.instructionsForKeeper.trim(),
        })
      }
      if (entry.previousSummary) {
        rawRows.push({
          label: 'Previous Details',
          value: entry.previousSummary,
        })
      }
      rawRows.push({
        label: 'Changes',
        value: entry.changesMade,
      })

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.1)
      const measuredRows = rawRows.map((r) => {
        const wrapped = doc.splitTextToSize(r.value, valueColW) as string[]
        const height = Math.max(5.6, wrapped.length * 4.1 + 1.8)
        return { label: r.label, wrapped, height }
      })

      const headerH = 11.2
      const rowsTotalH = measuredRows.reduce((acc, r) => acc + r.height, 0)
      const totalBoxH = headerH + rowsTotalH + 2.5

      return {
        entry,
        rows: measuredRows,
        headerH,
        totalBoxH,
      }
    })

    // Stream prepared entry cards across pages without orphaned headers or broken boxes
    let idx = 0
    let sectionSlice = 0

    while (idx < preparedCards.length) {
      const firstCard = preparedCards[idx]
      const minNeeded = sectionHeaderH + 3.2 + firstCard.totalBoxH + 3.2
      if (cursorY + minNeeded > bottomLimit) {
        startNewPage()
      }

      const cardStartY = cursorY
      const sectionTitle =
        sectionSlice === 0 ? 'Treatment Plan History' : 'Treatment Plan History (Continued)'
      cursorY += sectionHeaderH + 3.2

      const pageBatch: PreparedPlanCard[] = []
      while (idx < preparedCards.length) {
        const candidate = preparedCards[idx]
        const gap = pageBatch.length > 0 ? 3.2 : 0
        if (
          pageBatch.length === 0 ||
          cursorY + gap + candidate.totalBoxH + 3.2 <= bottomLimit
        ) {
          cursorY += gap
          pageBatch.push(candidate)
          cursorY += candidate.totalBoxH
          idx += 1
        } else {
          break
        }
      }

      cursorY += 3.2
      const totalCardH = cursorY - cardStartY

      // Draw outer rounded white card container behind batch
      doc.setFillColor(255, 255, 255)
      doc.setDrawColor(...cardBorder)
      doc.setLineWidth(0.28)
      doc.roundedRect(marginX, cardStartY, contentWidth, totalCardH, 1.8, 1.8, 'FD')

      // Draw section header band on top
      const savedY = cursorY
      cursorY = cardStartY
      drawSectionHeaderOnly(sectionTitle, iconTreatment)
      cursorY = savedY

      // Render each entry sub-card in this page batch
      let subY = cardStartY + sectionHeaderH + 3.2
      pageBatch.forEach((card) => {
        const subX = marginX + innerPadX

        doc.setFillColor(255, 255, 255)
        doc.setDrawColor(...cardBorder)
        doc.setLineWidth(0.24)
        doc.roundedRect(subX, subY, boxW, card.totalBoxH, 1.4, 1.4, 'FD')

        // Left pill badge inside entry card
        const badgeW = 46
        const badgeH = 8.4
        const badgeX = subX + 2.5
        const badgeY = subY + 2
        if (card.entry.isCurrent) {
          doc.setFillColor(...darkForest)
        } else {
          doc.setFillColor(...sectionBarBg)
        }
        doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.3, 1.3, 'F')

        doc.setFont('helvetica', 'bold')
        doc.setFontSize(7.6)
        doc.setTextColor(
          card.entry.isCurrent ? 255 : darkForest[0],
          card.entry.isCurrent ? 255 : darkForest[1],
          card.entry.isCurrent ? 255 : darkForest[2],
        )
        const badgeLines = doc.splitTextToSize(card.entry.badgeLabel, badgeW - 4) as string[]
        const badgeTextTop =
          badgeLines.length === 1 ? badgeY + 5.2 : badgeY + 3.7
        doc.text(badgeLines.slice(0, 2), badgeX + badgeW / 2, badgeTextTop, {
          align: 'center',
        })

        // Right meta info (Date Updated & Updated By)
        const metaX = badgeX + badgeW + 4.5
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8.4)
        doc.setTextColor(...inkDark)
        doc.text('Date Updated:', metaX, badgeY + 3.5)
        doc.setFont('helvetica', 'normal')
        doc.text(card.entry.updatedAtLabel, metaX + 23.5, badgeY + 3.5)

        doc.setFont('helvetica', 'bold')
        doc.text('Updated By:', metaX, badgeY + 7.5)
        doc.setFont('helvetica', 'normal')
        doc.text(card.entry.updatedBy, metaX + 23.5, badgeY + 7.5)

        // Key-value rows inside sub-card
        let rowY = subY + card.headerH
        card.rows.forEach((row, rIdx) => {
          doc.setDrawColor(...innerLine)
          doc.setLineWidth(0.18)
          doc.line(subX + 4, rowY, subX + boxW - 4, rowY)

          doc.setFont('helvetica', 'bold')
          doc.setFontSize(8.9)
          doc.setTextColor(...inkDark)
          doc.text(row.label, subX + 6, rowY + 4.1)
          doc.text(':', subX + 6 + labelColW, rowY + 4.1)

          doc.setFont('helvetica', 'normal')
          doc.setFontSize(8.9)
          doc.setTextColor(...inkDark)
          doc.text(row.wrapped, subX + 6 + labelColW + colonW, rowY + 4.1)

          if (rIdx === card.rows.length - 1) {
            // bottom spacing handled by totalBoxH
          }
          rowY += row.height
        })

        subY += card.totalBoxH + 3.2
      })

      cursorY += 4.2
      sectionSlice += 1
    }
  }

  // =========================================================================
  // 8. MEDICAL HISTORY (ALL EXAMINATIONS)
  // =========================================================================
  if (allExamsSorted.length > 0) {
    const innerPadX = 4.5
    const tableW = contentWidth - innerPadX * 2
    const mColWidths = [tableW * 0.17, tableW * 0.21, tableW * 0.24, tableW * 0.38]
    const hHeaderH = 7

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.9)

    const preparedExamRows = allExamsSorted.map((examItem) => {
      const linkedCase = examItem.caseId ? caseById.get(examItem.caseId) : undefined
      const dateStr = formatDisplayDate(examItem.scheduledDate) || examItem.id
      const typeStr = examItem.examType || 'Examination'
      const diagStr =
        examItem.assessment?.diagnosis?.trim() || linkedCase?.diagnosis?.trim() || '—'
      const assessStr =
        examItem.assessment?.findingsSummary?.trim() ||
        examItem.clinicalNotes?.trim() ||
        examItem.assessment?.overallAssessment ||
        examItem.findingStatus ||
        '—'

      const dateLines = doc.splitTextToSize(dateStr, mColWidths[0] - 4) as string[]
      const typeLines = doc.splitTextToSize(typeStr, mColWidths[1] - 4) as string[]
      const diagLines = doc.splitTextToSize(diagStr, mColWidths[2] - 4) as string[]
      const assessLines = doc.splitTextToSize(assessStr, mColWidths[3] - 4) as string[]

      const maxLines = Math.max(
        dateLines.length,
        typeLines.length,
        diagLines.length,
        assessLines.length,
      )
      const rowH = Math.max(8, maxLines * 4 + 3.4)

      return { dateLines, typeLines, diagLines, assessLines, rowH }
    })

    let remaining = [...preparedExamRows]
    let chunkIndex = 0

    while (remaining.length > 0) {
      const chromeH = sectionHeaderH + 3.2 + hHeaderH + 3.2
      if (cursorY + chromeH + remaining[0].rowH > bottomLimit) {
        startNewPage()
      }

      const availableForRows = Math.max(remaining[0].rowH, bottomLimit - cursorY - chromeH)
      let fitCount = 0
      let usedH = 0
      for (const r of remaining) {
        if (usedH + r.rowH <= availableForRows || fitCount === 0) {
          usedH += r.rowH
          fitCount += 1
        } else {
          break
        }
      }

      const chunk = remaining.slice(0, fitCount)
      remaining = remaining.slice(fitCount)

      const chunkRowsH = chunk.reduce((acc, r) => acc + r.rowH, 0)
      const bodyHeight = 3.2 + hHeaderH + chunkRowsH + 3.2
      const title =
        chunkIndex === 0
          ? 'Medical History (All Examinations)'
          : 'Medical History (All Examinations — Continued)'
      const bodyY = drawSectionCard(title, iconHistory, bodyHeight)

      const tableX = marginX + innerPadX
      const tableY = bodyY + 3.2

      doc.setDrawColor(...cardBorder)
      doc.setLineWidth(0.25)
      doc.roundedRect(tableX, tableY, tableW, hHeaderH + chunkRowsH, 1.3, 1.3, 'S')

      doc.setFillColor(...tableHeaderGreen)
      doc.roundedRect(tableX, tableY, tableW, hHeaderH, 1.3, 1.3, 'F')
      doc.rect(tableX, tableY + hHeaderH - 1.5, tableW, 1.5, 'F')

      const cols = ['Date', 'Checkup Type', 'Diagnosis', 'Assessment']
      let cx = tableX
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.1)
      doc.setTextColor(255, 255, 255)
      cols.forEach((col, cIdx) => {
        doc.text(col, cx + 2.5, tableY + 4.7)
        cx += mColWidths[cIdx]
      })

      let rY = tableY + hHeaderH
      chunk.forEach((row, rIdx) => {
        const c1 = tableX
        const c2 = c1 + mColWidths[0]
        const c3 = c2 + mColWidths[1]
        const c4 = c3 + mColWidths[2]

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8.8)
        doc.setTextColor(...inkDark)
        doc.text(row.dateLines, c1 + 2.5, rY + 4.5)
        doc.text(row.typeLines, c2 + 2.5, rY + 4.5)
        doc.text(row.diagLines, c3 + 2.5, rY + 4.5)
        doc.text(row.assessLines, c4 + 2.5, rY + 4.5)

        doc.setDrawColor(...innerLine)
        doc.setLineWidth(0.22)
        doc.line(c2, tableY + hHeaderH, c2, rY + row.rowH)
        doc.line(c3, tableY + hHeaderH, c3, rY + row.rowH)
        doc.line(c4, tableY + hHeaderH, c4, rY + row.rowH)

        if (rIdx < chunk.length - 1) {
          doc.line(tableX, rY + row.rowH, tableX + tableW, rY + row.rowH)
        }
        rY += row.rowH
      })

      chunkIndex += 1
    }
  }

  // =========================================================================
  // 9. HISTORICAL MEASUREMENTS (All available historical measurement records)
  // =========================================================================
  const measurementExams = allExamsSorted.filter((ex) => {
    const m = ex.measurements
    if (!m) return false
    return Boolean(
      (typeof m.weightKg === 'number' && Number.isFinite(m.weightKg) && m.weightKg > 0) ||
        m.temperatureC?.trim() ||
        m.heartRateBpm?.trim() ||
        m.respiratoryRateBpm?.trim(),
    )
  })

  if (measurementExams.length >= 2) {
    const innerPadX = 4.5
    const tableW = contentWidth - innerPadX * 2
    const hmColWidths = [
      tableW * 0.17,
      tableW * 0.25,
      tableW * 0.14,
      tableW * 0.14,
      tableW * 0.14,
      tableW * 0.16,
    ]
    const hmHeaderH = 7

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.7)

    const preparedMeasRows = measurementExams.map((ex) => {
      const m = ex.measurements!
      const dateStr = formatDisplayDate(ex.scheduledDate) || ex.id
      const typeLines = doc.splitTextToSize(ex.examType || 'Checkup', hmColWidths[1] - 4) as string[]
      const weightStr =
        typeof m.weightKg === 'number' && Number.isFinite(m.weightKg) && m.weightKg > 0
          ? formatWeightKg(m.weightKg)
          : '—'
      const tempStr = m.temperatureC?.trim() ? formatUnit(m.temperatureC, '°C') : '—'
      const hrStr = m.heartRateBpm?.trim() ? formatUnit(m.heartRateBpm, 'bpm') : '—'
      const rrStr = m.respiratoryRateBpm?.trim()
        ? formatUnit(m.respiratoryRateBpm, 'bpm')
        : '—'

      const rowH = Math.max(7.6, typeLines.length * 4 + 3.2)
      return { dateStr, typeLines, weightStr, tempStr, hrStr, rrStr, rowH }
    })

    let remaining = [...preparedMeasRows]
    let chunkIndex = 0

    while (remaining.length > 0) {
      const chromeH = sectionHeaderH + 3.2 + hmHeaderH + 3.2
      if (cursorY + chromeH + remaining[0].rowH > bottomLimit) {
        startNewPage()
      }

      const availableForRows = Math.max(remaining[0].rowH, bottomLimit - cursorY - chromeH)
      let fitCount = 0
      let usedH = 0
      for (const r of remaining) {
        if (usedH + r.rowH <= availableForRows || fitCount === 0) {
          usedH += r.rowH
          fitCount += 1
        } else {
          break
        }
      }

      const chunk = remaining.slice(0, fitCount)
      remaining = remaining.slice(fitCount)

      const chunkRowsH = chunk.reduce((acc, r) => acc + r.rowH, 0)
      const bodyHeight = 3.2 + hmHeaderH + chunkRowsH + 3.2
      const title =
        chunkIndex === 0
          ? 'Historical Measurements'
          : 'Historical Measurements (Continued)'
      const bodyY = drawSectionCard(title, iconMeasurements, bodyHeight)

      const tableX = marginX + innerPadX
      const tableY = bodyY + 3.2

      doc.setDrawColor(...cardBorder)
      doc.setLineWidth(0.25)
      doc.roundedRect(tableX, tableY, tableW, hmHeaderH + chunkRowsH, 1.3, 1.3, 'S')

      doc.setFillColor(...tableHeaderGreen)
      doc.roundedRect(tableX, tableY, tableW, hmHeaderH, 1.3, 1.3, 'F')
      doc.rect(tableX, tableY + hmHeaderH - 1.5, tableW, 1.5, 'F')

      const cols = ['Date', 'Checkup Type', 'Weight', 'Temp', 'Heart Rate', 'Resp. Rate']
      let cx = tableX
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8.7)
      doc.setTextColor(255, 255, 255)
      cols.forEach((col, cIdx) => {
        if (cIdx <= 1) {
          doc.text(col, cx + 2.5, tableY + 4.7)
        } else {
          doc.text(col, cx + hmColWidths[cIdx] / 2, tableY + 4.7, { align: 'center' })
        }
        cx += hmColWidths[cIdx]
      })

      let rY = tableY + hmHeaderH
      chunk.forEach((row, rIdx) => {
        const c1 = tableX
        const c2 = c1 + hmColWidths[0]
        const c3 = c2 + hmColWidths[1]
        const c4 = c3 + hmColWidths[2]
        const c5 = c4 + hmColWidths[3]
        const c6 = c5 + hmColWidths[4]

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8.6)
        doc.setTextColor(...inkDark)
        doc.text(row.dateStr, c1 + 2.5, rY + 4.6)
        doc.text(row.typeLines, c2 + 2.5, rY + 4.6)
        doc.text(row.weightStr, c3 + hmColWidths[2] / 2, rY + 4.6, { align: 'center' })
        doc.text(row.tempStr, c4 + hmColWidths[3] / 2, rY + 4.6, { align: 'center' })
        doc.text(row.hrStr, c5 + hmColWidths[4] / 2, rY + 4.6, { align: 'center' })
        doc.text(row.rrStr, c6 + hmColWidths[5] / 2, rY + 4.6, { align: 'center' })

        doc.setDrawColor(...innerLine)
        doc.setLineWidth(0.22)
        ;[c2, c3, c4, c5, c6].forEach((dx) => {
          doc.line(dx, tableY + hmHeaderH, dx, rY + row.rowH)
        })

        if (rIdx < chunk.length - 1) {
          doc.line(tableX, rY + row.rowH, tableX + tableW, rY + row.rowH)
        }
        rY += row.rowH
      })

      chunkIndex += 1
    }
  }

  // =========================================================================
  // 10. SUMMARY (Dynamic overview computed from actual saved data)
  // =========================================================================
  const summaryBullets: Array<{ label: string; value: string }> = []
  summaryBullets.push({
    label: 'Total Examinations:',
    value: `${allExamsSorted.length}`,
  })

  const conditionParts: string[] = [animal.status]
  if (diagnosis?.trim()) {
    conditionParts.push(`(${diagnosis.trim()})`)
  }
  summaryBullets.push({
    label: 'Current Condition:',
    value: conditionParts.join(' '),
  })

  if (
    weightSummary.earliestWeight !== undefined &&
    weightSummary.latestWeight !== undefined
  ) {
    if (weightSummary.rows.length >= 2) {
      const startW = weightSummary.earliestWeight
      const endW = weightSummary.latestWeight
      const delta = endW - startW
      const sign = delta > 0 ? '+' : delta < 0 ? '-' : ''
      const deltaStr = `${sign}${Number(Math.abs(delta).toFixed(3))} kg`
      const pctStr =
        startW > 0
          ? `, ${delta > 0 ? '+' : delta < 0 ? '-' : ''}${Math.abs((delta / startW) * 100).toFixed(1)}% from initial`
          : ''
      summaryBullets.push({
        label: 'Weight Progress:',
        value: `${formatWeightKg(startW)} -> ${formatWeightKg(endW)} (${deltaStr}${pctStr})`,
      })
    } else {
      summaryBullets.push({
        label: 'Weight Record:',
        value: `${formatWeightKg(weightSummary.latestWeight)} (${weightSummary.rows[0]?.dateLabel || ''})`,
      })
    }
  }

  if (treatmentHistoryEntries.length > 0) {
    const updatesCount = treatmentHistoryEntries.filter((e) => !e.changesMade.startsWith('Initial')).length
    const totalCount = treatmentHistoryEntries.length
    const suffix =
      updatesCount > 0
        ? ` (${totalCount - updatesCount} initial ${totalCount - updatesCount === 1 ? 'plan' : 'plans'}, ${updatesCount} ${updatesCount === 1 ? 'update' : 'updates'})`
        : ' (initial prescribed plan)'
    summaryBullets.push({
      label: 'Treatment Plan Updates:',
      value: `${totalCount} ${totalCount === 1 ? 'entry' : 'entries'}${suffix}`,
    })
  } else {
    summaryBullets.push({
      label: 'Treatment Plan Updates:',
      value: 'No treatment plans recorded.',
    })
  }

  if (measurementExams.length > 0) {
    summaryBullets.push({
      label: 'Measurement Records:',
      value: `${measurementExams.length} examination ${measurementExams.length === 1 ? 'record' : 'records'} with vitals/measurements`,
    })
  }

  const bulletLineMaxW = contentWidth - 18
  const measuredBullets = summaryBullets.map((b) => {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.4)
    const labelW = doc.getTextWidth(`${b.label} `)

    doc.setFont('helvetica', 'normal')
    const firstLineSpace = Math.max(24, bulletLineMaxW - labelW)
    const firstPass = doc.splitTextToSize(b.value, firstLineSpace) as string[]
    const firstLineText = firstPass[0] || ''
    const restText = b.value.slice(firstLineText.length).trim()
    const restLines = restText
      ? (doc.splitTextToSize(restText, bulletLineMaxW) as string[])
      : []

    const lineCount = 1 + restLines.length
    return {
      ...b,
      labelW,
      firstLineText,
      restLines,
      height: Math.max(5.8, lineCount * 4.4 + 1.4),
    }
  })

  const summaryBodyH =
    3.5 + measuredBullets.reduce((acc, b) => acc + b.height, 0) + 3
  const summaryBodyY = drawSectionCard('Summary', iconSummary, summaryBodyH)

  let bY = summaryBodyY + 4
  measuredBullets.forEach((b) => {
    doc.setFillColor(...darkForest)
    doc.circle(marginX + 6.5, bY + 2.3, 0.85, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.4)
    doc.setTextColor(...inkDark)
    doc.text(b.label, marginX + 10, bY + 3.4)

    doc.setFont('helvetica', 'normal')
    doc.text(b.firstLineText, marginX + 10 + b.labelW, bY + 3.4)
    if (b.restLines.length > 0) {
      doc.text(b.restLines, marginX + 10, bY + 3.4 + 4.4)
    }

    bY += b.height
  })

  // =========================================================================
  // 11. FOOTER ON EVERY PAGE (Timestamp + Vet Signature on Page 1 + Page X of Y)
  // =========================================================================
  const downloadTimeLabel = formatDownloadedTimestamp(new Date())
  const pageCount = doc.getNumberOfPages()

  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i)

    // Smooth green decorative footer wave at bottom edge
    doc.addImage(footerWavePng, 'PNG', 0, pageHeight - 11, pageWidth, 11)

    const footerTextY = pageHeight - 17

    // Left generated / date downloaded block
    doc.setDrawColor(...inkMuted)
    doc.setLineWidth(0.28)
    doc.line(marginX, footerTextY - 3.6, marginX + 66, footerTextY - 3.6)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.2)
    doc.setTextColor(...inkDark)
    doc.text('Generated from FERONIA Veterinary Portal', marginX, footerTextY)
    doc.text(`Date Downloaded: ${downloadTimeLabel}`, marginX, footerTextY + 4)

    // Attending Veterinarian signature block on Page 1
    if (i === 1) {
      const sigW = 58
      const sigRightX = pageWidth - marginX - 28
      const sigLeftX = sigRightX - sigW
      doc.setDrawColor(...inkMuted)
      doc.setLineWidth(0.28)
      doc.line(sigLeftX, footerTextY - 3.6, sigRightX, footerTextY - 3.6)

      if (examination.performedBy?.trim()) {
        doc.setFont('times', 'bolditalic')
        doc.setFontSize(9.4)
        doc.setTextColor(...inkDark)
        doc.text(examination.performedBy.trim(), sigLeftX + sigW / 2, footerTextY + 0.2, {
          align: 'center',
        })
      }

      doc.setFont('times', 'italic')
      doc.setFontSize(8.8)
      doc.setTextColor(...inkMuted)
      doc.text('Attending Veterinarian', sigLeftX + sigW / 2, footerTextY + 4.2, {
        align: 'center',
      })
    }

    // Dark-green rounded "Page X of Y" badge on bottom-right above wave
    const pageLabel = `Page ${i} of ${pageCount}`
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.4)
    const badgeTextW = doc.getTextWidth(pageLabel)
    const pillW = Math.max(22, badgeTextW + 7)
    const pillH = 5.6
    const pillX = pageWidth - marginX - pillW
    const pillY = pageHeight - 15.8

    doc.setFillColor(...darkForest)
    doc.roundedRect(pillX, pillY, pillW, pillH, 1.3, 1.3, 'F')
    doc.setTextColor(255, 255, 255)
    doc.text(pageLabel, pillX + pillW / 2, pillY + 3.9, { align: 'center' })
  }

  const safeDate = examination.scheduledDate || 'record'
  doc.save(`FERONIA-${animal.id}-Medical-Record-${safeDate}.pdf`)
}
