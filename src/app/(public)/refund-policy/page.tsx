import Container from '@/components/ui/Container'
import styles from '@/styles/legal.module.css'

export default function RefundPolicyPage() {
  return (
    <Container>
      <div className={styles.page}>
        <h1 className={styles.title}>Cancellation and Refund Policy</h1>
        <p className={styles.draft}>
          DRAFT — This page is a placeholder. Final cancellation windows, charges,
          and refund timelines must be decided with business and legal input.
        </p>
        <h2 className={styles.heading}>1. Customer cancellations</h2>
        <p className={styles.body}>
          Cancellation before the booking start time may be eligible for a refund
          depending on the cancellation window. The default window is configured in
          platform settings; the final policy will state the exact hours and charges.
        </p>
        <h2 className={styles.heading}>2. Host cancellations</h2>
        <p className={styles.body}>
          If a host cancels a confirmed booking, the customer will be notified and
          the refund handling will be described here.
        </p>
        <h2 className={styles.heading}>3. Refund status</h2>
        <p className={styles.body}>
          Refund status is visible in the customer booking history. Payment gateway
          timelines apply once real payments are enabled.
        </p>
        <h2 className={styles.heading}>4. Disputes</h2>
        <p className={styles.body}>
          Damage, overstay, and payment disputes go through the platform dispute
          process. Resolution rules require legal review.
        </p>
        <p className={styles.note}>
          Items requiring professional review: exact cancellation windows and
          charges, refund timelines, payment-gateway terms, and consumer-protection
          requirements.
        </p>
      </div>
    </Container>
  )
}