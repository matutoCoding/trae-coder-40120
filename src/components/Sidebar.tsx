import styles from '../styles/Sidebar.module.css'

interface SidebarProps {
  currentPage: string
  onNavigate: (page: string) => void
}

interface MenuItem {
  key: string
  label: string
  icon: string
}

const menuItems: MenuItem[] = [
  { key: 'dashboard', label: '首页概览', icon: '📊' },
  { key: 'schedule', label: '包间排期', icon: '📅' },
  { key: 'assign', label: '自动分配', icon: '🎯' },
  { key: 'queue', label: '并行叫号', icon: '🔔' },
  { key: 'balance', label: '负载均衡', icon: '⚖️' },
  { key: 'movies', label: '片源点播', icon: '🎬' },
]

function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <span className={styles.logoIcon}>🎦</span>
        <span className={styles.logoText}>私人影院</span>
      </div>
      <nav className={styles.menu}>
        {menuItems.map((item) => (
          <button
            key={item.key}
            className={`${styles.menuItem} ${
              currentPage === item.key ? styles.active : ''
            }`}
            onClick={() => onNavigate(item.key)}
          >
            <span className={styles.menuIcon}>{item.icon}</span>
            <span className={styles.menuLabel}>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className={styles.footer}>
        <div className={styles.footerText}>v1.0.0</div>
      </div>
    </aside>
  )
}

export default Sidebar
