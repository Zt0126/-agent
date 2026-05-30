import Spinner from './Spinner'

export default function PageLoader({ className = 'min-h-[60vh]' }) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <Spinner />
    </div>
  )
}
