import { ReactNode } from 'react'
import Sidebar from './Sidebar'
import Header from './Header'
import styles from '../styles/Layout.module.css'

interface LayoutProps {
  children: ReactNode
  currentPage: string
  onNavigate: (page: string) => void
}

function Layout({ children, currentPage, onNavigate }: LayoutProps) {
  return (
    <div className={styles.container}>
      <Sidebar currentPage={currentPage} onNavigate={onNavigate} />
      <div className={styles.mainContent}>
        <Header />
        <div className={styles.pageContent}>{children}</div>
      </div>
    </div>
  )
}

export default Layout
