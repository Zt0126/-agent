import { Component } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info.componentStack)
  }

  handleRetry = () => {
    this.setState({ error: null })
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-8">
          <div className="mx-auto max-w-md text-center">
            <div className="mx-auto mb-6 grid size-16 place-items-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
              <AlertTriangle size={32} />
            </div>
            <h1 className="text-xl font-black text-slate-950">页面出错了</h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              请尝试刷新页面。如果问题持续出现，可以清除浏览器缓存后重试。
            </p>
            {this.props.showDetails !== false && (
              <pre className="mt-4 max-h-32 overflow-auto rounded-lg bg-slate-100 p-3 text-left text-xs text-slate-500">
                {this.state.error.message}
              </pre>
            )}
            <button
              onClick={this.handleRetry}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950"
            >
              <RefreshCw size={16} />
              重试
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
