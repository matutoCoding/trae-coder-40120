import { useState, useMemo } from 'react'
import { useCinemaStore } from '../store/cinemaStore'
import dayjs from 'dayjs'
import type { Order, CleaningTask } from '../types'
import styles from '../styles/RoomSchedule.module.css'

type ViewMode = 'day' | 'week'
type StatusFilter = '' | 'queued' | 'assigned' | 'playing' | 'completed'

function RoomSchedule() {
  const {
    rooms,
    orders,
    movies,
    frontDesks,
    addRoom,
    updateRoom,
    deleteRoom,
    cancelOrder,
    rescheduleOrder,
    getRoomCleaningTasks,
    getActiveCleaningTask,
    startCleaning,
    completeCleaningTask,
  } = useCinemaStore()

  const [selectedDate, setSelectedDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [viewMode, setViewMode] = useState<ViewMode>('day')
  const [filterRoom, setFilterRoom] = useState('')
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('')
  const [filterFrontDesk, setFilterFrontDesk] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showRescheduleModal, setShowRescheduleModal] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [editingRoom, setEditingRoom] = useState<any>(null)
  const [rescheduleDate, setRescheduleDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [rescheduleTime, setRescheduleTime] = useState('14:00')
  const [formData, setFormData] = useState({
    name: '',
    capacity: 2,
    equipment: '' as any,
    hourlyRate: 88,
    level: 1,
    status: 'idle' as const,
  })

  const weekDays = useMemo(() => {
    const monday = dayjs(selectedDate).startOf('week').add(1, 'day')
    return Array.from({ length: 7 }, (_, i) => monday.add(i, 'day'))
  }, [selectedDate])

  const filteredRooms = useMemo(() => {
    if (!filterRoom) return rooms
    return rooms.filter((r) => r.id === filterRoom)
  }, [rooms, filterRoom])

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.status === 'cancelled') return false
      if (filterStatus && o.status !== filterStatus) return false
      if (filterFrontDesk && o.frontDeskId !== filterFrontDesk) return false
      return true
    })
  }, [orders, filterStatus, filterFrontDesk])

  const getBlockPosition = (startTime: string, endTime: string, date: string) => {
    const dayStart = dayjs(date).startOf('day')
    const dayEnd = dayjs(date).endOf('day')
    const start = dayjs(startTime)
    const end = dayjs(endTime)

    const clampedStart = start.isBefore(dayStart) ? dayStart : start
    const clampedEnd = end.isAfter(dayEnd) ? dayEnd : end

    const startOffset = clampedStart.diff(dayStart, 'minute') / 60
    const duration = clampedEnd.diff(clampedStart, 'minute') / 60

    const left = (startOffset / 24) * 100
    const width = (duration / 24) * 100

    return { left, width }
  }

  const handleAddRoom = () => {
    setEditingRoom(null)
    setFormData({
      name: '',
      capacity: 2,
      equipment: '',
      hourlyRate: 88,
      level: 1,
      status: 'idle',
    })
    setShowAddModal(true)
  }

  const handleEditRoom = (room: any) => {
    setEditingRoom(room)
    setFormData({
      name: room.name,
      capacity: room.capacity,
      equipment: room.equipment.join('、'),
      hourlyRate: room.hourlyRate,
      level: room.level,
      status: room.status,
    })
    setShowAddModal(true)
  }

  const handleSubmit = () => {
    const equipmentList = formData.equipment
      .split(/[、,，]/)
      .map((s: string) => s.trim())
      .filter(Boolean)

    if (editingRoom) {
      updateRoom(editingRoom.id, {
        name: formData.name,
        capacity: formData.capacity,
        equipment: equipmentList,
        hourlyRate: formData.hourlyRate,
        level: formData.level,
        status: formData.status,
      })
    } else {
      addRoom({
        name: formData.name,
        capacity: formData.capacity,
        equipment: equipmentList,
        hourlyRate: formData.hourlyRate,
        level: formData.level,
        status: formData.status,
      })
    }
    setShowAddModal(false)
  }

  const handleOrderClick = (order: Order) => {
    setSelectedOrder(order)
    setShowDetailModal(true)
  }

  const handleCancelOrder = () => {
    if (!selectedOrder) return
    if (confirm(`确定取消订单 ${selectedOrder.orderNo} 吗？`)) {
      cancelOrder(selectedOrder.id)
      setShowDetailModal(false)
      setSelectedOrder(null)
    }
  }

  const handleOpenReschedule = () => {
    if (!selectedOrder || !selectedOrder.startTime) return
    setRescheduleDate(dayjs(selectedOrder.startTime).format('YYYY-MM-DD'))
    setRescheduleTime(dayjs(selectedOrder.startTime).format('HH:mm'))
    setShowDetailModal(false)
    setShowRescheduleModal(true)
  }

  const handleConfirmReschedule = () => {
    if (!selectedOrder) return
    const newStartTime = `${rescheduleDate}T${rescheduleTime}`
    const result = rescheduleOrder(selectedOrder.id, newStartTime)
    if (result.success) {
      alert(result.message)
      setShowRescheduleModal(false)
      setSelectedOrder(null)
    } else {
      alert(result.message)
    }
  }

  const handleStartCleaning = (taskId: string) => {
    if (confirm('确定开始清洁？')) {
      startCleaning(taskId)
    }
  }

  const handleCompleteCleaningTask = (taskId: string) => {
    if (confirm('确定完成清洁？')) {
      completeCleaningTask(taskId)
    }
  }

  const handleCleaningBlockClick = (task: CleaningTask) => {
    if (task.status === 'pending') {
      handleStartCleaning(task.id)
    } else if (task.status === 'in_progress') {
      handleCompleteCleaningTask(task.id)
    }
  }

  const getStatusText = (status: string) => {
    const map: Record<string, string> = {
      idle: '空闲',
      occupied: '使用中',
      cleaning: '清洁中',
      maintenance: '维护中',
    }
    return map[status] || status
  }

  const getCleaningStatusText = (status: string) => {
    const map: Record<string, string> = {
      pending: '待清洁',
      in_progress: '清洁中',
      done: '已完成',
    }
    return map[status] || status
  }

  const getOrderStatusText = (status: string) => {
    const map: Record<string, string> = {
      queued: '排队中',
      assigned: '已预约',
      playing: '观影中',
      completed: '已完成',
      cancelled: '已取消',
    }
    return map[status] || status
  }

  const hours = Array.from({ length: 24 }, (_, i) => i)

  const getRoomOrders = (roomId: string, date?: string) => {
    const targetDate = date || selectedDate
    const dayStart = dayjs(targetDate).startOf('day')
    const dayEnd = dayjs(targetDate).endOf('day')
    return filteredOrders.filter(
      (o) =>
        o.roomId === roomId &&
        o.startTime &&
        o.endTime &&
        dayjs(o.startTime).isBefore(dayEnd) &&
        dayjs(o.endTime).isAfter(dayStart)
    )
  }

  const getOrderStyle = (order: Order) => {
    const { left, width } = getBlockPosition(order.startTime!, order.endTime!, selectedDate)
    return { left: `${left}%`, width: `${width}%` }
  }

  const getOrderStyleForDay = (order: Order, dateStr: string) => {
    const { left, width } = getBlockPosition(order.startTime!, order.endTime!, dateStr)
    return { left: `${left}%`, width: `${width}%` }
  }

  const getOrderRoom = (order: Order | null) => {
    if (!order?.roomId) return null
    return rooms.find((r) => r.id === order.roomId)
  }

  const getOrderFrontDesk = (order: Order | null) => {
    if (!order?.frontDeskId) return null
    return frontDesks.find((d) => d.id === order.frontDeskId)
  }

  const getOrderMovies = (order: Order | null) => {
    if (!order?.movieIds?.length) return []
    return movies.filter((m) => order.movieIds.includes(m.id))
  }

  const renderOrderBlock = (order: Order, styleFn: (o: Order) => { left: string; width: string }) => (
    <div
      key={order.id}
      className={`${styles.orderBlock} ${styles[order.status]}`}
      style={styleFn(order)}
      onClick={() => handleOrderClick(order)}
      title={`${order.customerName} (${getOrderStatusText(order.status)}) - ${dayjs(order.startTime).format('HH:mm')} ~ ${dayjs(order.endTime).format('HH:mm')} [点击查看详情]`}
    >
      {order.customerName}
    </div>
  )

  const renderCleaningBlock = (task: CleaningTask, date: string) => {
    const { left, width } = getBlockPosition(task.startTime, task.endTime, date)
    const style = { left: `${left}%`, width: `${width}%` }
    const statusClass = styles[`cleaningStatus_${task.status}`]
    const statusText = getCleaningStatusText(task.status)
    const clickable = task.status === 'pending' || task.status === 'in_progress'

    return (
      <div
        key={`cleaning-${task.id}`}
        className={`${styles.cleaningBlock} ${statusClass}`}
        style={style}
        onClick={clickable ? () => handleCleaningBlockClick(task) : undefined}
        title={`${statusText} - ${dayjs(task.startTime).format('HH:mm')} ~ ${dayjs(task.endTime).format('HH:mm')}${clickable ? ' [点击操作]' : ''}`}
      >
        🧹 {statusText}
      </div>
    )
  }

  const renderCleaningBlocksForRoom = (roomId: string, date?: string) => {
    const targetDate = date || selectedDate
    const tasks = getRoomCleaningTasks(roomId, targetDate)
    return tasks.map((task) => renderCleaningBlock(task, targetDate))
  }

  const renderLegend = () => (
    <div className={styles.legend}>
      <div className={styles.legendItem}>
        <span className={`${styles.legendDot} ${styles.queued}`}></span>
        <span>排队中</span>
      </div>
      <div className={styles.legendItem}>
        <span className={`${styles.legendDot} ${styles.assigned}`}></span>
        <span>已预约</span>
      </div>
      <div className={styles.legendItem}>
        <span className={`${styles.legendDot} ${styles.playing}`}></span>
        <span>观影中</span>
      </div>
      <div className={styles.legendItem}>
        <span className={`${styles.legendDot} ${styles.completed}`}></span>
        <span>已完成</span>
      </div>
      <div className={styles.legendItem}>
        <span className={`${styles.legendDot} ${styles.cleaningStatus_pending}`}></span>
        <span>待清洁</span>
      </div>
      <div className={styles.legendItem}>
        <span className={`${styles.legendDot} ${styles.cleaningStatus_in_progress}`}></span>
        <span>清洁中</span>
      </div>
      <div className={styles.legendItem}>
        <span className={`${styles.legendDot} ${styles.cleaningStatus_done}`}></span>
        <span>已完成</span>
      </div>
    </div>
  )

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.pageTitle}>包间排期管理</h2>
        <div className={styles.headerActions}>
          <div className={styles.viewToggle}>
            <button
              className={`${styles.viewToggleBtn} ${viewMode === 'day' ? styles.viewToggleBtnActive : ''}`}
              onClick={() => setViewMode('day')}
            >
              日视图
            </button>
            <button
              className={`${styles.viewToggleBtn} ${viewMode === 'week' ? styles.viewToggleBtnActive : ''}`}
              onClick={() => setViewMode('week')}
            >
              周视图
            </button>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className={styles.datePicker}
          />
          <button className={styles.addBtn} onClick={handleAddRoom}>
            + 新建包间
          </button>
        </div>
      </div>

      <div className={styles.filterRow}>
        <select
          className={styles.filterSelect}
          value={filterRoom}
          onChange={(e) => setFilterRoom(e.target.value)}
        >
          <option value="">全部包间</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
        <select
          className={styles.filterSelect}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as StatusFilter)}
        >
          <option value="">全部状态</option>
          <option value="queued">排队中</option>
          <option value="assigned">已预约</option>
          <option value="playing">观影中</option>
          <option value="completed">已完成</option>
        </select>
        <select
          className={styles.filterSelect}
          value={filterFrontDesk}
          onChange={(e) => setFilterFrontDesk(e.target.value)}
        >
          <option value="">全部前台</option>
          {frontDesks.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>

      <div className={styles.roomListSection}>
        <h3 className={styles.sectionTitle}>包间档案</h3>
        <div className={styles.roomGrid}>
          {filteredRooms.map((room) => {
            const activeTask = getActiveCleaningTask(room.id)
            return (
              <div key={room.id} className={styles.roomCard}>
                <div className={styles.roomCardHeader}>
                  <h4 className={styles.roomCardName}>{room.name}</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className={`${styles.statusBadge} ${styles[room.status]}`}>
                      {getStatusText(room.status)}
                    </span>
                    {room.status === 'cleaning' && activeTask && (
                      <button
                        className={styles.cleaningBtn}
                        onClick={() => handleCompleteCleaningTask(activeTask.id)}
                      >
                        完成清洁
                      </button>
                    )}
                  </div>
                </div>
                {room.status === 'cleaning' && activeTask && (
                  <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>
                    当前清洁任务: {dayjs(activeTask.startTime).format('HH:mm')} - {dayjs(activeTask.endTime).format('HH:mm')}
                  </div>
                )}
                <div className={styles.roomCardInfo}>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>容纳人数</span>
                    <span className={styles.infoValue}>{room.capacity} 人</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>小时单价</span>
                    <span className={styles.infoValue}>¥{room.hourlyRate}</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>等级</span>
                    <span className={styles.infoValue}>
                      {'⭐'.repeat(room.level)}
                    </span>
                  </div>
                </div>
                <div className={styles.roomEquipment}>
                  {room.equipment.map((eq, idx) => (
                    <span key={idx} className={styles.equipTag}>
                      {eq}
                    </span>
                  ))}
                </div>
                <div className={styles.roomCardActions}>
                  <button
                    className={styles.editBtn}
                    onClick={() => handleEditRoom(room)}
                  >
                    编辑
                  </button>
                  <button
                    className={styles.deleteBtn}
                    onClick={() => {
                      if (confirm('确定删除该包间吗？')) deleteRoom(room.id)
                    }}
                  >
                    删除
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {viewMode === 'day' && (
        <div className={styles.scheduleSection}>
          <h3 className={styles.sectionTitle}>排期视图（点击预约块查看详情）</h3>
          <div className={styles.scheduleContainer}>
            <div className={styles.timeHeader}>
              <div className={styles.timeLabelCol}>包间</div>
              <div className={styles.timeSlots}>
                {hours.map((h) => (
                  <div key={h} className={styles.timeSlot}>
                    {String(h).padStart(2, '0')}
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.scheduleBody}>
              {filteredRooms.map((room) => (
                <div key={room.id} className={styles.scheduleRow}>
                  <div className={styles.roomLabel}>{room.name}</div>
                  <div className={styles.roomTimeline}>
                    {hours.map((h) => (
                      <div key={h} className={styles.timelineCell}></div>
                    ))}
                    {getRoomOrders(room.id).map((order) =>
                      renderOrderBlock(order, getOrderStyle)
                    )}
                    {renderCleaningBlocksForRoom(room.id)}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {renderLegend()}
        </div>
      )}

      {viewMode === 'week' && (
        <div className={styles.scheduleSection}>
          <h3 className={styles.sectionTitle}>周视图（点击预约块查看详情）</h3>
          <div className={styles.weekContainer}>
            <div className={styles.weekHeader}>
              <div className={styles.weekRoomLabel}></div>
              {weekDays.map((d) => (
                <div key={d.format('YYYY-MM-DD')} className={styles.weekDayCol}>
                  <div className={styles.weekDayLabel}>
                    {['周一', '周二', '周三', '周四', '周五', '周六', '周日'][d.day() === 0 ? 6 : d.day() - 1]}
                  </div>
                  <div className={styles.weekDateLabel}>{d.format('MM/DD')}</div>
                </div>
              ))}
            </div>
            <div className={styles.weekBody}>
              {filteredRooms.map((room) => (
                <div key={room.id} className={styles.weekRow}>
                  <div className={styles.weekRoomLabel}>{room.name}</div>
                  {weekDays.map((d) => {
                    const dateStr = d.format('YYYY-MM-DD')
                    const dayOrders = getRoomOrders(room.id, dateStr)
                    return (
                      <div key={dateStr} className={styles.weekDayCell}>
                        <div className={styles.weekTimeline}>
                          {dayOrders.map((order) =>
                            renderOrderBlock(order, (o) => getOrderStyleForDay(o, dateStr))
                          )}
                          {renderCleaningBlocksForRoom(room.id, dateStr)}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
          {renderLegend()}
        </div>
      )}

      {showAddModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>{editingRoom ? '编辑包间' : '新建包间'}</h3>
              <button
                className={styles.closeBtn}
                onClick={() => setShowAddModal(false)}
              >
                ×
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.formGroup}>
                <label>包间名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="请输入包间名称"
                  className={styles.formInput}
                />
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>容纳人数</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.capacity}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        capacity: parseInt(e.target.value) || 1,
                      })
                    }
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>小时单价</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.hourlyRate}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        hourlyRate: parseInt(e.target.value) || 0,
                      })
                    }
                    className={styles.formInput}
                  />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>等级</label>
                  <select
                    value={formData.level}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        level: parseInt(e.target.value),
                      })
                    }
                    className={styles.formInput}
                  >
                    <option value={1}>一星</option>
                    <option value={2}>二星</option>
                    <option value={3}>三星</option>
                    <option value={4}>四星</option>
                    <option value={5}>五星</option>
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label>状态</label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as any,
                      })
                    }
                    className={styles.formInput}
                  >
                    <option value="idle">空闲</option>
                    <option value="occupied">使用中</option>
                    <option value="cleaning">清洁中</option>
                    <option value="maintenance">维护中</option>
                  </select>
                </div>
              </div>
              <div className={styles.formGroup}>
                <label>设备配置（用顿号或逗号分隔）</label>
                <textarea
                  value={formData.equipment}
                  onChange={(e) =>
                    setFormData({ ...formData, equipment: e.target.value })
                  }
                  placeholder="例如：4K投影、5.1声道、真皮沙发"
                  className={styles.formTextarea}
                  rows={3}
                />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button
                className={styles.cancelBtn}
                onClick={() => setShowAddModal(false)}
              >
                取消
              </button>
              <button className={styles.submitBtn} onClick={handleSubmit}>
                {editingRoom ? '保存修改' : '创建包间'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDetailModal && selectedOrder && (
        <div className={styles.modalOverlay} onClick={() => setShowDetailModal(false)}>
          <div className={styles.detailModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>订单详情</h3>
              <button
                className={styles.closeBtn}
                onClick={() => setShowDetailModal(false)}
              >
                ×
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.detailSection}>
                <h4 className={styles.detailSectionTitle}>基本信息</h4>
                <div className={styles.detailGrid}>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>订单号</span>
                    <span className={styles.detailValue}>{selectedOrder.orderNo}</span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>状态</span>
                    <span className={`${styles.statusBadge} ${styles[selectedOrder.status]}`}>
                      {getOrderStatusText(selectedOrder.status)}
                    </span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>顾客姓名</span>
                    <span className={styles.detailValue}>{selectedOrder.customerName}</span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>联系电话</span>
                    <span className={styles.detailValue}>{selectedOrder.phone}</span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>人数</span>
                    <span className={styles.detailValue}>{selectedOrder.peopleCount}人</span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>时长</span>
                    <span className={styles.detailValue}>{selectedOrder.duration}分钟</span>
                  </div>
                </div>
              </div>

              <div className={styles.detailSection}>
                <h4 className={styles.detailSectionTitle}>观影时段</h4>
                <div className={styles.timeRange}>
                  <span className={styles.timeText}>
                    {selectedOrder.startTime
                      ? dayjs(selectedOrder.startTime).format('YYYY-MM-DD HH:mm')
                      : '-'}
                  </span>
                  <span className={styles.timeArrow}>→</span>
                  <span className={styles.timeText}>
                    {selectedOrder.endTime
                      ? dayjs(selectedOrder.endTime).format('HH:mm')
                      : '-'}
                  </span>
                </div>
              </div>

              <div className={styles.detailSection}>
                <h4 className={styles.detailSectionTitle}>包间信息</h4>
                {getOrderRoom(selectedOrder) ? (
                  <div className={styles.roomInfo}>
                    <span className={styles.roomInfoName}>
                      {getOrderRoom(selectedOrder)?.name}
                    </span>
                    <span className={styles.roomInfoMeta}>
                      {getOrderRoom(selectedOrder)?.capacity}人 · ¥{getOrderRoom(selectedOrder)?.hourlyRate}/时
                    </span>
                  </div>
                ) : (
                  <div className={styles.emptyHint}>暂未分配包间</div>
                )}
              </div>

              <div className={styles.detailSection}>
                <h4 className={styles.detailSectionTitle}>服务前台</h4>
                {getOrderFrontDesk(selectedOrder) ? (
                  <div className={styles.deskInfo}>
                    <span>{getOrderFrontDesk(selectedOrder)?.name}</span>
                  </div>
                ) : (
                  <div className={styles.emptyHint}>暂未分配前台</div>
                )}
              </div>

              <div className={styles.detailSection}>
                <h4 className={styles.detailSectionTitle}>点播片源</h4>
                {getOrderMovies(selectedOrder).length > 0 ? (
                  <div className={styles.movieList}>
                    {getOrderMovies(selectedOrder).map((m) => (
                      <div key={m.id} className={styles.movieItem}>
                        <span className={styles.movieTitle}>{m.title}</span>
                        <span className={styles.movieMeta}>
                          {m.genre} · {m.duration}分钟
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={styles.emptyHint}>暂未选择片源</div>
                )}
              </div>
            </div>
            <div className={styles.modalFooter}>
              {(selectedOrder.status === 'queued' || selectedOrder.status === 'assigned') && (
                <>
                  <button
                    className={styles.cancelOrderBtn}
                    onClick={handleCancelOrder}
                  >
                    取消订单
                  </button>
                  <button
                    className={styles.rescheduleBtn}
                    onClick={handleOpenReschedule}
                  >
                    改期
                  </button>
                </>
              )}
              <button
                className={styles.closeModalBtn}
                onClick={() => setShowDetailModal(false)}
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {showRescheduleModal && selectedOrder && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>订单改期</h3>
              <button
                className={styles.closeBtn}
                onClick={() => setShowRescheduleModal(false)}
              >
                ×
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.rescheduleInfo}>
                <p>订单号: <strong>{selectedOrder.orderNo}</strong></p>
                <p>顾客: <strong>{selectedOrder.customerName}</strong></p>
                <p>原时段: <strong>
                  {selectedOrder.startTime
                    ? dayjs(selectedOrder.startTime).format('YYYY-MM-DD HH:mm')
                    : '未指定'}
                </strong></p>
                <p>时长: <strong>{selectedOrder.duration}分钟</strong></p>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>新日期</label>
                  <input
                    type="date"
                    value={rescheduleDate}
                    min={dayjs().format('YYYY-MM-DD')}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>新时间</label>
                  <input
                    type="time"
                    value={rescheduleTime}
                    onChange={(e) => setRescheduleTime(e.target.value)}
                    className={styles.formInput}
                  />
                </div>
              </div>
              <div className={styles.rescheduleHint}>
                💡 系统将自动为您寻找新时段的最佳包间
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button
                className={styles.cancelBtn}
                onClick={() => {
                  setShowRescheduleModal(false)
                  setShowDetailModal(true)
                }}
              >
                返回
              </button>
              <button className={styles.submitBtn} onClick={handleConfirmReschedule}>
                确认改期
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RoomSchedule
