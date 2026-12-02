import { Component } from 'react'
import { Button } from 'react-bootstrap'
import i18n from '@/i18n'
import { isChunkLoadError, reloadForNewVersion } from '@/routes/lazyPage'

/**
 * Catches render errors so the user never gets a blank white page.
 * Pass `resetKey` (e.g. the pathname) to clear the error after navigating away.
 */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // a new deploy removed the chunk this page needs → load the latest version
    if (isChunkLoadError(error)) reloadForNewVersion()
    console.error('[ErrorBoundary]', error, info?.componentStack)
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    const t = i18n.t.bind(i18n)
    const isUpdate = isChunkLoadError(error)
    return (
      <div className={`error-screen ${this.props.fullPage ? 'full' : ''}`}>
        <div className="error-card">
          <span className={`error-icon ${isUpdate ? 'update' : ''}`}>
            <i className={`bi ${isUpdate ? 'bi-arrow-repeat' : 'bi-exclamation-triangle'}`} />
          </span>
          <h2>{isUpdate ? t('errors.newVersionTitle') : t('errors.pageCrashTitle')}</h2>
          <p>{isUpdate ? t('errors.newVersionText') : t('errors.pageCrashText')}</p>
          <div className="d-flex flex-wrap gap-2 justify-content-center">
            <Button onClick={() => window.location.reload()}>
              <i className="bi bi-arrow-clockwise me-1" />
              {t('errors.reload')}
            </Button>
            <Button variant="light" onClick={() => window.location.assign('/dashboard')}>
              {t('notFound.back')}
            </Button>
          </div>
        </div>
      </div>
    )
  }
}
