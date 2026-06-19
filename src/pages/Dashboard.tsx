import { useCinemaStore } from '../store/cinemaStore'
import dayjs from 'dayjs'
import styles from '../styles/Dashboard.module.css'

function Dashboard() {
  const { rooms, orders, frontDesks, movies } = useCinemaStore()

  const idleRooms = rooms.filter((r) => r.status === 'idle').length
  const occupiedRooms = rooms.filter((r) => r.status === 'occupied').length
  const cleaningRooms = rooms.filter((r) => r.status === 'cleaning').length
  const maintenanceRooms = rooms.filter((r) => r.status === 'maintenance').length

  const queuedOrders = orders.filter((o) => o.status === 'queued').length
  const playingOrders = orders.filter((o) => o.status === 'playing').length
  const todayOrders = orders.filter((o) =>
    dayjs(o.createdAt).isSame(dayjs(), 'day')
  ).length

  const activeFrontDesks = frontDesks.filter((d) => d.status === 'active').length
  const totalServedToday = frontDesks.reduce((sum, d) => sum + d.servedToday, 0)

  const stats = [
    { label: '空闲包间', value: idleRooms, total: rooms.length, color: '#10b981', icon: '🟢' },
    { label: '使用中', value: occupiedRooms, total: rooms.length, color: '#f59e0b', icon: '🟡' },
    { label: '清洁中', value: cleaningRooms, total: rooms.length, color: '#3b82f6', icon: '🔵' },
    { label: '维护中', value: maintenanceRooms, total: rooms.length, color: '#6b7280', icon: '⚪' },
  ]

  const orderStats = [
    { label: '排队中', value: queuedOrders, color: '#ef4444', icon: '📋' },
    { label: '观影中', value: playingOrders, color: '#10b981', icon: '🎬' },
    { label: '今日订单', value: todayOrders, color: '#6366f1', icon: '📦' },
    { label: '今日服务', value: totalServedToday, color: '#f59e0b', icon: '⭐' },
  ]

  return (
    <div className={styles.dashboard}>
      <h2 className={styles.pageTitle}>首页概览</h2>

      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>包间状态</h3>
        <div className={styles.cardGrid}>
          {stats.map((stat) => (
            <div key={stat.label} className={styles.statCard}>
              <div className={styles.statIcon}>{stat.icon}</div>
              <div className={styles.statContent}>
                <div className={styles.statValue}>
                  <span style={{ color: stat.color }}>{stat.value}</span>
                  <span className={styles.statTotal}> / {stat.total}</span>
                </div>
                <div className={styles.statLabel}>{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>运营数据</h3>
        <div className={styles.cardGrid}>
          {orderStats.map((stat) => (
            <div key={stat.label} className={styles.statCard}>
              <div className={styles.statIcon}>{stat.icon}</div>
              <div className={styles.statContent}>
                <div className={styles.statValue} style={{ color: stat.color }}>
                  {stat.value}
                </div>
                <div className={styles.statLabel}>{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className={styles.twoColumn}>
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>包间列表</h3>
          <div className={styles.roomList}>
            {rooms.map((room) => (
              <div key={room.id} className={styles.roomItem}>
                <div className={styles.roomName}>{room.name}</div>
                <div className={styles.roomInfo}>
                  <span className={styles.roomCapacity}>{room.capacity}人</span>
                  <span
                    className={`${styles.roomStatus} ${styles[room.status]}`}
                  >
                    {room.status === 'idle'
                      ? '空闲'
                      : room.status === 'occupied'
                      ? '使用中'
                      : room.status === 'cleaning'
                      ? '清洁中'
                      : '维护中'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>前台状态</h3>
          <div className={styles.frontDeskList}>
            {frontDesks.map((desk) => (
              <div key={desk.id} className={styles.frontDeskItem}>
                <div className={styles.deskHeader}>
                  <span className={styles.deskName}>{desk.name}</span>
                  <span
                    className={`${styles.deskStatus} ${
                      desk.status === 'active' ? styles.active : styles.inactive
                    }`}
                  >
                    {desk.status === 'active' ? '在岗' : '离岗'}
                  </span>
                </div>
                <div className={styles.deskStats}>
                  <span>今日服务: {desk.servedToday}</span>
                  <span>
                    {desk.currentOrderId ? '服务中' : '空闲'}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className={styles.frontDeskSummary}>
            <span>在岗前台: {activeFrontDesks} 个</span>
          </div>
        </section>
      </div>

      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>最近订单</h3>
        <div className={styles.orderTable}>
          <table>
            <thead>
              <tr>
                <th>订单号</th>
                <th>顾客</th>
                <th>人数</th>
                <th>时长</th>
                <th>状态</th>
                <th>包间</th>
                <th>前台</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(-6).reverse().map((order) => {
                const room = rooms.find((r) => r.id === order.roomId)
                const desk = frontDesks.find((d) => d.id === order.frontDeskId)
                return (
                  <tr key={order.id}>
                    <td>{order.orderNo}</td>
                    <td>{order.customerName}</td>
                    <td>{order.peopleCount}人</td>
                    <td>{order.duration}分钟</td>
                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          styles[order.status]
                        }`}
                      >
                        {order.status === 'queued'
                          ? '排队中'
                          : order.status === 'assigned'
                          ? '已分配'
                          : order.status === 'playing'
                          ? '观影中'
                          : order.status === 'completed'
                          ? '已完成'
                          : '已取消'}
                      </span>
                    </td>
                    <td>{room?.name || '-'}</td>
                    <td>{desk?.name || '-'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default Dashboard
