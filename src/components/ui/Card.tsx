import { HTMLAttributes } from 'react'
import styles from './Card.module.css'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean
}

export default function Card({ padded = true, className, children, ...props }: CardProps) {
  return (
    <div
      className={`${styles.card} ${padded ? styles.padded : ''} ${className ?? ''}`}
      {...props}
    >
      {children}
    </div>
  )
}