import React, { useEffect, useState } from 'react'
import Icon from './Icon'

export default function LoginPage({ onLogin, onSignUp, onResendConfirmation }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState('login')
  const [retryAfter, setRetryAfter] = useState(0)
  const [canResend, setCanResend] = useState(false)

  useEffect(() => {
    if (!retryAfter) return undefined
    const timer = window.setInterval(() => setRetryAfter((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [retryAfter])

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !password) {
      setError('Please enter both email and password.')
      return
    }
    setError('')
    setCanResend(false)
    const action = mode === 'signup' ? onSignUp : onLogin
    const { data, error: authError } = await action(trimmedEmail, password)
    if (authError) {
      if (authError.code === 'email_not_confirmed') {
        setCanResend(true)
        setError('Please confirm your email before signing in. Check your inbox and spam folder.')
      } else if (authError.code === 'over_email_send_rate_limit') {
        setRetryAfter(40)
        setError('For security, Supabase requires you to wait before requesting another email.')
      } else setError(authError.code === 'invalid_credentials' ? 'No matching account found. Choose “Create an account” below, or check your password.' : authError.message)
      return
    }
    if (mode === 'signup' && !data?.session) setError('Account created. Check your email to confirm your account, then sign in.')
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <span className="brand-mark">
            <Icon name="leaf" size={20} />
          </span>
          <div>
            <strong>Invoice Generator</strong>
            <small>Enterprise Billing Workspace</small>
          </div>
        </div>

        <div className="login-header">
          <h1>{mode === 'signup' ? 'Create your account' : 'Sign in to your account'}</h1>
          <p>Access invoice builder, client records, and PDF exports.</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <label className="login-field">
            <span>Work email</span>
            <div className="login-input-wrap">
              <Icon name="mail" size={16} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                autoComplete="email"
              />
            </div>
          </label>

          <label className="login-field">
            <span>Password</span>
            <div className="login-input-wrap">
              <Icon name="lock" size={16} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <Icon name={showPassword ? 'eyeOff' : 'eye'} size={16} />
              </button>
            </div>
          </label>

          {error && <p className="login-error">{error}</p>}
          {canResend && <button type="button" className="login-mode-toggle" onClick={async () => { const { error: resendError } = await onResendConfirmation(email.trim().toLowerCase()); setError(resendError ? resendError.message : 'Confirmation email sent. Check your inbox.') }}>{`Resend confirmation email`}</button>}

          <button type="submit" className="login-submit" disabled={retryAfter > 0}>
            {retryAfter > 0 ? `Try again in ${retryAfter}s` : mode === 'signup' ? 'Create workspace account' : 'Sign in to workspace'}
            <Icon name="arrowRight" size={16} />
          </button>
          <button type="button" className="login-mode-toggle" onClick={() => { setMode((current) => current === 'login' ? 'signup' : 'login'); setError('') }}>{mode === 'signup' ? 'Already have an account? Sign in' : 'New here? Create an account'}</button>
        </form>
      </div>
    </div>
  )
}
