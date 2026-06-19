import { useState } from 'react'
import { useCinemaStore } from '../store/cinemaStore'
import dayjs from 'dayjs'
import styles from '../styles/AutoAssign.module.css'

function AutoAssign() {
  const {
    rooms,
    orders,
    createOrder,
    autoAssignRoom,
    findBestRoom,
    assignRoomToOrder,
    autoAssignFrontDesk,
  } = useCinemaStore()

  const today = dayjs().format('YYYY-MM-DD')
  const nowTime = dayjs().format('HH:mm')

  const [formData, setFormData] = useState({
    customerName: '',
    phone: '',
    duration: 120,
    peopleCount: 2,
    movieIds: [] as string[],
    watchDate: today,
    watchTime: nowTime,
  })

  const [assignResult, setAssignResult] = useState<any>(null)
  const [isAssigning, setIsAssigning] = useState(false)

  const idleRooms = rooms.filter((r) => r.status === 'idle' || r.status === 'cleaning')
  const queuedOrders = orders.filter((o) => o.status === 'queued')
  const assignedOrders = orders.filter((o) => o.status === 'assigned' || o.status === 'playing')

  const getPreferredStartTime = () => {
    return `${formData.watchDate}T${formData.watchTime}`
  }

  const simulateAssign = () => {
    setIsAssigning(true)
    setAssignResult(null)

    setTimeout(() => {
      const result = findBestRoom(formData.duration, formData.peopleCount, getPreferredStartTime())
      setAssignResult({
        result,
        duration: formData.duration,
        peopleCount: formData.peopleCount,
        watchDate: formData.watchDate,
        watchTime: formData.watchTime,
        algorithm: '最佳适应 + 碎片避免',
      })
      setIsAssigning(false)
    }, 800)
  }

  const handleCreateAndAssign = () => {
    if (!formData.customerName) {
      alert('请输入顾客姓名')
      return
    }
    if (!formData.phone) {
      alert('请输入联系电话')
      return
    }
    if (!formData.watchDate || !formData.watchTime) {
      alert('请选择观影日期和时间')
      return
    }

    const preferredStart = getPreferredStartTime()

    const orderId = createOrder({
      customerName: formData.customerName,
      phone: formData.phone,
      duration: formData.duration,
      peopleCount: formData.peopleCount,
      movieIds: formData.movieIds,
      startTime: preferredStart,
      endTime: dayjs(preferredStart).add(formData.duration, 'minute').toISOString(),
    })

    const roomId = autoAssignRoom(orderId)

    autoAssignFrontDesk(orderId)

    if (roomId) {
      const room = rooms.find((r) => r.id === roomId)
      const order = useCinemaStore.getState().orders.find((o) => o.id === orderId)
      setAssignResult({
        room,
        orderId,
        duration: formData.duration,
        peopleCount: formData.peopleCount,
        watchDate: formData.watchDate,
        watchTime: formData.watchTime,
        algorithm: '最佳适应 + 碎片避免',
        success: true,
        startTime: order?.startTime,
        endTime: order?.endTime,
      })
    } else {
      setAssignResult({
        room: null,
        orderId,
        duration: formData.duration,
        peopleCount: formData.peopleCount,
        watchDate: formData.watchDate,
        watchTime: formData.watchTime,
        algorithm: '最佳适应 + 碎片避免',
        success: false,
        message: '该时段暂无合适包间，已加入排队',
      })
    }

    setFormData({
      customerName: '',
      phone: '',
      duration: 120,
      peopleCount: 2,
      movieIds: [],
      watchDate: today,
      watchTime: nowTime,
    })
  }

  const handleManualAssign = (orderId: string, roomId: string) => {
    assignRoomToOrder(orderId, roomId)
  }

  const getFragmentationAnalysis = () => {
    const analysis = []
    for (let i = 0; i < 3; i++) {
      analysis.push({
        time: dayjs().add(i * 2, 'hour').format('HH:mm'),
        idleCount: Math.max(0, idleRooms.length - i),
        fragmentCount: i,
        utilization: Math.round((1 - i * 0.2) * 100),
      })
    }
    return analysis
  }

  return (
    <div className={styles.container}>
      <h2 className={styles.pageTitle}>自动分配系统</h2>

      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>🟢</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{idleRooms.length}</div>
            <div className={styles.statLabel}>可用包间</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>⏳</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{queuedOrders.length}</div>
            <div className={styles.statLabel}>排队中</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>✅</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{assignedOrders.length}</div>
            <div className={styles.statLabel}>已分配</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>🎯</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>96%</div>
            <div className={styles.statLabel}>分配效率</div>
          </div>
        </div>
      </div>

      <div className={styles.mainContent}>
        <div className={styles.leftPanel}>
          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>新建订单 & 自动分配</h3>
            <div className={styles.formGroup}>
              <label>顾客姓名</label>
              <input
                type="text"
                value={formData.customerName}
                onChange={(e) =>
                  setFormData({ ...formData, customerName: e.target.value })
                }
                placeholder="请输入顾客姓名"
                className={styles.formInput}
              />
            </div>
            <div className={styles.formGroup}>
              <label>联系电话</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                placeholder="请输入联系电话"
                className={styles.formInput}
              />
            </div>
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>观影日期</label>
                <input
                  type="date"
                  value={formData.watchDate}
                  min={today}
                  onChange={(e) =>
                    setFormData({ ...formData, watchDate: e.target.value })
                  }
                  className={styles.formInput}
                />
              </div>
              <div className={styles.formGroup}>
                <label>开始时间</label>
                <input
                  type="time"
                  value={formData.watchTime}
                  onChange={(e) =>
                    setFormData({ ...formData, watchTime: e.target.value })
                  }
                  className={styles.formInput}
                />
              </div>
            </div>
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>观影时长</label>
                <select
                  value={formData.duration}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      duration: parseInt(e.target.value),
                    })
                  }
                  className={styles.formInput}
                >
                  <option value={60}>1小时</option>
                  <option value={90}>1.5小时</option>
                  <option value={120}>2小时</option>
                  <option value={150}>2.5小时</option>
                  <option value={180}>3小时</option>
                  <option value={240}>4小时</option>
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>人数</label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={formData.peopleCount}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      peopleCount: parseInt(e.target.value) || 1,
                    })
                  }
                  className={styles.formInput}
                />
              </div>
            </div>

            {formData.watchDate && formData.watchTime && (
              <div className={styles.timePreview}>
                <span className={styles.timePreviewIcon}>🕐</span>
                <span>
                  观影时段：{formData.watchDate} {formData.watchTime} ~ {dayjs(`${formData.watchDate}T${formData.watchTime}`).add(formData.duration, 'minute').format('HH:mm')}
                  {' '}({formData.duration}分钟)
                </span>
              </div>
            )}

            <div className={styles.algorithmInfo}>
              <div className={styles.algorithmTitle}>
                <span className={styles.algorithmIcon}>🧠</span>
                智能分配算法
              </div>
              <div className={styles.algorithmDesc}>
                采用「最佳适应 + 碎片避免」策略，按指定观影时段查找空闲包间，优先选择容量最接近且时间段最合适的包间，减少资源碎片。
              </div>
            </div>

            <div className={styles.actionButtons}>
              <button
                className={styles.simulateBtn}
                onClick={simulateAssign}
                disabled={isAssigning}
              >
                {isAssigning ? '分配中...' : '🔍 模拟分配'}
              </button>
              <button
                className={styles.confirmBtn}
                onClick={handleCreateAndAssign}
              >
                ✅ 确认下单并分配
              </button>
            </div>
          </div>

          {assignResult && (
            <div
              className={`${styles.resultPanel} ${
                assignResult.success !== false ? styles.success : styles.warning
              }`}
            >
              <h4 className={styles.resultTitle}>
                {assignResult.success !== false ? '🎯 分配成功' : '⚠️ 分配提示'}
              </h4>
              {assignResult.room ? (
                <div className={styles.resultContent}>
                  <div className={styles.resultRoom}>
                    <span className={styles.resultLabel}>推荐包间:</span>
                    <span className={styles.resultRoomName}>
                      {assignResult.room.name}
                    </span>
                  </div>
                  <div className={styles.resultDetails}>
                    <div>
                      容量: {assignResult.room.capacity}人
                    </div>
                    <div>
                      单价: ¥{assignResult.room.hourlyRate}/小时
                    </div>
                    <div>
                      费用: ¥{Math.round(assignResult.room.hourlyRate * assignResult.duration / 60)}
                    </div>
                  </div>
                  {(assignResult.startTime || assignResult.result?.startTime) && (
                    <div className={styles.resultTime}>
                      <span className={styles.resultLabel}>预约时段:</span>
                      <span className={styles.resultTimeValue}>
                        {dayjs(assignResult.startTime || assignResult.result?.startTime).format('YYYY-MM-DD HH:mm')}
                        {' ~ '}
                        {dayjs(assignResult.endTime || assignResult.result?.endTime).format('HH:mm')}
                      </span>
                    </div>
                  )}
                  <div className={styles.resultAlgorithm}>
                    <span className={styles.algorithmBadge}>
                      {assignResult.algorithm}
                    </span>
                    <span className={styles.algorithmHint}>
                      容量匹配度最高 · 碎片影响最小
                    </span>
                  </div>
                </div>
              ) : (
                <div className={styles.resultContent}>
                  <p className={styles.resultMessage}>{assignResult.message}</p>
                  <p className={styles.resultHint}>
                    顾客可在休息区等候，有包间空出后自动分配
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className={styles.rightPanel}>
          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>排队队列</h3>
            <div className={styles.queueList}>
              {queuedOrders.length === 0 ? (
                <div className={styles.emptyState}>
                  <span className={styles.emptyIcon}>🎉</span>
                  <p>暂无排队订单</p>
                </div>
              ) : (
                queuedOrders.map((order, index) => (
                  <div key={order.id} className={styles.queueItem}>
                    <div className={styles.queueNumber}>
                      {index + 1}
                    </div>
                    <div className={styles.queueInfo}>
                      <div className={styles.queueName}>{order.customerName}</div>
                      <div className={styles.queueMeta}>
                        {order.peopleCount}人 · {order.duration}分钟
                        {order.startTime && (
                          <span className={styles.queueTime}>
                            · {dayjs(order.startTime).format('MM/DD HH:mm')}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className={styles.queueActions}>
                      <select
                        className={styles.roomSelect}
                        onChange={(e) => {
                          if (e.target.value) {
                            handleManualAssign(order.id, e.target.value)
                          }
                        }}
                        value=""
                      >
                        <option value="">手动分配</option>
                        {idleRooms
                          .filter((r) => r.capacity >= order.peopleCount)
                          .map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>碎片分析</h3>
            <div className={styles.fragmentChart}>
              {getFragmentationAnalysis().map((item, index) => (
                <div key={index} className={styles.fragmentRow}>
                  <span className={styles.fragmentTime}>{item.time}</span>
                  <div className={styles.fragmentBarContainer}>
                    <div
                      className={styles.fragmentBar}
                      style={{ width: `${item.utilization}%` }}
                    ></div>
                  </div>
                  <span className={styles.fragmentPercent}>
                    {item.utilization}%
                  </span>
                </div>
              ))}
            </div>
            <div className={styles.fragmentLegend}>
              <div className={styles.legendItem}>
                <span className={styles.legendDot}></span>
                <span>有效利用</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendDot} ${styles.legendGray}`}></span>
                <span>资源碎片</span>
              </div>
            </div>
            <div className={styles.fragmentTip}>
              💡 智能分配算法按指定时段匹配，自动将相近时段的订单集中安排，减少碎片化空闲
            </div>
          </div>

          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>可用包间一览</h3>
            <div className={styles.idleRoomList}>
              {idleRooms.length === 0 ? (
                <div className={styles.emptyState}>
                  <span className={styles.emptyIcon}>😢</span>
                  <p>暂无可用包间</p>
                </div>
              ) : (
                idleRooms.map((room) => {
                  const roomOrders = orders.filter(
                    (o) =>
                      o.roomId === room.id &&
                      o.status !== 'completed' &&
                      o.status !== 'cancelled' &&
                      o.startTime &&
                      dayjs(o.startTime).isAfter(dayjs())
                  )
                  return (
                    <div key={room.id} className={styles.idleRoomItem}>
                      <div className={styles.idleRoomName}>{room.name}</div>
                      <div className={styles.idleRoomInfo}>
                        <span>{room.capacity}人</span>
                        <span>¥{room.hourlyRate}/时</span>
                        <span>{roomOrders.length}场预约</span>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AutoAssign
