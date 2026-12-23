import Container from '@/components/ui/Container'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div style={{ padding: 'var(--space-12) 0' }}>
      <Container narrow>{children}</Container>
    </div>
  )
}