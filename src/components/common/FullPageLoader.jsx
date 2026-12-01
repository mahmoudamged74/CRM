import { Spinner } from 'react-bootstrap'
import { LogoMark } from './Logo'

export default function FullPageLoader() {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center gap-3" style={{ minHeight: '60vh' }}>
      <LogoMark size={44} />
      <Spinner animation="border" size="sm" variant="primary" />
    </div>
  )
}
