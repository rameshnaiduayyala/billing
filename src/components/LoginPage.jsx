import React, { useState } from 'react'
import Icon from './Icon'

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !password) {
      setError('Please enter both email and password.')
      return
    }
    if (trimmedEmail !== 'techrammy@gmail.com' || password !== '123456') {
      setError('Invalid email or password.')
      return
    }
    setError('')
    onLogin({ email: trimmedEmail, name: 'Admin' })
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
          <h1>Sign in to your account</h1>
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

          <button type="submit" className="login-submit">
            Sign in to workspace
            <Icon name="arrowRight" size={16} />
          </button>
        </form>
      </div>
    </div>
  )
}
