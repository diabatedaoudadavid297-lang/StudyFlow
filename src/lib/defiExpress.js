export const DEFI_DURATION_SECONDS = 45

export const DEFI_MODES = [
  {
    id: 'calc',
    label: 'Calcul mental',
    description: 'Additions, soustractions et multiplications progressives.',
  },
  {
    id: 'binary',
    label: 'Binaire -> Décimal',
    description: 'Convertissez un nombre binaire (0 à 31) en décimal.',
  },
]

const BEST_SCORE_KEYS = {
  calc: 'studyflow-defi-best-calc',
  binary: 'studyflow-defi-best-binary',
}

function randomInt(min, max, rng = Math.random) {
  return Math.floor(rng() * (max - min + 1)) + min
}

export function generateCalculQuestion(answeredCorrectly = 0, rng = Math.random) {
  const level = answeredCorrectly < 4 ? 1 : answeredCorrectly < 9 ? 2 : 3

  if (level === 1) {
    const isAdd = rng() < 0.6
    if (isAdd) {
      const a = randomInt(2, 19, rng)
      const b = randomInt(2, 19, rng)
      return { prompt: `${a} + ${b}`, answer: a + b, hint: 'Calcul mental' }
    }
    const a = randomInt(8, 25, rng)
    const b = randomInt(2, Math.min(15, a - 1), rng)
    return { prompt: `${a} - ${b}`, answer: a - b, hint: 'Calcul mental' }
  }

  if (level === 2) {
    const pick = rng()
    if (pick < 0.35) {
      const a = randomInt(12, 49, rng)
      const b = randomInt(8, 39, rng)
      return { prompt: `${a} + ${b}`, answer: a + b, hint: 'Calcul mental' }
    }
    if (pick < 0.65) {
      const a = randomInt(20, 70, rng)
      const b = randomInt(7, Math.min(35, a - 2), rng)
      return { prompt: `${a} - ${b}`, answer: a - b, hint: 'Calcul mental' }
    }
    const a = randomInt(2, 9, rng)
    const b = randomInt(3, 9, rng)
    return { prompt: `${a} × ${b}`, answer: a * b, hint: 'Calcul mental' }
  }

  const pick = rng()
  if (pick < 0.3) {
    const a = randomInt(25, 89, rng)
    const b = randomInt(15, 69, rng)
    return { prompt: `${a} + ${b}`, answer: a + b, hint: 'Calcul mental' }
  }
  if (pick < 0.55) {
    const a = randomInt(40, 120, rng)
    const b = randomInt(14, Math.min(55, a - 5), rng)
    return { prompt: `${a} - ${b}`, answer: a - b, hint: 'Calcul mental' }
  }
  const a = randomInt(4, 12, rng)
  const b = randomInt(4, 12, rng)
  return { prompt: `${a} × ${b}`, answer: a * b, hint: 'Calcul mental' }
}

export function generateBinaryQuestion(rng = Math.random) {
  const value = randomInt(0, 31, rng)
  return {
    prompt: value.toString(2).padStart(5, '0'),
    answer: value,
    hint: 'Base 2 -> Base 10 (0 à 31)',
  }
}

export function generateQuestion(mode, answeredCorrectly = 0, rng = Math.random) {
  if (mode === 'binary') {
    return generateBinaryQuestion(rng)
  }
  return generateCalculQuestion(answeredCorrectly, rng)
}

export function computePointsForCorrectAnswer(nextStreak) {
  const base = 10
  const bonus = nextStreak >= 3 ? Math.min(15, (nextStreak - 2) * 5) : 0
  return { base, bonus, total: base + bonus }
}

export function readBestScore(mode) {
  if (typeof window === 'undefined') return 0
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEYS[mode])
    const num = Number(raw)
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0
  } catch {
    return 0
  }
}

export function saveBestScore(mode, score) {
  const cleanScore = Math.max(0, Math.floor(Number(score) || 0))
  const current = readBestScore(mode)
  if (cleanScore <= current) return current
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BEST_SCORE_KEYS[mode], String(cleanScore))
    } catch {
      // Ignore storage write errors
    }
  }
  return cleanScore
}

export function readAllBestScores() {
  return {
    calc: readBestScore('calc'),
    binary: readBestScore('binary'),
  }
}
