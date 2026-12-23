import { HTMLAttributes } from 'react'
import styles from './Container.module.css'

interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  narrow?: boolean
}

export default function Container({ narrow = false, className, children, ...props }: ContainerProps) {
  return (
    <div className={`${styles.container} ${narrow ? styles.narrow : ''} ${className ?? ''}`} {...props}>
      {children}
    </div>
  )
}