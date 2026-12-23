import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { clearCache } from '../lib/cache'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function getAuthErrorMessage(error) {
  const message = (error?.message || '').toLowerCase()
  const code = (error?.code || '').toLowerCase()

  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
    return 'Email ou mot de passe incorrect.'
  }
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return "Votre adresse email n'est pas encore confirmée. Vérifiez votre boîte de réception avant de vous connecter."
  }
  if (code === 'user_already_exists' || message.includes('user already registered')) {
    return 'Un compte existe déjà avec cette adresse email.'
  }
  if (code === 'weak_password' || message.includes('password should be at least')) {
    return 'Le mot de passe doit contenir au moins 6 caractères.'
  }
  if (code === 'invalid_email' || message.includes('unable to validate email')) {
    return 'Adresse email invalide.'
  }
  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    message.includes('rate limit') ||
    message.includes('for security purposes')
  ) {
    return 'Trop de tentatives. Veuillez patienter quelques instants avant de réessayer.'
  }
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Impossible de contacter le serveur. Vérifiez votre connexion internet.'
  }

  return "Une erreur est survenue lors de l'authentification. Veuillez réessayer."
}

async function loadEtudiantProfile(userId) {
  const { data, error } = await supabase
    .from('etudiants')
    .select('id, nom')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.error('Erreur lors du chargement du profil étudiant :', error.message)
    return null
  }
  return data
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const activeRequestRef = useRef(0)
  const lastUserIdRef = useRef(null)

  const syncProfile = useCallback(async (nextUser) => {
    const requestId = ++activeRequestRef.current
    if (!nextUser) {
      setProfile(null)
      return
    }
    const data = await loadEtudiantProfile(nextUser.id)
    if (requestId === activeRequestRef.current) {
      setProfile(data)
    }
  }, [])

  useEffect(() => {
    let mounted = true

    async function initSession() {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (!mounted) return
        if (error) {
          console.error('Erreur lors de la lecture de la session :', error.message)
          setUser(null)
          setProfile(null)
          return
        }
        const initialUser = data.session?.user ?? null
        lastUserIdRef.current = initialUser?.id ?? null
        setUser(initialUser)
        setLoading(false)
        syncProfile(initialUser)
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    initSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      const nextUser = nextSession?.user ?? null
      const nextUserId = nextUser?.id ?? null
      if (lastUserIdRef.current !== null && lastUserIdRef.current !== nextUserId) {
        clearCache()
      }
      lastUserIdRef.current = nextUserId
      setUser(nextUser)
      // Evite d'attendre une requete DB directement dans le callback onAuthStateChange.
      setTimeout(() => {
        if (mounted) {
          syncProfile(nextUser)
        }
      }, 0)
    })

    return () => {
      mounted = false
      activeRequestRef.current += 1
      subscription.unsubscribe()
    }
  }, [syncProfile])

  const signUp = useCallback(async (nom, email, password) => {
    const cleanNom = nom.trim()
    const cleanEmail = email.trim()
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { nom: cleanNom },
      },
    })

    if (error) {
      return { data: null, error, needsEmailConfirmation: false }
    }

    const needsEmailConfirmation = Boolean(data.user && !data.session)
    return { data, error: null, needsEmailConfirmation }
  }, [])

  const signIn = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    return { data, error }
  }, [])

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (!error) {
      clearCache()
      setUser(null)
      setProfile(null)
    }
    return { error }
  }, [])

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      signUp,
      signIn,
      signOut,
    }),
    [user, profile, loading, signUp, signIn, signOut]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth doit être utilisé à l’intérieur de AuthProvider.')
  }
  return context
}
