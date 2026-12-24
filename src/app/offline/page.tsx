
import Link from 'next/link'

export const metadata = {
  title: 'Offline — ParkShare',
}

export default function OfflinePage() {
  return (
    <div
      style={{
        padding: '3rem 1rem',
        maxWidth: '480px',
        margin: '0 auto',
        textAlign: 'center',
      }}
    >
      <h1 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>
        You are offline
      </h1>

      <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
        ParkShare needs a network connection to load parking listings and manage bookings.
        Check your connection and try again.
      </p>

      <Link
        href="/"
        style={{
          display: 'inline-block',
          padding: '0.5rem 1rem',
          background: 'var(--color-brand-600)',
          color: '#fff',
          borderRadius: '0.375rem',
          textDecoration: 'none',
        }}
      >
        Try again
      </Link>
    </div>
  )
}
