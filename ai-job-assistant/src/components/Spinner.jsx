export default function Spinner({ size = 8, className = '' }) {
  const sizeClass = `size-${size}`
  const borderClass = size >= 6 ? 'border-4' : 'border-2'

  return (
    <div
      className={`${sizeClass} animate-spin rounded-full ${borderClass} border-blue-200 border-t-blue-600 ${className}`}
      role="status"
      aria-label="加载中"
    />
  )
}
