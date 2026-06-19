import { useState } from 'react'
import { useCinemaStore } from '../store/cinemaStore'
import dayjs from 'dayjs'
import styles from '../styles/RoomSchedule.module.css'

function RoomSchedule() {
  const { rooms, orders, addRoom, updateRoom, deleteRoom } = useCinemaStore()
  const [selectedDate, setSelectedDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingRoom, setEditingRoom] = useState<any>(null)
  const [formData, setFormData] = useState({
    name: '',
    capacity: 2,
    equipment: '' as any,
    hourlyRate: 88,
    level: 1,
    status: 'idle' as const,
  })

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

  const getStatusText = (status: string) => {
    const map: Record<string, string> = {
      idle: '空闲',
      occupied: '使用中',
      cleaning: '清洁中',
      maintenance: '维护中',
    }
    return map[status] || status
  }

  const hours = Array.from({ length: 24 }, (_, i) => i)

  const getRoomOrders = (roomId: string) => {
    return orders.filter(
      (o) =>
        o.roomId === roomId &&
        o.startTime &&
        o.endTime &&
        o.status !== 'cancelled' &&
        o.status !== 'completed' &&
        dayjs(o.startTime).isSame(selectedDate, 'day')
    )
  }

  const getOrderStyle = (order: any) => {
    const start = dayjs(order.startTime)
    const end = dayjs(order.endTime)
    const startHour = start.hour() + start.minute() / 60
    const duration = end.diff(start, 'minute') / 60
    const left = (startHour / 24) * 100
    const width = (duration / 24) * 100
    return { left: `${left}%`, width: `${width}%` }
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.pageTitle}>包间排期管理</h2>
        <div className={styles.headerActions}>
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

      <div className={styles.roomListSection}>
        <h3 className={styles.sectionTitle}>包间档案</h3>
        <div className={styles.roomGrid}>
          {rooms.map((room) => (
            <div key={room.id} className={styles.roomCard}>
              <div className={styles.roomCardHeader}>
                <h4 className={styles.roomCardName}>{room.name}</h4>
                <span className={`${styles.statusBadge} ${styles[room.status]}`}>
                  {getStatusText(room.status)}
                </span>
              </div>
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
          ))}
        </div>
      </div>

      <div className={styles.scheduleSection}>
        <h3 className={styles.sectionTitle}>排期视图</h3>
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
            {rooms.map((room) => (
              <div key={room.id} className={styles.scheduleRow}>
                <div className={styles.roomLabel}>{room.name}</div>
                <div className={styles.roomTimeline}>
                  {hours.map((h) => (
                    <div key={h} className={styles.timelineCell}></div>
                  ))}
                  {getRoomOrders(room.id).map((order) => (
                    <div
                      key={order.id}
                      className={`${styles.orderBlock} ${styles[order.status]}`}
                      style={getOrderStyle(order)}
                      title={`${order.customerName} (${order.status === 'assigned' ? '已预约' : order.status === 'playing' ? '观影中' : order.status === 'queued' ? '排队中' : order.status}) - ${dayjs(order.startTime).format('HH:mm')} ~ ${dayjs(order.endTime).format('HH:mm')}`}
                    >
                      {order.customerName}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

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
    </div>
  )
}

export default RoomSchedule
