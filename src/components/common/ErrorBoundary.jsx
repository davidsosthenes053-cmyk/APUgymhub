import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // Log for your own debugging; users never see this.
    console.error('App crashed:', error, info)
  }

  handleReload = () => {
    // Clear the error and reload fresh
    window.location.reload()
  }

  handleHome = () => {
    window.location.href = '/'
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={wrapper}>
          <div style={card}>
            <div style={{ fontSize: 44, marginBottom: 12 }}>⚠️</div>
            <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 8px', color: '#1a1a1d' }}>
              Something went wrong
            </h1>
            <p style={{ color: '#7a7a82', fontSize: 14, lineHeight: 1.6, margin: '0 0 24px' }}>
              The app hit an unexpected error. This is on our end — your data is safe.
              Try refreshing the page, and if it keeps happening, let the gym team know
              through the Help &amp; Feedback section.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button onClick={this.handleReload} style={primaryBtn}>Refresh</button>
              <button onClick={this.handleHome} style={ghostBtn}>Go to Home</button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

const wrapper = {
  minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: 24, background: '#faf9f7',
}
const card = {
  background: '#fff', borderRadius: 20, padding: '40px 32px', maxWidth: 420, width: '100%',
  textAlign: 'center', boxShadow: '0 8px 40px rgba(0,0,0,0.08)',
}
const primaryBtn = {
  padding: '12px 26px', background: '#ff5a1f', color: '#fff', border: 'none',
  borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer',
}
const ghostBtn = {
  padding: '12px 26px', background: '#fff', color: '#1a1a1d', border: '1.5px solid #e0e0e0',
  borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer',
}