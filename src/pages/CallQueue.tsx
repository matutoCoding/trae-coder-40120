import { useState, useEffect } from 'react'
import { useCinemaStore } from '../store/cinemaStore'
import dayjs from 'dayjs'
import type { Order } from '../types'
import styles from '../styles/CallQueue.module.css'

function CallQueue() {
  const {
    frontDesks,
    orders,
    rooms,
    assignFrontDeskToOrder,
    autoAssignFrontDesk,
    startOrder,
    completeOrder,
    updateFrontDesk,
    cancelOrder,
    markArrived,
  } = useCinemaStore()

  const [currentTime, setCurrentTime] = useState(dayjs())
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(dayjs())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const arrivedWaitingOrders = orders.filter(
    (o) => o.arrived && (o.status === 'queued' || o.status === 'assigned')
  )
  const notArrivedOrders = orders.filter(
    (o) => !o.arrived && (o.status === 'queued' || o.status === 'assigned')
  )
  const playingOrders = orders.filter((o) => o.status === 'playing')

  const getDeskQueue = (deskId: string) => {
    return orders.filter(
      (o) =>
        o.frontDeskId === deskId &&
        o.arrived &&
        (o.status === 'queued' || o.status === 'assigned')
    )
  }

  const getDeskPlaying = (deskId: string) => {
    return orders.filter(
      (o) => o.frontDeskId === deskId && o.status === 'playing'
    )
  }

  const handleCallNext = (deskId: string) => {
    const deskQueue = getDeskQueue(deskId)
    if (deskQueue.length === 0) return

    const nextOrder = deskQueue[0]
    if (nextOrder.roomId) {
      startOrder(nextOrder.id)
    }
  }

  const handleAssignToDesk = (orderId: string, deskId: string) => {
    assignFrontDeskToOrder(orderId, deskId)
  }

  const handleComplete = (orderId: string) => {
    if (confirm('确定该场次已结束？')) {
      completeOrder(orderId)
    }
  }

  const handleToggleDeskStatus = (deskId: string, currentStatus: string) => {
    updateFrontDesk(deskId, {
      status: currentStatus === 'active' ? 'inactive' : 'active',
    })
  }

  const activeDesks = frontDesks.filter((d) => d.status === 'active')

  const formatWaitTime = (createdAt: string) => {
    const minutes = currentTime.diff(dayjs(createdAt), 'minute')
    if (minutes < 1) return '刚刚'
    if (minutes < 60) return `${minutes}分钟`
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours}小时${mins}分钟`
  }

  return (
    <div className={styles.container}>
      <h2 className={styles.pageTitle}>并行叫号系统</h2>

      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>🏢</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{activeDesks.length}</div>
            <div className={styles.statLabel}>在岗前台</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📋</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{arrivedWaitingOrders.length}</div>
            <div className={styles.statLabel}>已到店等候</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📞</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{notArrivedOrders.length}</div>
            <div className={styles.statLabel}>未到店预约</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>🎬</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{playingOrders.length}</div>
            <div className={styles.statLabel}>观影中</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>⏱️</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>
              {arrivedWaitingOrders.length > 0
                ? formatWaitTime(arrivedWaitingOrders[0].createdAt)
                : '-'}
            </div>
            <div className={styles.statLabel}>最长等候</div>
          </div>
        </div>
      </div>

      <div className={styles.desksGrid}>
        {frontDesks.map((desk) => {
          const deskPlaying = getDeskPlaying(desk.id)
          const currentServing = deskPlaying.length > 0 ? deskPlaying[0] : null
          const deskQueue = getDeskQueue(desk.id)
          const room = currentServing
            ? rooms.find((r) => r.id === currentServing.roomId)
            : null

          const totalLoad = deskQueue.length + deskPlaying.length

          return (
            <div
              key={desk.id}
              className={`${styles.deskCard} ${
                desk.status === 'inactive' ? styles.inactiveDesk : ''
              }`}
            >
              <div className={styles.deskHeader}>
                <div className={styles.deskNameRow}>
                  <h3 className={styles.deskName}>{desk.name}</h3>
                  <span
                    className={`${styles.deskStatus} ${
                      desk.status === 'active' ? styles.active : styles.inactive
                    }`}
                  >
                    {desk.status === 'active' ? '在岗' : '离岗'}
                  </span>
                </div>
                <div className={styles.deskLoad}>
                  <span className={styles.loadLabel}>负载</span>
                  <span className={styles.loadValue}>{totalLoad}</span>
                </div>
                <button
                  className={styles.toggleBtn}
                  onClick={() => handleToggleDeskStatus(desk.id, desk.status)}
                >
                  {desk.status === 'active' ? '离岗' : '上岗'}
                </button>
              </div>

              {desk.status === 'active' && (
                <>
                  <div className={styles.currentServing}>
                    <div className={styles.sectionLabel}>当前服务</div>
                    {currentServing ? (
                      <div className={styles.servingCard}>
                        <div className={styles.servingHeader}>
                          <span className={styles.customerName}>
                            {currentServing.customerName}
                          </span>
                          <span className={styles.orderNo}>
                            {currentServing.orderNo}
                          </span>
                        </div>
                        <div className={styles.servingInfo}>
                          <div className={styles.infoItem}>
                            <span className={styles.infoLabel}>包间:</span>
                            <span className={styles.infoValue}>
                              {room?.name || '-'}
                            </span>
                          </div>
                          <div className={styles.infoItem}>
                            <span className={styles.infoLabel}>人数:</span>
                            <span className={styles.infoValue}>
                              {currentServing.peopleCount}人
                            </span>
                          </div>
                          <div className={styles.infoItem}>
                            <span className={styles.infoLabel}>时长:</span>
                            <span className={styles.infoValue}>
                              {currentServing.duration}分钟
                            </span>
                          </div>
                        </div>
                        <div className={styles.timeRemaining}>
                          <span className={styles.timeLabel}>剩余时间:</span>
                          <span className={styles.timeValue}>
                            {currentServing.endTime
                              ? Math.max(0, dayjs(currentServing.endTime).diff(
                                  currentTime,
                                  'minute'
                                )) + '分钟'
                              : '-'}
                          </span>
                        </div>
                        <button
                          className={styles.completeBtn}
                          onClick={() => handleComplete(currentServing.id)}
                        >
                          结束服务
                        </button>
                      </div>
                    ) : (
                      <div className={styles.noServing}>
                        <span className={styles.noServingIcon}>🎯</span>
                        <p>暂无服务</p>
                      </div>
                    )}
                  </div>

                  <div className={styles.deskQueue}>
                    <div className={styles.queueHeader}>
                      <span className={styles.sectionLabel}>等候队列</span>
                      <span className={styles.queueCount}>
                        {deskQueue.length}人
                      </span>
                    </div>
                    <div className={styles.queueList}>
                      {deskQueue.length === 0 ? (
                        <div className={styles.emptyQueue}>暂无等候</div>
                      ) : (
                        deskQueue.slice(0, 5).map((order, idx) => {
                          const orderRoom = rooms.find((r) => r.id === order.roomId)
                          return (
                            <div key={order.id} className={styles.queueItem}>
                              <div className={styles.queueIndex}>
                                {idx + 1}
                              </div>
                              <div className={styles.queueInfo}>
                                <div className={styles.queueName}>
                                  {order.customerName}
                                  {order.status === 'assigned' && (
                                    <span className={styles.assignedTag}>已分配</span>
                                  )}
                                </div>
                                <div className={styles.queueMeta}>
                                  {order.peopleCount}人 · {order.duration}分钟
                                  {orderRoom && (
                                    <span className={styles.roomTag}>
                                      · {orderRoom.name}
                                    </span>
                                  )}
                                  {order.startTime && (
                                    <span className={styles.timeTag}>
                                      · {dayjs(order.startTime).format('HH:mm')}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className={styles.queueRight}>
                                <div className={styles.queueWait}>
                                  等{formatWaitTime(order.createdAt)}
                                </div>
                                <button
                                  className={styles.queueCancelBtn}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    if (confirm(`取消 ${order.customerName} 的订单？`)) {
                                      cancelOrder(order.id)
                                    }
                                  }}
                                  title="取消订单"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          )
                        })
                      )}
                      {deskQueue.length > 5 && (
                        <div className={styles.moreHint}>
                          还有 {deskQueue.length - 5} 人在等候...
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    className={styles.callBtn}
                    onClick={() => handleCallNext(desk.id)}
                    disabled={deskQueue.length === 0 || !!currentServing}
                  >
                    🔔 叫下一位
                  </button>
                </>
              )}

              {desk.status === 'inactive' && (
                <div className={styles.inactiveHint}>
                  <span className={styles.inactiveIcon}>💤</span>
                  <p>该前台暂未上岗</p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className={styles.bottomSection}>
        <div className={styles.panel}>
          <h3 className={styles.panelTitle}>未分配顾客</h3>
          <div className={styles.unassignedList}>
            {orders
              .filter((o) => !o.frontDeskId && (o.status === 'queued' || o.status === 'assigned'))
              .length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>✅</span>
                <p>所有顾客已分配前台</p>
              </div>
            ) : (
              <>
                <div className={styles.waitingGroup}>
                  <div className={styles.notArrivedTitle}>到店等候中</div>
                  {orders
                    .filter(
                      (o) =>
                        !o.frontDeskId &&
                        o.arrived &&
                        (o.status === 'queued' || o.status === 'assigned')
                    )
                    .length === 0 ? (
                    <div className={styles.emptyQueue}>暂无到店等候顾客</div>
                  ) : (
                    orders
                      .filter(
                        (o) =>
                          !o.frontDeskId &&
                          o.arrived &&
                          (o.status === 'queued' || o.status === 'assigned')
                      )
                      .map((order) => {
                        const orderRoom = rooms.find((r) => r.id === order.roomId)
                        return (
                          <div key={order.id} className={styles.unassignedItem}>
                            <div className={styles.unassignedInfo}>
                              <div className={styles.unassignedName}>
                                {order.customerName}
                                {order.status === 'assigned' && (
                                  <span className={styles.assignedTag}>已分房</span>
                                )}
                              </div>
                              <div className={styles.unassignedMeta}>
                                {order.peopleCount}人 · {order.duration}分钟 · #{order.queueNumber}
                                {orderRoom && ` · ${orderRoom.name}`}
                                {order.startTime && ` · ${dayjs(order.startTime).format('MM/DD HH:mm')}`}
                              </div>
                            </div>
                            <div className={styles.unassignedActions}>
                              <select
                                className={styles.deskSelect}
                                value=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    handleAssignToDesk(order.id, e.target.value)
                                  }
                                }}
                              >
                                <option value="">分配到...</option>
                                {activeDesks.map((d) => {
                                  const dQueue = getDeskQueue(d.id).length
                                  return (
                                    <option key={d.id} value={d.id}>
                                      {d.name} (等候{dQueue}人)
                                    </option>
                                  )
                                })}
                              </select>
                              <button
                                className={styles.autoAssignBtn}
                                onClick={() => autoAssignFrontDesk(order.id)}
                              >
                                智能分配
                              </button>
                            </div>
                          </div>
                        )
                      })
                  )}
                </div>

                <div className={styles.notArrivedGroup}>
                  <div className={styles.notArrivedTitle}>未到店预约</div>
                  {orders
                    .filter(
                      (o) =>
                        !o.frontDeskId &&
                        !o.arrived &&
                        (o.status === 'queued' || o.status === 'assigned')
                    )
                    .length === 0 ? (
                    <div className={styles.emptyQueue}>暂无未到店预约</div>
                  ) : (
                    orders
                      .filter(
                        (o) =>
                          !o.frontDeskId &&
                          !o.arrived &&
                          (o.status === 'queued' || o.status === 'assigned')
                      )
                      .map((order) => {
                        const orderRoom = rooms.find((r) => r.id === order.roomId)
                        return (
                          <div key={order.id} className={styles.notArrivedItem}>
                            <div className={styles.unassignedInfo}>
                              <div className={styles.unassignedName}>
                                {order.customerName}
                                <span className={styles.notArrivedTag}>未到店</span>
                                {order.status === 'assigned' && (
                                  <span className={styles.assignedTag}>已分房</span>
                                )}
                              </div>
                              <div className={styles.unassignedMeta}>
                                {order.peopleCount}人 · {order.duration}分钟 · #{order.queueNumber}
                                {orderRoom && ` · ${orderRoom.name}`}
                                {order.startTime && ` · ${dayjs(order.startTime).format('MM/DD HH:mm')}`}
                              </div>
                            </div>
                            <div className={styles.unassignedActions}>
                              <button
                                className={styles.arrivedBtn}
                                onClick={() => markArrived(order.id)}
                              >
                                到店
                              </button>
                            </div>
                          </div>
                        )
                      })
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default CallQueue
