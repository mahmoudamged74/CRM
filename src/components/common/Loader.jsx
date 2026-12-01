import { Spinner } from 'react-bootstrap'

export default function Loader({ className = 'py-5' }) {
  return (
    <div className={`d-flex justify-content-center ${className}`}>
      <Spinner animation="border" variant="primary" size="sm" />
    </div>
  )
}
