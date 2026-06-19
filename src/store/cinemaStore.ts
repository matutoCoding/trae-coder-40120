import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'
import type { Room, Order, FrontDesk, Movie, RoomStatus, OrderStatus } from '../types'

interface CinemaState {
  rooms: Room[]
  orders: Order[]
  frontDesks: FrontDesk[]
  movies: Movie[]
  queueCounter: number
  addRoom: (room: Omit<Room, 'id'>) => void
  updateRoom: (id: string, updates: Partial<Room>) => void
  deleteRoom: (id: string) => void
  addMovie: (movie: Omit<Movie, 'id'>) => void
  updateMovie: (id: string, updates: Partial<Movie>) => void
  deleteMovie: (id: string) => void
  addFrontDesk: (desk: Omit<FrontDesk, 'id'>) => void
  updateFrontDesk: (id: string, updates: Partial<FrontDesk>) => void
  deleteFrontDesk: (id: string) => void
  createOrder: (order: Omit<Order, 'id' | 'orderNo' | 'status' | 'createdAt' | 'queueNumber' | 'roomId' | 'frontDeskId' | 'startTime' | 'endTime'>) => string
  assignRoomToOrder: (orderId: string, roomId: string) => void
  assignFrontDeskToOrder: (orderId: string, frontDeskId: string) => void
  startOrder: (orderId: string) => void
  completeOrder: (orderId: string) => void
  cancelOrder: (orderId: string) => void
  autoAssignRoom: (orderId: string) => string | null
  autoAssignFrontDesk: (orderId: string) => string | null
  getLeastBusyFrontDesk: () => FrontDesk | null
  balanceFrontDeskLoad: () => { from: string; to: string; orderId: string } | null
  findBestRoom: (duration: number, peopleCount: number) => Room | null
  getRoomSchedule: (roomId: string, date: string) => Order[]
}

const initialRooms: Room[] = [
  { id: 'r1', name: '星空厅', capacity: 2, equipment: ['4K投影', '5.1声道', '真皮沙发'], status: 'idle', hourlyRate: 88, level: 1 },
  { id: 'r2', name: '月光厅', capacity: 2, equipment: ['4K投影', '5.1声道', '真皮沙发'], status: 'idle', hourlyRate: 88, level: 1 },
  { id: 'r3', name: '暖阳厅', capacity: 4, equipment: ['4K投影', '7.1声道', '豪华沙发'], status: 'idle', hourlyRate: 128, level: 2 },
  { id: 'r4', name: '清风厅', capacity: 4, equipment: ['4K投影', '7.1声道', '豪华沙发'], status: 'cleaning', hourlyRate: 128, level: 2 },
  { id: 'r5', name: '星辰厅', capacity: 6, equipment: ['激光投影', '7.1声道', 'VIP座椅'], status: 'idle', hourlyRate: 188, level: 3 },
  { id: 'r6', name: '帝王厅', capacity: 8, equipment: ['激光投影', '杜比全景声', '豪华包厢'], status: 'maintenance', hourlyRate: 288, level: 4 },
]

const initialFrontDesks: FrontDesk[] = [
  { id: 'fd1', name: '1号前台', status: 'active', currentOrderId: null, servedToday: 12 },
  { id: 'fd2', name: '2号前台', status: 'active', currentOrderId: null, servedToday: 8 },
  { id: 'fd3', name: '3号前台', status: 'active', currentOrderId: null, servedToday: 15 },
]

const initialMovies: Movie[] = [
  { id: 'm1', title: '星际穿越', duration: 169, genre: '科幻', cover: '', rating: 9.4, year: 2014, description: '一队探险家利用他们针对虫洞的新发现，超越人类太空旅行的极限，从而开始在广袤的宇宙中进行星际航行的故事。' },
  { id: 'm2', title: '盗梦空间', duration: 148, genre: '科幻', cover: '', rating: 9.3, year: 2010, description: '一位专业的盗贼通过进入目标的梦境来窃取商业机密。' },
  { id: 'm3', title: '肖申克的救赎', duration: 142, genre: '剧情', cover: '', rating: 9.7, year: 1994, description: '银行家安迪被冤枉杀妻，被判终身监禁，在肖申克监狱里，他结识了瑞德，并用智慧和勇气诠释了希望的真谛。' },
  { id: 'm4', title: '阿甘正传', duration: 142, genre: '剧情', cover: '', rating: 9.5, year: 1994, description: '一个智商只有75的低能儿阿甘，在母亲的教育下，自强不息，最终傻人有傻福地得到上天眷顾，在多个领域创造奇迹。' },
  { id: 'm5', title: '泰坦尼克号', duration: 194, genre: '爱情', cover: '', rating: 9.4, year: 1997, description: '1912年，泰坦尼克号从英国南安普顿出发驶往美国纽约，在途中撞上冰山沉没。' },
  { id: 'm6', title: '千与千寻', duration: 125, genre: '动画', cover: '', rating: 9.4, year: 2001, description: '10岁的千寻与父母一起搬家，途中误入一个神秘的小镇。' },
  { id: 'm7', title: '霸王别姬', duration: 171, genre: '剧情', cover: '', rating: 9.6, year: 1993, description: '两个京剧演员从小一起长大，经历了中国近半个世纪的风雨变迁。' },
  { id: 'm8', title: '海上钢琴师', duration: 165, genre: '剧情', cover: '', rating: 9.3, year: 1998, description: '一个被遗弃在船上的婴儿，在船上长大，成为了一名天才钢琴师。' },
]

const initialOrders: Order[] = [
  {
    id: 'o1',
    orderNo: 'ORD20240101001',
    customerName: '张先生',
    phone: '13800138001',
    duration: 120,
    startTime: null,
    endTime: null,
    roomId: null,
    frontDeskId: null,
    movieIds: ['m1', 'm2'],
    status: 'queued',
    createdAt: dayjs().subtract(10, 'minute').toISOString(),
    peopleCount: 2,
    queueNumber: 1,
  },
  {
    id: 'o2',
    orderNo: 'ORD20240101002',
    customerName: '李女士',
    phone: '13800138002',
    duration: 180,
    startTime: null,
    endTime: null,
    roomId: null,
    frontDeskId: null,
    movieIds: ['m3'],
    status: 'queued',
    createdAt: dayjs().subtract(5, 'minute').toISOString(),
    peopleCount: 4,
    queueNumber: 2,
  },
]

export const useCinemaStore = create<CinemaState>((set, get) => ({
  rooms: initialRooms,
  orders: initialOrders,
  frontDesks: initialFrontDesks,
  movies: initialMovies,
  queueCounter: 2,

  addRoom: (room) =>
    set((state) => ({
      rooms: [...state.rooms, { ...room, id: uuidv4() }],
    })),

  updateRoom: (id, updates) =>
    set((state) => ({
      rooms: state.rooms.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    })),

  deleteRoom: (id) =>
    set((state) => ({
      rooms: state.rooms.filter((r) => r.id !== id),
    })),

  addMovie: (movie) =>
    set((state) => ({
      movies: [...state.movies, { ...movie, id: uuidv4() }],
    })),

  updateMovie: (id, updates) =>
    set((state) => ({
      movies: state.movies.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    })),

  deleteMovie: (id) =>
    set((state) => ({
      movies: state.movies.filter((m) => m.id !== id),
    })),

  addFrontDesk: (desk) =>
    set((state) => ({
      frontDesks: [...state.frontDesks, { ...desk, id: uuidv4() }],
    })),

  updateFrontDesk: (id, updates) =>
    set((state) => ({
      frontDesks: state.frontDesks.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    })),

  deleteFrontDesk: (id) =>
    set((state) => ({
      frontDesks: state.frontDesks.filter((d) => d.id !== id),
    })),

  createOrder: (order) => {
    const newCounter = get().queueCounter + 1
    const newOrder: Order = {
      ...order,
      id: uuidv4(),
      orderNo: `ORD${dayjs().format('YYYYMMDD')}${String(newCounter).padStart(3, '0')}`,
      status: 'queued',
      createdAt: dayjs().toISOString(),
      queueNumber: newCounter,
      roomId: null,
      frontDeskId: null,
      startTime: null,
      endTime: null,
    }
    set((state) => ({
      orders: [...state.orders, newOrder],
      queueCounter: newCounter,
    }))
    return newOrder.id
  },

  assignRoomToOrder: (orderId, roomId) => {
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, roomId, status: 'assigned' } : o
      ),
      rooms: state.rooms.map((r) =>
        r.id === roomId ? { ...r, status: 'occupied' as RoomStatus } : r
      ),
    }))
  },

  assignFrontDeskToOrder: (orderId, frontDeskId) => {
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, frontDeskId } : o
      ),
      frontDesks: state.frontDesks.map((d) =>
        d.id === frontDeskId ? { ...d, currentOrderId: orderId } : d
      ),
    }))
  },

  startOrder: (orderId) => {
    const order = get().orders.find((o) => o.id === orderId)
    if (!order) return
    const startTime = dayjs().toISOString()
    const endTime = dayjs().add(order.duration, 'minute').toISOString()
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId
          ? { ...o, status: 'playing' as OrderStatus, startTime, endTime }
          : o
      ),
    }))
  },

  completeOrder: (orderId) => {
    const order = get().orders.find((o) => o.id === orderId)
    if (!order) return
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'completed' as OrderStatus } : o
      ),
      rooms: state.rooms.map((r) =>
        r.id === order.roomId ? { ...r, status: 'cleaning' as RoomStatus } : r
      ),
      frontDesks: state.frontDesks.map((d) =>
        d.currentOrderId === orderId
          ? { ...d, currentOrderId: null, servedToday: d.servedToday + 1 }
          : d
      ),
    }))
  },

  cancelOrder: (orderId) => {
    const order = get().orders.find((o) => o.id === orderId)
    if (!order) return
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'cancelled' as OrderStatus } : o
      ),
      rooms: state.rooms.map((r) =>
        r.id === order.roomId ? { ...r, status: 'idle' as RoomStatus } : r
      ),
      frontDesks: state.frontDesks.map((d) =>
        d.currentOrderId === orderId ? { ...d, currentOrderId: null } : d
      ),
    }))
  },

  findBestRoom: (duration, peopleCount) => {
    const { rooms, orders } = get()
    const now = dayjs()
    const endTime = now.add(duration, 'minute')

    const idleRooms = rooms.filter(
      (r) => r.status === 'idle' && r.capacity >= peopleCount
    )

    if (idleRooms.length === 0) return null

    const roomScores = idleRooms.map((room) => {
      const futureOrders = orders.filter(
        (o) =>
          o.roomId === room.id &&
          o.status !== 'completed' &&
          o.status !== 'cancelled' &&
          o.startTime &&
          dayjs(o.startTime).isAfter(now)
      )

      let nextAvailable = dayjs().add(24, 'hour')
      futureOrders.forEach((o) => {
        if (o.startTime && dayjs(o.startTime).isBefore(nextAvailable)) {
          nextAvailable = dayjs(o.startTime)
        }
      })

      const gapUntilNext = nextAvailable.diff(now, 'minute')
      const canFit = gapUntilNext >= duration

      const capacityFit = room.capacity - peopleCount
      const score = canFit ? capacityFit * 100 + (24 * 60 - gapUntilNext) : -1

      return { room, score, canFit }
    })

    const validRooms = roomScores.filter((r) => r.canFit)
    if (validRooms.length === 0) return null

    validRooms.sort((a, b) => a.score - b.score)
    return validRooms[0].room
  },

  autoAssignRoom: (orderId) => {
    const order = get().orders.find((o) => o.id === orderId)
    if (!order) return null

    const bestRoom = get().findBestRoom(order.duration, order.peopleCount)
    if (bestRoom) {
      get().assignRoomToOrder(orderId, bestRoom.id)
      return bestRoom.id
    }
    return null
  },

  getLeastBusyFrontDesk: () => {
    const { frontDesks } = get()
    const activeDesks = frontDesks.filter((d) => d.status === 'active')
    if (activeDesks.length === 0) return null

    activeDesks.sort((a, b) => {
      const aBusy = a.currentOrderId ? 1 : 0
      const bBusy = b.currentOrderId ? 1 : 0
      if (aBusy !== bBusy) return aBusy - bBusy
      return a.servedToday - b.servedToday
    })

    return activeDesks[0]
  },

  autoAssignFrontDesk: (orderId) => {
    const desk = get().getLeastBusyFrontDesk()
    if (desk) {
      get().assignFrontDeskToOrder(orderId, desk.id)
      return desk.id
    }
    return null
  },

  balanceFrontDeskLoad: () => {
    const { frontDesks, orders } = get()
    const activeDesks = frontDesks.filter((d) => d.status === 'active')
    if (activeDesks.length < 2) return null

    const desksWithQueue = activeDesks.map((desk) => {
      const queueLength = orders.filter(
        (o) => o.frontDeskId === desk.id && o.status === 'queued'
      ).length
      return { desk, queueLength }
    })

    desksWithQueue.sort((a, b) => b.queueLength - a.queueLength)
    const busiest = desksWithQueue[0]
    const leastBusy = desksWithQueue[desksWithQueue.length - 1]

    if (busiest.queueLength - leastBusy.queueLength >= 2) {
      const transferOrder = orders.find(
        (o) => o.frontDeskId === busiest.desk.id && o.status === 'queued'
      )
      if (transferOrder) {
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === transferOrder.id
              ? { ...o, frontDeskId: leastBusy.desk.id }
              : o
          ),
        }))
        return {
          from: busiest.desk.name,
          to: leastBusy.desk.name,
          orderId: transferOrder.id,
        }
      }
    }

    return null
  },

  getRoomSchedule: (roomId, date) => {
    const { orders } = get()
    const startOfDay = dayjs(date).startOf('day')
    const endOfDay = dayjs(date).endOf('day')

    return orders.filter(
      (o) =>
        o.roomId === roomId &&
        o.startTime &&
        o.endTime &&
        dayjs(o.startTime).isBefore(endOfDay) &&
        dayjs(o.endTime).isAfter(startOfDay)
    )
  },
}))
