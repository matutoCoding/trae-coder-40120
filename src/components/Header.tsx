import { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import styles from '../styles/Header.module.css'

function Header() {
  const [currentTime, setCurrentTime] = useState(dayjs())

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(dayjs())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <h1 className={styles.title}>私人影院管理系统</h1>
      </div>
      <div className={styles.right}>
        <div className={styles.timeInfo}>
          <span className={styles.date}>{currentTime.format('YYYY年MM月DD日 dddd')}</span>
          <span className={styles.time}>{currentTime.format('HH:mm:ss')}</span>
        </div>
        <div className={styles.userInfo}>
          <div className={styles.avatar}>管</div>
          <span className={styles.username}>管理员</span>
        </div>
      </div>
    </header>
  )
}

export default Header
