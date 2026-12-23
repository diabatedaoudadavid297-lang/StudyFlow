import { useEffect, useId, useRef, useState } from 'react'
import {
  Binary,
  Calculator,
  CheckCircle2,
  Flame,
  RotateCcw,
  Timer,
  Trophy,
  X,
  XCircle,
  Zap,
} from 'lucide-react'
import {
  computePointsForCorrectAnswer,
  DEFI_DURATION_SECONDS,
  DEFI_MODES,
  generateQuestion,
  readAllBestScores,
  saveBestScore,
} from '../lib/defiExpress'

export default function DefiExpressModal({ open, onClose, onBestScoreChange }) {
  const dialogRef = useRef(null)
  const inputRef = useRef(null)
  const feedbackTimerRef = useRef(null)
  const titleId = useId()

  const [phase, setPhase] = useState('select') // 'select' | 'playing' | 'finished'
  const [mode, setMode] = useState('calc')
  const [timeLeft, setTimeLeft] = useState(DEFI_DURATION_SECONDS)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [maxStreak, setMaxStreak] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [totalAnswered, setTotalAnswered] = useState(0)
  const [question, setQuestion] = useState(() => generateQuestion('calc', 0))
  const [answerInput, setAnswerInput] = useState('')
  const [feedback, setFeedback] = useState(null) // { ok, text }
  const [bestScores, setBestScores] = useState(() => readAllBestScores())
  const [isNewRecord, setIsNewRecord] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      setBestScores(readAllBestScores())
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    if (!open || phase !== 'playing') return undefined

    const intervalId = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => window.clearInterval(intervalId)
  }, [open, phase])

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      const previousBest = bestScores[mode] || 0
      const updatedBest = saveBestScore(mode, score)
      setIsNewRecord(score > previousBest && score > 0)
      setBestScores((prev) => ({ ...prev, [mode]: updatedBest }))
      if (onBestScoreChange) {
        onBestScoreChange({ ...bestScores, [mode]: updatedBest })
      }
      setPhase('finished')
    }
  }, [phase, timeLeft, mode, score, bestScores, onBestScoreChange])

  useEffect(() => {
    if (phase === 'playing' && inputRef.current) {
      inputRef.current.focus()
    }
  }, [phase, question])

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current)
      }
    }
  }, [])

  function clearFeedbackSoon() {
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current)
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null)
    }, 900)
  }

  function startGame(selectedMode) {
    setMode(selectedMode)
    setScore(0)
    setStreak(0)
    setMaxStreak(0)
    setCorrectCount(0)
    setTotalAnswered(0)
    setAnswerInput('')
    setFeedback(null)
    setIsNewRecord(false)
    setTimeLeft(DEFI_DURATION_SECONDS)
    setQuestion(generateQuestion(selectedMode, 0))
    setPhase('playing')
  }

  function resetToSelect() {
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current)
    }
    setPhase('select')
    setFeedback(null)
    setAnswerInput('')
    setBestScores(readAllBestScores())
  }

  function handleClose() {
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current)
    }
    setPhase('select')
    setFeedback(null)
    setAnswerInput('')
    if (onClose) onClose()
  }

  function handleSubmitAnswer(event) {
    event.preventDefault()
    if (phase !== 'playing' || answerInput.trim() === '') return

    const numericAnswer = Number(answerInput.trim())
    if (Number.isNaN(numericAnswer)) return

    const isCorrect = numericAnswer === question.answer
    setTotalAnswered((prev) => prev + 1)

    let nextCorrectCount = correctCount
    if (isCorrect) {
      const nextStreak = streak + 1
      nextCorrectCount = correctCount + 1
      const { total, bonus } = computePointsForCorrectAnswer(nextStreak)
      setScore((prev) => prev + total)
      setStreak(nextStreak)
      setMaxStreak((prev) => Math.max(prev, nextStreak))
      setCorrectCount(nextCorrectCount)
      setFeedback({
        ok: true,
        text: bonus > 0 ? `+${total} pts (bonus série +${bonus})` : `+${total} pts`,
      })
    } else {
      setStreak(0)
      setFeedback({
        ok: false,
        text: `Raté — réponse : ${question.answer}`,
      })
    }

    clearFeedbackSoon()
    setAnswerInput('')
    setQuestion(generateQuestion(mode, nextCorrectCount))
  }

  const progressPct = Math.max(0, Math.min(100, (timeLeft / DEFI_DURATION_SECONDS) * 100))
  const modeInfo = DEFI_MODES.find((item) => item.id === mode) || DEFI_MODES[0]
  const accuracy = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="modal"
      onClose={handleClose}
    >
      <div className="modal-box max-w-md rounded-2xl border border-base-300 bg-base-100 p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Zap className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h1 id={titleId} className="text-lg font-bold leading-tight tracking-tight">
                Défi Express
              </h1>
              <p className="text-xs text-base-content/60">Pause rapide de 45 secondes</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer"
            className="btn btn-ghost btn-sm btn-square text-base-content/55 hover:text-base-content"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {phase === 'select' && (
          <div className="space-y-3">
            <p className="text-sm text-base-content/70">
              Choisissez un défi pour vous aérer l'esprit entre deux sessions de révision.
            </p>

            <div className="grid grid-cols-1 gap-3 pt-1">
              {DEFI_MODES.map((item) => {
                const Icon = item.id === 'calc' ? Calculator : Binary
                const best = bestScores[item.id] || 0
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => startGame(item.id)}
                    className="surface-card surface-card-hover flex items-start gap-3.5 p-4 text-left"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-base-content">{item.label}</span>
                        {best > 0 && (
                          <span className="badge badge-ghost badge-xs gap-1 font-mono tabular-nums">
                            <Trophy className="h-2.5 w-2.5" strokeWidth={2} aria-hidden="true" />
                            {best}
                          </span>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-base-content/65">
                        {item.description}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {phase === 'playing' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
              <span
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono tabular-nums',
                  timeLeft <= 10
                    ? 'bg-error/12 text-error'
                    : 'bg-base-200 text-base-content',
                ].join(' ')}
              >
                <Timer className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                {timeLeft} s
              </span>

              <div className="flex items-center gap-2">
                {streak >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-warning/15 px-2 py-1 text-warning font-mono tabular-nums">
                    <Flame className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    x{streak}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1 font-mono tabular-nums text-primary">
                  Score : {score}
                </span>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-base-200">
              <div
                className={[
                  'h-full rounded-full transition-[width] duration-1000 ease-linear',
                  timeLeft <= 10 ? 'bg-error' : 'bg-primary',
                ].join(' ')}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="rounded-2xl border border-base-300 bg-base-200/70 px-6 py-7 text-center">
              <p className="mb-1.5 text-xs font-medium text-base-content/55">{question.hint}</p>
              <p
                className={[
                  'font-mono font-bold tracking-wider tabular-nums text-base-content',
                  mode === 'binary' ? 'text-4xl tracking-[0.2em]' : 'text-4xl',
                ].join(' ')}
              >
                {question.prompt}
              </p>
            </div>

            <div className="min-h-6 text-center text-xs font-semibold">
              {feedback && (
                <span
                  className={[
                    'inline-flex items-center gap-1.5',
                    feedback.ok ? 'text-success' : 'text-error',
                  ].join(' ')}
                >
                  {feedback.ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  )}
                  {feedback.text}
                </span>
              )}
            </div>

            <form onSubmit={handleSubmitAnswer} className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="number"
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="send"
                value={answerInput}
                onChange={(event) => setAnswerInput(event.target.value)}
                placeholder="Votre réponse"
                aria-label="Votre réponse"
                className="input input-bordered flex-1 bg-base-100 text-center font-mono text-lg tabular-nums"
              />
              <button type="submit" className="btn btn-primary px-5">
                Valider
              </button>
            </form>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={resetToSelect}
                className="btn btn-ghost btn-xs text-base-content/60"
              >
                Arrêter et changer de mode
              </button>
            </div>
          </div>
        )}

        {phase === 'finished' && (
          <div className="space-y-5 text-center">
            <div className="space-y-2">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Trophy className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h2 className="text-xl font-bold tracking-tight text-base-content">
                Temps écoulé
              </h2>
              <p className="text-xs text-base-content/60">{modeInfo.label}</p>
              {isNewRecord && (
                <span className="badge badge-success badge-soft badge-sm font-semibold">
                  Nouveau record
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-base-300 bg-base-200/70 p-3">
                <p className="text-[11px] font-medium text-base-content/60">Score</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-primary">
                  {score}
                </p>
              </div>
              <div className="rounded-xl border border-base-300 bg-base-200/70 p-3">
                <p className="text-[11px] font-medium text-base-content/60">Record</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-base-content">
                  {bestScores[mode] || 0}
                </p>
              </div>
              <div className="rounded-xl border border-base-300 bg-base-200/70 p-3">
                <p className="text-[11px] font-medium text-base-content/60">Précision</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-base-content">
                  {accuracy}%
                </p>
              </div>
            </div>

            <p className="text-xs text-base-content/65">
              {correctCount} bonne{correctCount > 1 ? 's' : ''} réponse
              {correctCount > 1 ? 's' : ''} sur {totalAnswered} — meilleure série : {maxStreak}.
            </p>

            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button type="button" onClick={resetToSelect} className="btn btn-ghost btn-sm">
                Changer de mode
              </button>
              <button
                type="button"
                onClick={() => startGame(mode)}
                className="btn btn-primary btn-sm gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                <span>Rejouer</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}
