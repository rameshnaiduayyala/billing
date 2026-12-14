import React, { useEffect, useState } from 'react'
import LoginPage from './LoginPage'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) return undefined
    let mounted = true
    supabase.auth.getSession().then(({ data }) => { if (mounted) { setSession(data.session); setLoading(false) } })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => { mounted = false; listener.subscription.unsubscribe() }
  }, [])

  if (!isSupabaseConfigured) return children
  if (loading) return <div className="auth-loading">Loading your workspace…</div>
  if (!session) return <LoginPage onLogin={(email, password) => supabase.auth.signInWithPassword({ email, password })} onSignUp={(email, password) => supabase.auth.signUp({ email, password })} onResendConfirmation={(email) => supabase.auth.resend({ type: 'signup', email })} />
  return <>{children}</>
}
