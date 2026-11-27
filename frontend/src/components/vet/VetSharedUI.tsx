import { useState } from 'react'
import { DatabaseZap } from 'lucide-react'
import type {
  AnimalStatus,
  AttentionPriority,
  ExamStatus,
  MedicalCaseStatus,
} from '../../types/veterinary'

export function AnimalAvatar({
  src,
  name,
  size = 'md',
}: {
  src?: string
  name: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const [failed, setFailed] = useState(false)

  const sizeClasses =
    size === 'sm'
      ? 'w-10 h-10 rounded-xl text-xs'
      : size === 'lg'
        ? 'w-14 h-14 rounded-2xl text-base'
        : 'w-12 h-12 rounded-xl text-sm'

  if (failed || !src) {
    return (
      <div
        className={`${sizeClasses} bg-stone-100 border border-stone-200/80 flex items-center justify-center text-stone-600 font-sora font-bold shrink-0`}
      >
        {name.slice(0, 2).toUpperCase()}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className={`${sizeClasses} object-cover border border-stone-200/80 shrink-0 bg-stone-100`}
    />
  )
}

const priorityStyles: Record<AttentionPriority, { pill: string; dot: string }> = {
  High: {
    pill: 'bg-rose-50 text-rose-700 border-rose-200/70',
    dot: 'bg-rose-500',
  },
  Medium: {
    pill: 'bg-amber-50 text-amber-800 border-amber-200/70',
    dot: 'bg-amber-500',
  },
  Normal: {
    pill: 'bg-stone-100 text-stone-700 border-stone-200/80',
    dot: 'bg-stone-500',
  },
}

export function PriorityBadge({ priority }: { priority: AttentionPriority }) {
  const style = priorityStyles[priority]
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${style.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      {priority}
    </span>
  )
}

const animalStatusStyles: Record<AnimalStatus, { badge: string; dot: string }> = {
  Healthy: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/60',
    dot: 'bg-emerald-600',
  },
  Injured: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/60',
    dot: 'bg-rose-600',
  },
  'Under Observation': {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/60',
    dot: 'bg-amber-600',
  },
  'Under Treatment': {
    badge: 'bg-sky-50 text-sky-800 border-sky-200/60',
    dot: 'bg-sky-600',
  },
  Quarantine: {
    badge: 'bg-violet-50 text-violet-800 border-violet-200/60',
    dot: 'bg-violet-600',
  },
}

export function AnimalStatusBadge({ status }: { status: AnimalStatus }) {
  const style = animalStatusStyles[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${style.badge}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  )
}

const examStatusStyles: Record<ExamStatus, string> = {
  Scheduled: 'bg-white text-stone-600 border-stone-200',
  'In Progress': 'bg-sky-50 text-sky-700 border-sky-200/80',
  Completed: 'bg-emerald-100/80 text-green-950 border-emerald-200/80',
  Cancelled: 'bg-stone-100 text-stone-400 border-stone-200',
}

export function ExamStatusBadge({ status }: { status: ExamStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${examStatusStyles[status]}`}
    >
      {status}
    </span>
  )
}

const caseStatusStyles: Record<MedicalCaseStatus, string> = {
  Open: 'bg-rose-50 text-rose-700 border-rose-200/70',
  'Under Treatment': 'bg-sky-50 text-sky-700 border-sky-200/70',
  Monitoring: 'bg-amber-50 text-amber-800 border-amber-200/70',
  Cleared: 'bg-emerald-50 text-emerald-800 border-emerald-200/70',
  Closed: 'bg-stone-100 text-stone-600 border-stone-200',
}

export function MedicalCaseStatusBadge({ status }: { status: MedicalCaseStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${caseStatusStyles[status]}`}
    >
      {status}
    </span>
  )
}

export function FallbackDataNotice({
  dataSource,
  missingEndpoints,
}: {
  dataSource: 'api' | 'fallback'
  missingEndpoints: string[]
}) {
  if (dataSource === 'api') return null

  return (
    <div
      role="status"
      className="mt-4 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-stone-100/90 border border-stone-200/80 text-xs text-stone-600"
    >
      <div className="flex items-center gap-2">
        <DatabaseZap className="w-3.5 h-3.5 text-amber-700 shrink-0" />
        <span>
          <strong className="font-semibold text-stone-800">Local Clinical Fallback Active:</strong>{' '}
          Using FERONIA animal registry with in-session fallback clinical data because backend
          endpoints ({missingEndpoints.join(', ')}) are not yet implemented.
        </span>
      </div>
    </div>
  )
}
