import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { clearAllUserSessionState, setCacheUserId } from '../utils/cache'
import { resetAnalytics } from '../utils/analytics'

const AuthContext = createContext({
  user: null,
  session: null,
  loading: true,
  signUp: async () => {},
  signIn: async () => {},
  signOut: async () => {},
  resetPasswordForEmail: async () => {},
  updatePassword: async () => {},
  getToken: async () => null,
})

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data: { session: activeSession } }) => {
        setSession(activeSession)
        setUser(activeSession?.user ?? null)
        setCacheUserId(activeSession?.user?.id ?? null)
      })
      .catch((err) => {
        console.error('Error getting session on mount:', err)
      })
      .finally(() => {
        setLoading(false)
      })

    let subscription = null
    try {
      const authListener = supabase.auth.onAuthStateChange((_event, nextSession) => {
        setSession(nextSession)
        setUser(nextSession?.user ?? null)
        setCacheUserId(nextSession?.user?.id ?? null)
        setLoading(false)
      })
      subscription = authListener.data?.subscription
    } catch (err) {
      console.error('Error setting up auth state listener:', err)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false)
    }

    return () => {
      if (subscription) {
        subscription.unsubscribe()
      }
    }
  }, [])

  const signUp = async (email, password, username) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: username,
        },
      },
    })
    if (error) throw error
    return data
  }

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
    setCacheUserId(data?.user?.id ?? null)
    return data
  }

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } finally {
      clearAllUserSessionState()
      resetAnalytics()
      setSession(null)
      setUser(null)
    }
  }

  const resetPasswordForEmail = async (email) => {
    const redirectTo = `${window.location.origin}/reset-password`
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    })
    if (error) throw error
    return data
  }

  const updatePassword = async (newPassword) => {
    if (!newPassword || newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters long.')
    }
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    })
    if (error) throw error
    return data
  }

  const getToken = async () => {
    try {
      const { data: { session: activeSession } } = await supabase.auth.getSession()
      return activeSession?.access_token ?? null
    } catch (err) {
      console.error('Error in getToken:', err)
      return null
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        signUp,
        signIn,
        signOut,
        resetPasswordForEmail,
        updatePassword,
        getToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
