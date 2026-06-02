import React from 'react'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0a0f1e] flex items-center 
        justify-center p-6">
          <div className="bg-[#111827] border border-[#1e2d45] 
          rounded-2xl p-10 max-w-md w-full text-center">
            <div className="text-5xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold text-[#f1f5f9] mb-2">
              Something went wrong
            </h2>
            <p className="text-[#94a3b8] text-sm mb-6">
              An unexpected error occurred. Please refresh the page 
              or go back to the dashboard.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 bg-[#00d4a8] text-[#0a0f1e] 
                font-bold rounded-xl text-sm hover:bg-[#00c896] 
                transition-colors"
              >
                Refresh Page
              </button>
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null })
                  window.location.href = '/dashboard'
                }}
                className="px-5 py-2.5 bg-[#1a2234] border 
                border-[#1e2d45] text-[#94a3b8] rounded-xl text-sm 
                hover:border-[#00d4a8] hover:text-[#00d4a8] 
                transition-colors"
              >
                Go to Dashboard
              </button>
            </div>
            {import.meta.env.DEV && this.state.error && (
              <details className="mt-6 text-left">
                <summary className="text-xs text-[#475569] 
                cursor-pointer">Error details (dev only)</summary>
                <pre className="text-xs text-[#ff4757] mt-2 
                overflow-auto bg-[#0a0f1e] p-3 rounded-lg">
                  {this.state.error.toString()}
                </pre>
              </details>
            )}
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default ErrorBoundary
