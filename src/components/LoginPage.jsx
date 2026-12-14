import React, { useState } from 'react'
import Icon from './Icon'
import { signInWithSupabase, signUpWithSupabase } from '../saasStore'

export default function LoginPage({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [workspaceName, setWorkspaceName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Please enter both email and password.')
      return
    }
    setError('')
    setInfo('')
    setLoading(true)

    const result =
      mode === 'signup'
        ? await signUpWithSupabase(email, password, workspaceName)
        : await signInWithSupabase(email, password)

    setLoading(false)

    if (result.error) {
      setError(result.error)
      return
    }
    if (result.confirmationRequired) {
      setInfo(result.message)
      setMode('login')
      return
    }
    if (result.user) {
      onLogin(result.user)
    }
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
          <h1>{mode === 'signup' ? 'Create your workspace' : 'Sign in to your account'}</h1>
          <p>
            {mode === 'signup'
              ? 'Sign up to provision a new Supabase-backed billing workspace.'
              : 'Access your workspace, client records, and PDF invoices.'}
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <label className="login-field">
              <span>Business / Workspace name</span>
              <div className="login-input-wrap">
                <Icon name="building" size={16} />
                <input
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="e.g. Greenleaf Nursery"
                />
              </div>
            </label>
          )}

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
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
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
          {info && <p className="email-sent-banner">{info}</p>}

          <button type="submit" className="login-submit" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'signup' ? 'Create account & workspace' : 'Sign in to workspace'}
            <Icon name="arrowRight" size={16} />
          </button>
        </form>

        <p className="login-hint" style={{ marginTop: 18 }}>
          {mode === 'login' ? (
            <>
              New to Invoice Generator?{' '}
              <button
                type="button"
                className="inv-link"
                onClick={() => {
                  setMode('signup')
                  setError('')
                }}
              >
                Create workspace
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                className="inv-link"
                onClick={() => {
                  setMode('login')
                  setError('')
                }}
              >
                Sign in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  )
}
