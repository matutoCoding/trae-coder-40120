import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'
import type { Room, Order, FrontDesk, Movie, RoomStatus, OrderStatus, CleaningTask, CleaningStatus } from '../types'

const STORAGE_KEY = 'cinema-manager-data'

interface PersistedState {
  rooms: Room[]
  orders: Order[]
  frontDesks: FrontDesk[]
  movies: Movie[]
  cleaningTasks: CleaningTask[]
  queueCounter: number
}

function loadPersistedState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const data = JSON.parse(raw)
      if (data.orders) {
        data.orders = data.orders.map((o: any) => ({
          ...o,
          arrived: o.arrived ?? false,
        }))
      }
      if (!data.cleaningTasks) {
        data.cleaningTasks = []
      }
      return data
    }
  } catch {}
  return null
}

function persistState(state: PersistedState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {}
}

const defaultRooms: Room[] = [
  { id: 'r1', name: '星空厅', capacity: 2, equipment: ['4K投影', '5.1声道', '真皮沙发'], status: 'idle', hourlyRate: 88, level: 1 },
  { id: 'r2', name: '月光厅', capacity: 2, equipment: ['4K投影', '5.1声道', '真皮沙发'], status: 'idle', hourlyRate: 88, level: 1 },
  { id: 'r3', name: '暖阳厅', capacity: 4, equipment: ['4K投影', '7.1声道', '豪华沙发'], status: 'idle', hourlyRate: 128, level: 2 },
  { id: 'r4', name: '清风厅', capacity: 4, equipment: ['4K投影', '7.1声道', '豪华沙发'], status: 'idle', hourlyRate: 128, level: 2 },
  { id: 'r5', name: '星辰厅', capacity: 6, equipment: ['激光投影', '7.1声道', 'VIP座椅'], status: 'idle', hourlyRate: 188, level: 3 },
  { id: 'r6', name: '帝王厅', capacity: 8, equipment: ['激光投影', '杜比全景声', '豪华包厢'], status: 'maintenance', hourlyRate: 288, level: 4 },
]

const defaultFrontDesks: FrontDesk[] = [
  { id: 'fd1', name: '1号前台', status: 'active', currentOrderId: null, servedToday: 0 },
  { id: 'fd2', name: '2号前台', status: 'active', currentOrderId: null, servedToday: 0 },
  { id: 'fd3', name: '3号前台', status: 'active', currentOrderId: null, servedToday: 0 },
]

const defaultMovies: Movie[] = [
  { id: 'm1', title: '星际穿越', duration: 169, genre: '科幻', cover: '', rating: 9.4, year: 2014, description: '一队探险家利用他们针对虫洞的新发现，超越人类太空旅行的极限，从而开始在广袤的宇宙中进行星际航行的故事。' },
  { id: 'm2', title: '盗梦空间', duration: 148, genre: '科幻', cover: '', rating: 9.3, year: 2010, description: '一位专业的盗贼通过进入目标的梦境来窃取商业机密。' },
  { id: 'm3', title: '肖申克的救赎', duration: 142, genre: '剧情', cover: '', rating: 9.7, year: 1994, description: '银行家安迪被冤枉杀妻，被判终身监禁，在肖申克监狱里，他结识了瑞德，并用智慧和勇气诠释了希望的真谛。' },
  { id: 'm4', title: '阿甘正传', duration: 142, genre: '剧情', cover: '', rating: 9.5, year: 1994, description: '一个智商只有75的低能儿阿甘，在母亲的教育下，自强不息，最终傻人有傻福地得到上天眷顾，在多个领域创造奇迹。' },
  { id: 'm5', title: '泰坦尼克号', duration: 194, genre: '爱情', cover: '', rating: 9.4, year: 1997, description: '1912年，泰坦尼克号从英国南安普顿出发驶往美国纽约，在途中撞上冰山沉没。' },
  { id: 'm6', title: '千与千寻', duration: 125, genre: '动画', cover: '', rating: 9.4, year: 2001, description: '10岁的千寻与父母一起搬家，途中误入一个神秘的小镇。' },
  { id: 'm7', title: '霸王别姬', duration: 171, genre: '剧情', cover: '', rating: 9.6, year: 1993, description: '两个京剧演员从小一起长大，经历了中国近半个世纪的风雨变迁。' },
  { id: 'm8', title: '海上钢琴师', duration: 165, genre: '剧情', cover: '', rating: 9.3, year: 1998, description: '一个被遗弃在船上的婴儿，在船上长大，成为了一名天才钢琴师。' },
]

const persisted = loadPersistedState()

const DEFAULT_CLEANING_MINUTES = 30

interface CinemaState {
  rooms: Room[]
  orders: Order[]
  frontDesks: FrontDesk[]
  movies: Movie[]
  cleaningTasks: CleaningTask[]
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
  createOrder: (order: Omit<Order, 'id' | 'orderNo' | 'status' | 'createdAt' | 'queueNumber' | 'roomId' | 'frontDeskId' | 'arrived'>) => string
  assignRoomToOrder: (orderId: string, roomId: string) => void
  assignFrontDeskToOrder: (orderId: string, frontDeskId: string) => void
  startOrder: (orderId: string) => void
  completeOrder: (orderId: string) => void
  startCleaning: (taskId: string) => void
  completeCleaningTask: (taskId: string) => void
  cancelOrder: (orderId: string) => void
  markArrived: (orderId: string) => void
  autoAssignRoom: (orderId: string) => string | null
  autoAssignFrontDesk: (orderId: string) => string | null
  getLeastBusyFrontDesk: () => FrontDesk | null
  balanceFrontDeskLoad: () => { from: string; to: string; orderId: string } | null
  findBestRoom: (duration: number, peopleCount: number, preferredStartTime: string | null, excludeOrderId?: string, preferRoomId?: string) => { room: Room; startTime: string; endTime: string } | null
  getRoomSchedule: (roomId: string, date: string) => Order[]
  getDeskQueueLength: (deskId: string) => number
  rescheduleOrder: (orderId: string, newStartTime: string) => { success: boolean; message: string; roomId?: string }
  getOrderById: (orderId: string) => Order | undefined
  getRoomCleaningTasks: (roomId: string, date?: string) => CleaningTask[]
  getActiveCleaningTask: (roomId: string) => CleaningTask | null
}

function doPersist(state: { rooms: Room[]; orders: Order[]; frontDesks: FrontDesk[]; movies: Movie[]; cleaningTasks: CleaningTask[]; queueCounter: number }) {
  persistState({
    rooms: state.rooms,
    orders: state.orders,
    frontDesks: state.frontDesks,
    movies: state.movies,
    cleaningTasks: state.cleaningTasks,
    queueCounter: state.queueCounter,
  })
}

export const useCinemaStore = create<CinemaState>((set, get) => ({
  rooms: persisted?.rooms ?? defaultRooms,
  orders: persisted?.orders ?? [],
  frontDesks: persisted?.frontDesks ?? defaultFrontDesks,
  movies: persisted?.movies ?? defaultMovies,
  cleaningTasks: persisted?.cleaningTasks ?? [],
  queueCounter: persisted?.queueCounter ?? 0,

  addRoom: (room) =>
    set((state) => {
      const newState = { rooms: [...state.rooms, { ...room, id: uuidv4() }] }
      doPersist({ ...state, ...newState })
      return newState
    }),

  updateRoom: (id, updates) =>
    set((state) => {
      const newState = { rooms: state.rooms.map((r) => (r.id === id ? { ...r, ...updates } : r)) }
      doPersist({ ...state, ...newState })
      return newState
    }),

  deleteRoom: (id) =>
    set((state) => {
      const newState = { rooms: state.rooms.filter((r) => r.id !== id) }
      doPersist({ ...state, ...newState })
      return newState
    }),

  addMovie: (movie) =>
    set((state) => {
      const newState = { movies: [...state.movies, { ...movie, id: uuidv4() }] }
      doPersist({ ...state, ...newState })
      return newState
    }),

  updateMovie: (id, updates) =>
    set((state) => {
      const newState = { movies: state.movies.map((m) => (m.id === id ? { ...m, ...updates } : m)) }
      doPersist({ ...state, ...newState })
      return newState
    }),

  deleteMovie: (id) =>
    set((state) => {
      const newState = { movies: state.movies.filter((m) => m.id !== id) }
      doPersist({ ...state, ...newState })
      return newState
    }),

  addFrontDesk: (desk) =>
    set((state) => {
      const newState = { frontDesks: [...state.frontDesks, { ...desk, id: uuidv4() }] }
      doPersist({ ...state, ...newState })
      return newState
    }),

  updateFrontDesk: (id, updates) =>
    set((state) => {
      const newState = { frontDesks: state.frontDesks.map((d) => (d.id === id ? { ...d, ...updates } : d)) }
      doPersist({ ...state, ...newState })
      return newState
    }),

  deleteFrontDesk: (id) =>
    set((state) => {
      const newState = { frontDesks: state.frontDesks.filter((d) => d.id !== id) }
      doPersist({ ...state, ...newState })
      return newState
    }),

  createOrder: (order) => {
    const newCounter = get().queueCounter + 1
    const startTime = order.startTime ? dayjs(order.startTime) : null
    const isFutureBooking = startTime ? startTime.isAfter(dayjs()) : false
    const newOrder: Order = {
      ...order,
      id: uuidv4(),
      orderNo: `ORD${dayjs().format('YYYYMMDD')}${String(newCounter).padStart(3, '0')}`,
      status: 'queued',
      createdAt: dayjs().toISOString(),
      queueNumber: newCounter,
      roomId: null,
      frontDeskId: null,
      arrived: !isFutureBooking,
    }
    set((state) => {
      const newState = {
        orders: [...state.orders, newOrder],
        queueCounter: newCounter,
      }
      doPersist({ ...state, ...newState })
      return newState
    })

    if (!isFutureBooking) {
      get().autoAssignFrontDesk(newOrder.id)
    }

    return newOrder.id
  },

  assignRoomToOrder: (orderId, roomId) => {
    set((state) => {
      const order = state.orders.find((o) => o.id === orderId)
      const roomUpdates: Partial<Room> = {}
      if (order?.startTime) {
        const now = dayjs()
        const start = dayjs(order.startTime)
        if (start.isBefore(now) || start.isSame(now)) {
          roomUpdates.status = 'occupied'
        }
      }
      const newState = {
        orders: state.orders.map((o) =>
          o.id === orderId ? { ...o, roomId, status: 'assigned' as OrderStatus } : o
        ),
        rooms: state.rooms.map((r) =>
          r.id === roomId ? { ...r, ...roomUpdates } : r
        ),
      }
      doPersist({ ...state, ...newState })
      return newState
    })
  },

  assignFrontDeskToOrder: (orderId, frontDeskId) => {
    set((state) => {
      const newState = {
        orders: state.orders.map((o) =>
          o.id === orderId ? { ...o, frontDeskId } : o
        ),
      }
      doPersist({ ...state, ...newState })
      return newState
    })
  },

  startOrder: (orderId) => {
    set((state) => {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return state
      const newState = {
        orders: state.orders.map((o) =>
          o.id === orderId
            ? { ...o, status: 'playing' as OrderStatus, arrived: true }
            : o
        ),
        rooms: state.rooms.map((r) =>
          r.id === order.roomId ? { ...r, status: 'occupied' as RoomStatus } : r
        ),
        frontDesks: state.frontDesks.map((d) =>
          d.currentOrderId === null && order.frontDeskId === d.id
            ? { ...d, currentOrderId: orderId }
            : d
        ),
      }
      doPersist({ ...state, ...newState })
      return newState
    })
  },

  completeOrder: (orderId) => {
    set((state) => {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order || !order.roomId || !order.endTime) return state

      const hasMorePlayingInRoom = state.orders.some(
        (o) => o.roomId === order.roomId && o.id !== orderId && o.status === 'playing'
      )

      const newTask: CleaningTask | null = hasMorePlayingInRoom
        ? null
        : {
            id: uuidv4(),
            roomId: order.roomId,
            orderId: order.id,
            startTime: order.endTime,
            endTime: dayjs(order.endTime).add(DEFAULT_CLEANING_MINUTES, 'minute').toISOString(),
            status: 'pending',
            createdAt: dayjs().toISOString(),
          }

      const newState = {
        orders: state.orders.map((o) =>
          o.id === orderId ? { ...o, status: 'completed' as OrderStatus } : o
        ),
        rooms: state.rooms.map((r) =>
          r.id === order.roomId && !hasMorePlayingInRoom
            ? { ...r, status: 'cleaning' as RoomStatus }
            : r
        ),
        frontDesks: state.frontDesks.map((d) =>
          d.currentOrderId === orderId
            ? { ...d, currentOrderId: null, servedToday: d.servedToday + 1 }
            : d
        ),
        cleaningTasks: newTask ? [...state.cleaningTasks, newTask] : state.cleaningTasks,
      }
      doPersist({ ...state, ...newState })
      return newState
    })
  },

  startCleaning: (taskId) => {
    set((state) => {
      const task = state.cleaningTasks.find((t) => t.id === taskId)
      if (!task || task.status !== 'pending') return state
      const newState = {
        cleaningTasks: state.cleaningTasks.map((t) =>
          t.id === taskId ? { ...t, status: 'in_progress' as CleaningStatus } : t
        ),
      }
      doPersist({ ...state, ...newState })
      return newState
    })
  },

  completeCleaningTask: (taskId) => {
    set((state) => {
      const task = state.cleaningTasks.find((t) => t.id === taskId)
      if (!task || task.status === 'done') return state
      const hasMorePendingOrInProgress = state.cleaningTasks.some(
        (t) => t.roomId === task.roomId && t.id !== taskId && t.status !== 'done'
      )
      const newState = {
        cleaningTasks: state.cleaningTasks.map((t) =>
          t.id === taskId
            ? { ...t, status: 'done' as CleaningStatus, endTime: dayjs().toISOString() }
            : t
        ),
        rooms: state.rooms.map((r) =>
          r.id === task.roomId && !hasMorePendingOrInProgress
            ? { ...r, status: 'idle' as RoomStatus }
            : r
        ),
      }
      doPersist({ ...state, ...newState })
      return newState
    })
  },

  cancelOrder: (orderId) => {
    set((state) => {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return state
      const roomCurrentOrders = state.orders.filter(
        (o) => o.roomId === order.roomId && o.id !== orderId && (o.status === 'playing' || o.status === 'assigned' || o.status === 'queued')
      )
      let newRoomStatus: RoomStatus = 'idle'
      if (roomCurrentOrders.some((o) => o.status === 'playing')) {
        newRoomStatus = 'occupied'
      }
      const roomWasOccupied = order.status === 'playing'
      if (roomWasOccupied && !roomCurrentOrders.some((o) => o.status === 'playing')) {
        newRoomStatus = 'cleaning'
        const newTask: CleaningTask = {
          id: uuidv4(),
          roomId: order.roomId!,
          orderId: order.id,
          startTime: dayjs().toISOString(),
          endTime: dayjs().add(DEFAULT_CLEANING_MINUTES, 'minute').toISOString(),
          status: 'pending',
          createdAt: dayjs().toISOString(),
        }
        const newState = {
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, status: 'cancelled' as OrderStatus } : o
          ),
          rooms: state.rooms.map((r) =>
            r.id === order.roomId ? { ...r, status: newRoomStatus } : r
          ),
          cleaningTasks: [...state.cleaningTasks, newTask],
        }
        doPersist({ ...state, ...newState })
        return newState
      }
      const newState = {
        orders: state.orders.map((o) =>
          o.id === orderId ? { ...o, status: 'cancelled' as OrderStatus } : o
        ),
        rooms: state.rooms.map((r) =>
          r.id === order.roomId ? { ...r, status: newRoomStatus } : r
        ),
      }
      doPersist({ ...state, ...newState })
      return newState
    })
  },

  markArrived: (orderId) => {
    set((state) => {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order || order.arrived) return state
      const newState = {
        orders: state.orders.map((o) =>
          o.id === orderId ? { ...o, arrived: true } : o
        ),
      }
      doPersist({ ...state, ...newState })
      return newState
    })

    const order = get().orders.find((o) => o.id === orderId)
    if (order && !order.frontDeskId) {
      get().autoAssignFrontDesk(orderId)
    }
  },

  findBestRoom: (duration, peopleCount, preferredStartTime, excludeOrderId, preferRoomId) => {
    const { rooms, orders, cleaningTasks } = get()
    const start = preferredStartTime ? dayjs(preferredStartTime) : dayjs()
    const end = start.add(duration, 'minute')
    const now = dayjs()
    const isFutureBooking = start.isAfter(now)

    const candidateRooms = rooms.filter((r) => {
      if (r.capacity < peopleCount) return false
      if (r.status === 'maintenance') return false
      if (!isFutureBooking) {
        return r.status === 'idle'
      }
      return true
    })

    if (candidateRooms.length === 0) return null

    const roomScores = candidateRooms.map((room) => {
      const conflictingOrders = orders.filter(
        (o) =>
          o.roomId === room.id &&
          o.id !== excludeOrderId &&
          o.status !== 'completed' &&
          o.status !== 'cancelled' &&
          o.startTime &&
          o.endTime &&
          dayjs(o.startTime).isBefore(end) &&
          dayjs(o.endTime).isAfter(start)
      )

      const conflictingCleanings = cleaningTasks.filter(
        (t) =>
          t.roomId === room.id &&
          t.status !== 'done' &&
          dayjs(t.startTime).isBefore(end) &&
          dayjs(t.endTime).isAfter(start)
      )

      if (conflictingOrders.length > 0 || conflictingCleanings.length > 0) {
        return { room, score: -1, canFit: false, startTime: start.toISOString(), endTime: end.toISOString() }
      }

      const nextOrderAfter = orders
        .filter(
          (o) =>
            o.roomId === room.id &&
            o.id !== excludeOrderId &&
            o.status !== 'completed' &&
            o.status !== 'cancelled' &&
            o.startTime &&
            dayjs(o.startTime).isAfter(end)
        )
        .sort((a, b) => dayjs(a.startTime!).diff(dayjs(b.startTime!)))

      const gapUntilNext = nextOrderAfter.length > 0
        ? dayjs(nextOrderAfter[0].startTime!).diff(end, 'minute')
        : 9999

      const prevOrderBefore = orders
        .filter(
          (o) =>
            o.roomId === room.id &&
            o.id !== excludeOrderId &&
            o.status !== 'completed' &&
            o.status !== 'cancelled' &&
            o.endTime &&
            dayjs(o.endTime).isBefore(start)
        )
        .sort((a, b) => dayjs(b.endTime!).diff(dayjs(a.endTime!)))

      const gapFromPrev = prevOrderBefore.length > 0
        ? start.diff(dayjs(prevOrderBefore[0].endTime!), 'minute')
        : 9999

      const minGap = Math.min(gapUntilNext, gapFromPrev)
      const capacityFit = room.capacity - peopleCount
      let score = capacityFit * 100 + Math.min(minGap, 600)

      if (preferRoomId && room.id === preferRoomId) {
        score -= 50
      }

      return { room, score, canFit: true, startTime: start.toISOString(), endTime: end.toISOString() }
    })

    const validRooms = roomScores.filter((r) => r.canFit)
    if (validRooms.length === 0) return null

    validRooms.sort((a, b) => a.score - b.score)
    return { room: validRooms[0].room, startTime: validRooms[0].startTime, endTime: validRooms[0].endTime }
  },

  autoAssignRoom: (orderId) => {
    const order = get().orders.find((o) => o.id === orderId)
    if (!order) return null

    const result = get().findBestRoom(order.duration, order.peopleCount, order.startTime)
    if (result) {
      set((state) => {
        const newState = {
          orders: state.orders.map((o) =>
            o.id === orderId
              ? { ...o, roomId: result.room.id, status: 'assigned' as OrderStatus, startTime: result.startTime, endTime: result.endTime }
              : o
          ),
        }
        doPersist({ ...state, ...newState })
        return newState
      })
      return result.room.id
    }
    return null
  },

  getDeskQueueLength: (deskId) => {
    const { orders } = get()
    return orders.filter(
      (o) =>
        o.frontDeskId === deskId &&
        o.arrived &&
        (o.status === 'queued' || o.status === 'assigned')
    ).length
  },

  getLeastBusyFrontDesk: () => {
    const { frontDesks, orders } = get()
    const activeDesks = frontDesks.filter((d) => d.status === 'active')
    if (activeDesks.length === 0) return null

    const desksWithQueue = activeDesks.map((desk) => {
      const queueLength = orders.filter(
        (o) =>
          o.frontDeskId === desk.id &&
          o.arrived &&
          (o.status === 'queued' || o.status === 'assigned')
      ).length
      const isServing = orders.some(
        (o) => o.frontDeskId === desk.id && o.status === 'playing'
      )
      return { desk, queueLength, isServing, servedToday: desk.servedToday }
    })

    desksWithQueue.sort((a, b) => {
      if (a.queueLength !== b.queueLength) return a.queueLength - b.queueLength
      if (a.isServing !== b.isServing) return a.isServing ? 1 : -1
      return a.servedToday - b.servedToday
    })

    return desksWithQueue[0].desk
  },

  autoAssignFrontDesk: (orderId) => {
    const desk = get().getLeastBusyFrontDesk()
    if (desk) {
      set((state) => {
        const newState = {
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, frontDeskId: desk.id } : o
          ),
        }
        doPersist({ ...state, ...newState })
        return newState
      })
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
        (o) =>
          o.frontDeskId === desk.id &&
          o.arrived &&
          (o.status === 'queued' || o.status === 'assigned')
      ).length
      const isServing = orders.some(
        (o) => o.frontDeskId === desk.id && o.status === 'playing'
      )
      return { desk, queueLength, totalLoad: queueLength + (isServing ? 1 : 0) }
    })

    desksWithQueue.sort((a, b) => b.totalLoad - a.totalLoad)
    const busiest = desksWithQueue[0]
    const leastBusy = desksWithQueue[desksWithQueue.length - 1]

    if (busiest.totalLoad - leastBusy.totalLoad >= 2) {
      const transferOrder = orders.find(
        (o) =>
          o.frontDeskId === busiest.desk.id &&
          o.arrived &&
          (o.status === 'queued' || o.status === 'assigned')
      )
      if (transferOrder) {
        set((state) => {
          const newState = {
            orders: state.orders.map((o) =>
              o.id === transferOrder.id
                ? { ...o, frontDeskId: leastBusy.desk.id }
                : o
            ),
          }
          doPersist({ ...state, ...newState })
          return newState
        })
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
        o.status !== 'cancelled' &&
        dayjs(o.startTime).isBefore(endOfDay) &&
        dayjs(o.endTime).isAfter(startOfDay)
    )
  },

  getOrderById: (orderId) => {
    return get().orders.find((o) => o.id === orderId)
  },

  getRoomCleaningTasks: (roomId, date) => {
    const { cleaningTasks } = get()
    let tasks = cleaningTasks.filter((t) => t.roomId === roomId)
    if (date) {
      const startOfDay = dayjs(date).startOf('day')
      const endOfDay = dayjs(date).endOf('day')
      tasks = tasks.filter(
        (t) =>
          dayjs(t.startTime).isBefore(endOfDay) &&
          dayjs(t.endTime).isAfter(startOfDay)
      )
    }
    return tasks
  },

  getActiveCleaningTask: (roomId) => {
    const { cleaningTasks } = get()
    return cleaningTasks
      .filter((t) => t.roomId === roomId && t.status !== 'done')
      .sort((a, b) => dayjs(a.startTime).diff(dayjs(b.startTime)))[0] || null
  },

  rescheduleOrder: (orderId, newStartTime) => {
    const { orders, findBestRoom } = get()
    const order = orders.find((o) => o.id === orderId)

    if (!order) {
      return { success: false, message: '订单不存在' }
    }
    if (order.status === 'playing') {
      return { success: false, message: '观影中的订单不能改期' }
    }
    if (order.status === 'completed' || order.status === 'cancelled') {
      return { success: false, message: '已完成或已取消的订单不能改期' }
    }

    const oldRoomId = order.roomId
    const result = findBestRoom(order.duration, order.peopleCount, newStartTime, orderId, oldRoomId ?? undefined)

    if (!result) {
      return { success: false, message: '新时段没有可用包间' }
    }

    set((state) => {
      const newState = {
        orders: state.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                roomId: result.room.id,
                startTime: result.startTime,
                endTime: result.endTime,
                status: 'assigned' as OrderStatus,
              }
            : o
        ),
      }
      doPersist({ ...state, ...newState })
      return newState
    })

    return {
      success: true,
      message: `改期成功，新包间：${result.room.name}`,
      roomId: result.room.id,
    }
  },
}))
