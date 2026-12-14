import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function SuperAdminGate({ children }) {
  const [state, setState] = useState('checking')
  useEffect(() => {
    if (!supabase) { setState('unconfigured'); return undefined }
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { setState('unauthenticated'); return }
      const { data, error } = await supabase.from('platform_admins').select('user_id').eq('user_id', user.id).maybeSingle()
      setState(!error && data ? 'authorized' : 'forbidden')
    })
  }, [])
  if (state === 'checking') return <div className="auth-loading">Checking admin access…</div>
  if (state === 'authorized') return children
  return <div className="admin-denied"><div><strong>Super Admin access required</strong><p>Your account is not registered as a platform administrator.</p><small>Add your Supabase user ID to the <code>platform_admins</code> table, then reload.</small></div></div>
}
