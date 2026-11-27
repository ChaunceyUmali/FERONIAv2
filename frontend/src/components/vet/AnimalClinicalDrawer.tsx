import { useState } from 'react'
import {
  X,
  Plus,
  Stethoscope,
  Pill,
  CalendarClock,
  CheckCircle2,
  ShieldCheck,
  FileText,
} from 'lucide-react'
import { useVetData } from '../../context/VetDataContext'
import type { AnimalStatus } from '../../types/veterinary'
import {
  AnimalAvatar,
  AnimalStatusBadge,
  ExamStatusBadge,
  MedicalCaseStatusBadge,
  PriorityBadge,
} from './VetSharedUI'

interface AnimalClinicalDrawerProps {
  animalId: string | null
  onClose: () => void
  onNewExamination: (animalId: string, caseId?: string | null) => void
}

export default function AnimalClinicalDrawer({
  animalId,
  onClose,
  onNewExamination,
}: AnimalClinicalDrawerProps) {
  const {
    data,
    getAnimalById,
    completeFollowUp,
    determineClinicalOutcome,
  } = useVetData()

  const [clearingCaseId, setClearingCaseId] = useState<string | null>(null)
  const [outcomeText, setOutcomeText] = useState('')
  const [nextAnimalStatus, setNextAnimalStatus] = useState<AnimalStatus>('Healthy')
  const [outcomeError, setOutcomeError] = useState<string | null>(null)

  if (!animalId || !data) return null
  const animal = getAnimalById(animalId)
  if (!animal) return null

  const cases = data.medicalCases.filter((c) => c.animalId === animal.id)
  const examinations = data.examinations.filter((e) => e.animalId === animal.id)
  const treatments = data.treatments.filter((t) => t.animalId === animal.id)
  const followUps = data.followUps.filter((f) => f.animalId === animal.id)

  const handleOutcomeSubmit = (caseId: string) => {
    const res = determineClinicalOutcome(caseId, outcomeText, 'Cleared', nextAnimalStatus)
    if (!res.ok) {
      setOutcomeError(res.error || 'Unable to save clinical outcome.')
      return
    }
    setClearingCaseId(null)
    setOutcomeText('')
    setOutcomeError(null)
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <aside
        aria-label={`${animal.name} clinical profile`}
        className="relative z-10 w-full max-w-xl bg-white h-full shadow-2xl border-l border-stone-200 flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <AnimalAvatar src={animal.image} name={animal.name} size="lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-sora text-lg font-extrabold text-stone-900 truncate">
                  {animal.id} {animal.name}
                </h2>
                <AnimalStatusBadge status={animal.status} />
              </div>
              <p className="text-xs text-stone-500 mt-0.5 truncate">
                {animal.species} · {animal.speciesType} · {animal.gender} ·{' '}
                {animal.enclosureId ? `Enclosure ${animal.enclosureId}` : 'No Enclosure Assigned'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 shrink-0"
            aria-label="Close clinical profile"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Clinical Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Action bar */}
          <div className="flex items-center justify-between gap-3 bg-emerald-50/60 border border-emerald-100 rounded-xl px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-green-950">Clinical Assessment</p>
              <p className="text-[11px] text-stone-600">
                Log a new routine, follow-up, or treatment reassessment examination.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNewExamination(animal.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-950 text-white text-xs font-semibold hover:bg-green-900 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              New Exam
            </button>
          </div>

          {/* Medical Cases (distinct from examinations; 1 case -> many examinations) */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-green-900" />
              <h3 className="font-sora text-sm font-bold text-stone-900">
                Medical Cases ({cases.length})
              </h3>
            </div>

            {cases.length === 0 ? (
              <p className="text-xs text-stone-500 bg-stone-50 rounded-xl p-3.5 border border-stone-200/60">
                No medical cases recorded for {animal.name}. Routine wellness examinations do not
                require an open medical case.
              </p>
            ) : (
              <div className="space-y-3">
                {cases.map((mc) => {
                  const linkedExams = examinations.filter((e) => e.caseId === mc.id)
                  const isActive = mc.status !== 'Cleared' && mc.status !== 'Closed'

                  return (
                    <div
                      key={mc.id}
                      className="rounded-xl border border-stone-200/80 p-4 bg-white space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-semibold text-stone-500">
                              {mc.id}
                            </span>
                            <PriorityBadge priority={mc.priority} />
                            <MedicalCaseStatusBadge status={mc.status} />
                          </div>
                          <p className="text-sm font-semibold text-stone-900 mt-1">
                            {mc.reportedConcern}
                          </p>
                        </div>
                      </div>

                      {mc.notes && <p className="text-xs text-stone-600">{mc.notes}</p>}

                      <div className="text-[11px] text-stone-500 flex flex-wrap gap-x-4 gap-y-1">
                        <span>Opened: {mc.openedAt}</span>
                        <span>Attending: {mc.attendingVet}</span>
                        <span>Linked Examinations: {linkedExams.length}</span>
                      </div>

                      {mc.clinicalOutcome && (
                        <div className="rounded-lg bg-emerald-50/70 border border-emerald-200/70 p-2.5 text-xs text-green-950">
                          <span className="font-semibold">Vet Outcome ({mc.clearedByVet}):</span>{' '}
                          {mc.clinicalOutcome}
                        </div>
                      )}

                      {isActive && (
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onNewExamination(animal.id, mc.id)}
                            className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200/80 text-xs font-semibold text-stone-800"
                          >
                            + Add Exam to Case
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setClearingCaseId(clearingCaseId === mc.id ? null : mc.id)
                              setOutcomeError(null)
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-green-950"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Determine Vet Outcome
                          </button>
                        </div>
                      )}

                      {clearingCaseId === mc.id && (
                        <div className="mt-2 p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5">
                          <p className="text-[11px] font-semibold text-stone-700">
                            Veterinarian Final Clearance ({data.currentVet.name})
                          </p>
                          <textarea
                            rows={2}
                            value={outcomeText}
                            onChange={(e) => setOutcomeText(e.target.value)}
                            placeholder="Document final clinical outcome and clearance notes..."
                            className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs focus:outline-none focus:border-green-900"
                          />
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <select
                              value={nextAnimalStatus}
                              onChange={(e) => setNextAnimalStatus(e.target.value as AnimalStatus)}
                              className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
                            >
                              <option value="Healthy">Set Animal: Healthy</option>
                              <option value="Under Observation">Set Animal: Under Observation</option>
                              <option value="Quarantine">Set Animal: Quarantine</option>
                            </select>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setClearingCaseId(null)}
                                className="px-2.5 py-1.5 rounded-lg text-xs text-stone-500 hover:bg-stone-200/60"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOutcomeSubmit(mc.id)}
                                className="px-3 py-1.5 rounded-lg bg-green-950 text-white text-xs font-semibold hover:bg-green-900"
                              >
                                Clear Case
                              </button>
                            </div>
                          </div>
                          {outcomeError && (
                            <p className="text-xs text-rose-600">{outcomeError}</p>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Examinations */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Stethoscope className="w-4 h-4 text-green-900" />
              <h3 className="font-sora text-sm font-bold text-stone-900">
                Examinations ({examinations.length})
              </h3>
            </div>

            {examinations.length === 0 ? (
              <p className="text-xs text-stone-500">No examinations recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {examinations.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-stone-200/80 p-3.5 bg-stone-50/50 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-stone-900">
                        {ex.examType}
                        {ex.caseId && (
                          <span className="ml-2 font-mono text-[11px] text-stone-500">
                            ({ex.caseId})
                          </span>
                        )}
                      </span>
                      <ExamStatusBadge status={ex.status} />
                    </div>
                    <p className="text-[11px] text-stone-500 tabular-nums">
                      {ex.scheduledDate} · {ex.scheduledTime} · {ex.performedBy}
                    </p>
                    {ex.vitals && (
                      <p className="text-xs text-stone-700 font-medium">{ex.vitals}</p>
                    )}
                    {ex.clinicalNotes && (
                      <p className="text-xs text-stone-600">{ex.clinicalNotes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Treatments (Prescription / Dispensing / Administration kept distinct) */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Pill className="w-4 h-4 text-green-900" />
              <h3 className="font-sora text-sm font-bold text-stone-900">
                Treatment Plans ({treatments.length})
              </h3>
            </div>

            {treatments.length === 0 ? (
              <p className="text-xs text-stone-500">
                No prescriptions or active treatments. Healthy animals do not require prescriptions.
              </p>
            ) : (
              <div className="space-y-2.5">
                {treatments.map((tr) => (
                  <div
                    key={tr.id}
                    className="rounded-xl border border-stone-200/80 p-3.5 bg-white space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-stone-900">
                        {tr.medicationName}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800">
                        {tr.status} · Day {tr.currentDay}/{tr.durationDays}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600">
                      {tr.dosage} · {tr.frequency} · {tr.route}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                      <div className="bg-stone-50 rounded-lg p-2">
                        <span className="text-stone-400 block">Prescribed</span>
                        <span className="font-medium text-stone-800">{tr.prescribedByVet}</span>
                      </div>
                      <div className="bg-stone-50 rounded-lg p-2">
                        <span className="text-stone-400 block">Dispensing</span>
                        <span className="font-medium text-stone-800">{tr.dispensingStatus}</span>
                      </div>
                      <div className="bg-stone-50 rounded-lg p-2">
                        <span className="text-stone-400 block">Administrations</span>
                        <span className="font-medium text-stone-800">
                          {tr.administrationLogs.length} dose(s) logged
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Follow-ups */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <CalendarClock className="w-4 h-4 text-green-900" />
              <h3 className="font-sora text-sm font-bold text-stone-900">
                Follow-ups ({followUps.length})
              </h3>
            </div>

            {followUps.length === 0 ? (
              <p className="text-xs text-stone-500">No follow-ups scheduled.</p>
            ) : (
              <div className="space-y-2">
                {followUps.map((fu) => (
                  <div
                    key={fu.id}
                    className="rounded-xl border border-stone-200/80 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-stone-900">{fu.reason}</p>
                      <p className="text-[11px] text-stone-500 tabular-nums">
                        Due {fu.dueDate} at {fu.dueTime} · Status: {fu.status}
                      </p>
                    </div>
                    {fu.status === 'Pending' ? (
                      <button
                        type="button"
                        onClick={() => completeFollowUp(fu.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-green-950 shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Complete
                      </button>
                    ) : (
                      <span className="text-[11px] font-medium text-emerald-700 shrink-0">
                        Completed
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  )
}
