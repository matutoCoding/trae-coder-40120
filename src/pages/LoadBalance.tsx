import { useState } from 'react'
import { useCinemaStore } from '../store/cinemaStore'
import styles from '../styles/LoadBalance.module.css'

function LoadBalance() {
  const {
    frontDesks,
    orders,
    balanceFrontDeskLoad,
    addFrontDesk,
    updateFrontDesk,
    deleteFrontDesk,
  } = useCinemaStore()

  const [showAddModal, setShowAddModal] = useState(false)
  const [newDeskName, setNewDeskName] = useState('')
  const [balanceLog, setBalanceLog] = useState<string[]>([])

  const getDeskStats = () => {
    return frontDesks.map((desk) => {
      const queueLength = orders.filter(
        (o) =>
          o.frontDeskId === desk.id &&
          o.arrived &&
          (o.status === 'queued' || o.status === 'assigned')
      ).length
      const serving = orders.some(
        (o) => o.frontDeskId === desk.id && o.status === 'playing'
      )
      const totalLoad = queueLength + (serving ? 1 : 0)
      return {
        ...desk,
        queueLength,
        serving,
        totalLoad,
      }
    })
  }

  const deskStats = getDeskStats()
  const maxLoad = Math.max(...deskStats.map((d) => d.totalLoad), 1)
  const avgLoad = deskStats.length > 0
    ? deskStats.reduce((sum, d) => sum + d.totalLoad, 0) / deskStats.length
    : 0

  const totalQueue = deskStats.reduce((sum, d) => sum + d.queueLength, 0)
  const activeDesks = frontDesks.filter((d) => d.status === 'active').length

  const balanceDeviation = deskStats.length > 1
    ? Math.max(...deskStats.map((d) => Math.abs(d.totalLoad - avgLoad)))
    : 0

  const handleBalance = () => {
    const result = balanceFrontDeskLoad()
    if (result) {
      const log = `[${new Date().toLocaleTimeString()}] 调剂: 订单 ${result.orderId.slice(-6)} 从 ${result.from} → ${result.to}`
      setBalanceLog([log, ...balanceLog].slice(0, 10))
    }
  }

  const handleAddDesk = () => {
    if (!newDeskName.trim()) {
      alert('请输入前台名称')
      return
    }
    addFrontDesk({
      name: newDeskName,
      status: 'active',
      currentOrderId: null,
      servedToday: 0,
    })
    setNewDeskName('')
    setShowAddModal(false)
  }

  const getLoadColor = (load: number, max: number) => {
    const ratio = load / max
    if (ratio < 0.4) return '#10b981'
    if (ratio < 0.7) return '#f59e0b'
    return '#ef4444'
  }

  return (
    <div className={styles.container}>
      <h2 className={styles.pageTitle}>负载均衡中心</h2>

      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>🏢</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{activeDesks}</div>
            <div className={styles.statLabel}>在岗前台</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📋</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{totalQueue}</div>
            <div className={styles.statLabel}>总排队数</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>⚖️</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{avgLoad.toFixed(1)}</div>
            <div className={styles.statLabel}>平均负载</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            {balanceDeviation <= 1 ? '✅' : '⚠️'}
          </div>
          <div className={styles.statContent}>
            <div
              className={styles.statValue}
              style={{
                color: balanceDeviation <= 1 ? '#10b981' : '#f59e0b',
              }}
            >
              {balanceDeviation}
            </div>
            <div className={styles.statLabel}>负载偏差</div>
          </div>
        </div>
      </div>

      <div className={styles.mainContent}>
        <div className={styles.leftPanel}>
          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <h3 className={styles.panelTitle}>前台负载分布</h3>
              <div className={styles.panelActions}>
                <button
                  className={styles.balanceBtn}
                  onClick={handleBalance}
                  disabled={balanceDeviation < 2}
                >
                  🔄 自动均衡
                </button>
                <button
                  className={styles.addBtn}
                  onClick={() => setShowAddModal(true)}
                >
                  + 新增前台
                </button>
              </div>
            </div>

            <div className={styles.loadBars}>
              {deskStats.map((desk) => (
                <div key={desk.id} className={styles.loadBarItem}>
                  <div className={styles.loadBarHeader}>
                    <div className={styles.deskInfo}>
                      <span className={styles.deskName}>{desk.name}</span>
                      <span
                        className={`${styles.deskStatus} ${
                          desk.status === 'active'
                            ? styles.active
                            : styles.inactive
                        }`}
                      >
                        {desk.status === 'active' ? '在岗' : '离岗'}
                      </span>
                    </div>
                    <div className={styles.loadNumbers}>
                      <span className={styles.loadValue}>
                        {desk.totalLoad} 人
                      </span>
                    </div>
                  </div>
                  <div className={styles.loadBarTrack}>
                    <div
                      className={styles.loadBarFill}
                      style={{
                        width: `${(desk.totalLoad / Math.max(maxLoad, 1)) * 100}%`,
                        background: `linear-gradient(90deg, ${getLoadColor(
                          desk.totalLoad,
                          maxLoad
                        )}, ${getLoadColor(desk.totalLoad, maxLoad)}dd)`,
                      }}
                    ></div>
                  </div>
                  <div className={styles.loadDetails}>
                    <span>排队: {desk.queueLength}</span>
                    <span>服务中: {desk.serving ? 1 : 0}</span>
                    <span>今日服务: {desk.servedToday}</span>
                  </div>
                  {desk.status === 'active' && (
                    <div className={styles.deskActions}>
                      <button
                        className={styles.smallBtn}
                        onClick={() =>
                          updateFrontDesk(desk.id, { status: 'inactive' })
                        }
                      >
                        设为离岗
                      </button>
                      <button
                        className={`${styles.smallBtn} ${styles.danger}`}
                        onClick={() => {
                          if (confirm('确定删除该前台吗？')) deleteFrontDesk(desk.id)
                        }}
                      >
                        删除
                      </button>
                    </div>
                  )}
                  {desk.status === 'inactive' && (
                    <div className={styles.deskActions}>
                      <button
                        className={styles.smallBtn}
                        onClick={() =>
                          updateFrontDesk(desk.id, { status: 'active' })
                        }
                      >
                        设为在岗
                      </button>
                      <button
                        className={`${styles.smallBtn} ${styles.danger}`}
                        onClick={() => {
                          if (confirm('确定删除该前台吗？')) deleteFrontDesk(desk.id)
                        }}
                      >
                        删除
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>均衡策略说明</h3>
            <div className={styles.strategyList}>
              <div className={styles.strategyItem}>
                <div className={styles.strategyIcon}>🎯</div>
                <div className={styles.strategyContent}>
                  <h4>最小负载优先</h4>
                  <p>新顾客自动分配到当前排队最少的前台</p>
                </div>
              </div>
              <div className={styles.strategyItem}>
                <div className={styles.strategyIcon}>🔄</div>
                <div className={styles.strategyContent}>
                  <h4>跨窗口调剂</h4>
                  <p>当前台排队差≥2人时，自动将末尾顾客调剂到空闲前台</p>
                </div>
              </div>
              <div className={styles.strategyItem}>
                <div className={styles.strategyIcon}>📊</div>
                <div className={styles.strategyContent}>
                  <h4>动态调整</h4>
                  <p>根据前台在岗状态实时调整均衡策略</p>
                </div>
              </div>
              <div className={styles.strategyItem}>
                <div className={styles.strategyIcon}>⚡</div>
                <div className={styles.strategyContent}>
                  <h4>负载预测</h4>
                  <p>结合历史服务时长预测各前台等待时间</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.rightPanel}>
          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>调剂日志</h3>
            <div className={styles.balanceLog}>
              {balanceLog.length === 0 ? (
                <div className={styles.emptyLog}>
                  <span className={styles.emptyIcon}>📝</span>
                  <p>暂无调剂记录</p>
                  <p className={styles.emptyHint}>
                    当各前台负载不均衡时，系统会自动进行跨窗口调剂
                  </p>
                </div>
              ) : (
                balanceLog.map((log, idx) => (
                  <div key={idx} className={styles.logItem}>
                    <span className={styles.logDot}></span>
                    <span className={styles.logText}>{log}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>负载热力图</h3>
            <div className={styles.heatmap}>
              {deskStats.map((desk) => (
                <div key={desk.id} className={styles.heatmapRow}>
                  <span className={styles.heatmapLabel}>{desk.name}</span>
                  <div className={styles.heatmapBlocks}>
                    {Array.from({ length: 8 }, (_, i) => (
                      <div
                        key={i}
                        className={styles.heatmapBlock}
                        style={{
                          background:
                            i < desk.totalLoad
                              ? getLoadColor(desk.totalLoad, maxLoad)
                              : '#f3f4f6',
                          opacity: i < desk.totalLoad ? 0.3 + (i + 1) * 0.1 : 1,
                        }}
                      ></div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className={styles.heatmapLegend}>
              <span>低负载</span>
              <div className={styles.legendGradient}></div>
              <span>高负载</span>
            </div>
          </div>

          <div className={`${styles.panel} ${styles.tipPanel}`}>
            <div className={styles.tipIcon}>💡</div>
            <div className={styles.tipContent}>
              <h4>均衡提示</h4>
              {balanceDeviation < 2 ? (
                <p>
                  当前各前台负载均衡，顾客等待时间均匀。
                  建议保持 {activeDesks} 个前台在岗。
                </p>
              ) : (
                <p>
                  当前负载偏差较大（{balanceDeviation}人），建议点击「自动均衡」
                  或增开前台窗口以提升顾客体验。
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {showAddModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>新增前台</h3>
              <button
                className={styles.closeBtn}
                onClick={() => setShowAddModal(false)}
              >
                ×
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.formGroup}>
                <label>前台名称</label>
                <input
                  type="text"
                  value={newDeskName}
                  onChange={(e) => setNewDeskName(e.target.value)}
                  placeholder="例如：4号前台"
                  className={styles.formInput}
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
              <button className={styles.submitBtn} onClick={handleAddDesk}>
                创建
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default LoadBalance
