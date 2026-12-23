import Container from '@/components/ui/Container'
import styles from './Faq.module.css'

const faqs = [
  {
    q: 'What is ParkShare?',
    a: 'ParkShare is a parking marketplace that connects drivers who need parking with hosts and commercial operators who have available spaces.',
  },
  {
    q: 'Which cities is ParkShare available in?',
    a: 'We are starting with selected localities in Patna, Bihar, India, and plan to expand across Bihar and then India.',
  },
  {
    q: 'How do I list my parking space?',
    a: 'Create a host account, complete host onboarding with identity and ownership details, then create a listing with photos, location, pricing, and availability.',
  },
  {
    q: 'How do entry and exit verification work?',
    a: 'After a booking is confirmed, the customer receives an entry code. The host or operator verifies it in the app when the vehicle arrives. A separate exit code is verified when the vehicle leaves.',
  },
  {
    q: 'How much does ParkShare charge?',
    a: 'ParkShare earns a commission on completed bookings. The commission percentage is shown transparently in the booking summary and host earnings view.',
  },
  {
    q: 'Is my address shown publicly?',
    a: 'No. Before a booking is confirmed, customers see only an approximate location. The exact access address is disclosed only after confirmation.',
  },
  {
    q: 'What if a booking is cancelled?',
    a: 'Cancellation and refund rules are set out in our Cancellation and Refund Policy. Refund status is visible in the customer booking history.',
  },
  {
    q: 'Can businesses manage multiple slots?',
    a: 'Yes. Commercial operators get a separate dashboard for facilities, multiple slots, staff accounts, and revenue reporting.',
  },
]

export default function FaqPage() {
  return (
    <Container>
      <div className={styles.page}>
        <h1 className={styles.title}>Frequently asked questions</h1>
        {faqs.map((item) => (
          <details key={item.q} className={styles.item}>
            <summary className={styles.question}>{item.q}</summary>
            <p className={styles.answer}>{item.a}</p>
          </details>
        ))}
      </div>
    </Container>
  )
}