export type RoomStatus = 'idle' | 'occupied' | 'cleaning' | 'maintenance'

export interface Room {
  id: string
  name: string
  capacity: number
  equipment: string[]
  status: RoomStatus
  hourlyRate: number
  level: number
}

export type OrderStatus = 'queued' | 'assigned' | 'playing' | 'completed' | 'cancelled'

export interface Order {
  id: string
  orderNo: string
  customerName: string
  phone: string
  duration: number
  startTime: string | null
  endTime: string | null
  roomId: string | null
  frontDeskId: string | null
  movieIds: string[]
  status: OrderStatus
  createdAt: string
  peopleCount: number
  queueNumber: number
  arrived: boolean
}

export type CleaningStatus = 'pending' | 'in_progress' | 'done'

export interface CleaningTask {
  id: string
  roomId: string
  orderId: string
  startTime: string
  endTime: string
  status: CleaningStatus
  createdAt: string
}

export interface FrontDesk {
  id: string
  name: string
  status: 'active' | 'inactive'
  currentOrderId: string | null
  servedToday: number
}

export interface Movie {
  id: string
  title: string
  duration: number
  genre: string
  cover: string
  rating: number
  year: number
  description: string
}

export interface TimeSlot {
  startTime: string
  endTime: string
}

export interface ScheduleItem {
  roomId: string
  orderId: string
  startTime: string
  endTime: string
}
