import { useMemo, useState } from 'react'
import { X, Info } from 'lucide-react'
import { useVetData } from '../../context/VetDataContext'
import type {
  AttentionPriority,
  ExamStatus,
  ExamType,
  ExaminationRecord,
  FindingStatus,
} from '../../types/veterinary'

interface NewExaminationModalProps {
  isOpen: boolean
  initialAnimalId?: string | null
  initialCaseId?: string | null
  existingExamination?: ExaminationRecord | null
  onClose: () => void
  onCreated?: (examId: string) => void
}

export default function NewExaminationModal(props: NewExaminationModalProps) {
  if (!props.isOpen) return null
  return (
    <NewExaminationDialog
      key={`${props.existingExamination?.id ?? 'new'}-${props.initialAnimalId ?? 'default'}-${props.initialCaseId ?? 'none'}`}
      initialAnimalId={props.initialAnimalId}
      initialCaseId={props.initialCaseId}
      existingExamination={props.existingExamination}
      onClose={props.onClose}
      onCreated={props.onCreated}
    />
  )
}

function NewExaminationDialog({
  initialAnimalId,
  initialCaseId,
  existingExamination,
  onClose,
  onCreated,
}: Omit<NewExaminationModalProps, 'isOpen'>) {
  const { data, todayISO, createExamination, updateExamination } = useVetData()

  const activeAnimals = useMemo(
    () => (data?.animals ?? []).filter((a) => !a.archived),
    [data],
  )

  const [animalId, setAnimalId] = useState(
    () => existingExamination?.animalId || initialAnimalId || activeAnimals[0]?.id || '',
  )
  const [caseMode, setCaseMode] = useState<'routine' | 'existing' | 'new'>(() =>
    existingExamination?.caseId || initialCaseId ? 'existing' : 'routine',
  )
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    () => existingExamination?.caseId || initialCaseId || '',
  )
  const [reportedConcern, setReportedConcern] = useState('')
  const [priority, setPriority] = useState<AttentionPriority>('Medium')
  const [examType, setExamType] = useState<ExamType>(() =>
    existingExamination?.examType ||
    (initialCaseId ? 'Follow-up Examination' : 'Routine Checkup'),
  )
  const [scheduledDate, setScheduledDate] = useState(
    () => existingExamination?.scheduledDate || todayISO,
  )
  const [scheduledTime, setScheduledTime] = useState(
    () => existingExamination?.scheduledTime || '09:00 AM',
  )
  const [status, setStatus] = useState<ExamStatus>(() =>
    existingExamination ? 'Completed' : 'In Progress',
  )
  const [findingStatus, setFindingStatus] = useState<FindingStatus>(
    () => existingExamination?.findingStatus || 'Healthy / Stable',
  )
  const [vitals, setVitals] = useState(() => existingExamination?.vitals || '')
  const [clinicalNotes, setClinicalNotes] = useState(
    () => existingExamination?.clinicalNotes || '',
  )
  const [formError, setFormError] = useState<string | null>(null)

  const openCasesForAnimal = useMemo(() => {
    if (!data || !animalId) return []
    return data.medicalCases.filter(
      (c) => c.animalId === animalId && c.status !== 'Cleared' && c.status !== 'Closed',
    )
  }, [data, animalId])

  const effectiveCaseId =
    selectedCaseId && openCasesForAnimal.some((c) => c.id === selectedCaseId)
      ? selectedCaseId
      : openCasesForAnimal[0]?.id || ''

  if (!data) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (existingExamination) {
      updateExamination(existingExamination.id, {
        status,
        findingStatus: status === 'Completed' || status === 'In Progress' ? findingStatus : undefined,
        vitals: vitals.trim() || undefined,
        clinicalNotes: clinicalNotes.trim() || undefined,
      })
      onClose()
      return
    }

    if (!animalId) {
      setFormError('Please select an animal from the Animal Management registry.')
      return
    }

    if (caseMode === 'existing' && !effectiveCaseId) {
      setFormError('Please select an active medical case or switch to Routine / New Case.')
      return
    }

    const res = createExamination({
      animalId,
      caseId: caseMode === 'existing' ? effectiveCaseId : null,
      openNewCase: caseMode === 'new',
      reportedConcern: caseMode === 'new' ? reportedConcern : undefined,
      priority: caseMode === 'new' ? priority : undefined,
      examType,
      scheduledDate,
      scheduledTime,
      status,
      findingStatus: status === 'Completed' || status === 'In Progress' ? findingStatus : undefined,
      vitals,
      clinicalNotes,
    })

    if (!res.ok) {
      setFormError(res.error || 'Could not save examination.')
      return
    }

    if (res.examId && onCreated) {
      onCreated(res.examId)
    }
    onClose()
  }

  const targetAnimal = activeAnimals.find((a) => a.id === animalId)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-xl bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h2 className="font-sora text-lg font-bold text-stone-900">
              {existingExamination ? 'Clinical Examination' : 'New Veterinary Examination'}
            </h2>
            <p className="text-xs text-stone-500">
              {existingExamination && targetAnimal
                ? `${existingExamination.examType} · ${targetAnimal.id} ${targetAnimal.name} (${targetAnimal.species})`
                : 'Schedule or record a clinical examination for an existing FERONIA animal.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
            aria-label="Close examination modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {!existingExamination && (
            <>
              <div>
                <label
                  htmlFor="exam-animal"
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                >
                  Animal *
                </label>
                <select
                  id="exam-animal"
                  value={animalId}
                  onChange={(e) => {
                    setAnimalId(e.target.value)
                    setSelectedCaseId('')
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                >
                  {activeAnimals.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.id} · {a.name} ({a.species}) — {a.status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Clinical Case Link
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCaseMode('routine')}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-colors ${
                      caseMode === 'routine'
                        ? 'bg-green-900 text-white border-green-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Routine / No Case
                  </button>
                  <button
                    type="button"
                    disabled={openCasesForAnimal.length === 0}
                    onClick={() => setCaseMode('existing')}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                      caseMode === 'existing'
                        ? 'bg-green-900 text-white border-green-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Existing Case ({openCasesForAnimal.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCaseMode('new')}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-colors ${
                      caseMode === 'new'
                        ? 'bg-green-900 text-white border-green-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Open New Case
                  </button>
                </div>
              </div>

              {caseMode === 'existing' && openCasesForAnimal.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Select Active Medical Case *
                  </label>
                  <select
                    value={effectiveCaseId}
                    onChange={(e) => setSelectedCaseId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    {openCasesForAnimal.map((mc) => (
                      <option key={mc.id} value={mc.id}>
                        {mc.id} · {mc.reportedConcern} ({mc.priority})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {caseMode === 'new' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1">
                      Reported Concern *
                    </label>
                    <input
                      type="text"
                      required
                      value={reportedConcern}
                      onChange={(e) => setReportedConcern(e.target.value)}
                      placeholder="e.g. Reduced appetite, limping"
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm focus:outline-none focus:border-green-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1">
                      Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as AttentionPriority)}
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm focus:outline-none focus:border-green-900"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Normal">Normal</option>
                    </select>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Examination Type
              </label>
              <select
                disabled={Boolean(existingExamination)}
                value={examType}
                onChange={(e) => setExamType(e.target.value as ExamType)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white disabled:bg-stone-50 focus:outline-none focus:border-green-900"
              >
                <option value="Routine Checkup">Routine Checkup</option>
                <option value="Regular Checkup">Regular Checkup</option>
                <option value="Periodic Health Assessment">Periodic Health Assessment</option>
                <option value="Follow-up Examination">Follow-up Examination</option>
                <option value="Treatment Reassessment">Treatment Reassessment</option>
                <option value="Emergency Assessment">Emergency Assessment</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Examination Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ExamStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          {!existingExamination && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Scheduled Date
                </label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Scheduled Time
                </label>
                <input
                  type="text"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  placeholder="e.g. 09:00 AM"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                />
              </div>
            </div>
          )}

          {(status === 'Completed' || status === 'In Progress') && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Clinical Finding
                  </label>
                  <select
                    value={findingStatus}
                    onChange={(e) => setFindingStatus(e.target.value as FindingStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    <option value="Healthy / Stable">Healthy / Stable</option>
                    <option value="Observation Needed">Observation Needed</option>
                    <option value="Requires Treatment">Requires Treatment</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Vitals (Optional)
                  </label>
                  <input
                    type="text"
                    value={vitals}
                    onChange={(e) => setVitals(e.target.value)}
                    placeholder="e.g. Weight 3.4 kg · Temp 38.5°C"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              {findingStatus === 'Healthy / Stable' && (
                <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-3 py-2 text-xs text-green-950">
                  <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    Healthy or stable animals do not automatically require prescriptions.
                  </span>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Clinical Notes
            </label>
            <textarea
              rows={2}
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Observations, physical exam notes, or assessment summary..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
            />
          </div>

          {formError && <p className="text-xs font-medium text-rose-600">{formError}</p>}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-green-900 text-white text-sm font-semibold hover:bg-green-950"
            >
              {existingExamination ? 'Save Examination' : 'Create Examination'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
