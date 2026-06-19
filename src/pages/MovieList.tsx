import { useState } from 'react'
import { useCinemaStore } from '../store/cinemaStore'
import styles from '../styles/MovieList.module.css'

function MovieList() {
  const { movies, addMovie, updateMovie, deleteMovie } = useCinemaStore()
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingMovie, setEditingMovie] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedGenre, setSelectedGenre] = useState('全部')
  const [formData, setFormData] = useState({
    title: '',
    duration: 120,
    genre: '剧情',
    rating: 8.0,
    year: 2024,
    description: '',
    cover: '',
  })

  const genres = ['全部', '剧情', '科幻', '爱情', '动画', '喜剧', '动作', '悬疑', '恐怖']

  const filteredMovies = movies.filter((m) => {
    const matchSearch =
      m.title.toLowerCase().includes(searchTerm.toLowerCase())
    const matchGenre = selectedGenre === '全部' || m.genre === selectedGenre
    return matchSearch && matchGenre
  })

  const handleAddMovie = () => {
    setEditingMovie(null)
    setFormData({
      title: '',
      duration: 120,
      genre: '剧情',
      rating: 8.0,
      year: 2024,
      description: '',
      cover: '',
    })
    setShowAddModal(true)
  }

  const handleEditMovie = (movie: any) => {
    setEditingMovie(movie)
    setFormData({
      title: movie.title,
      duration: movie.duration,
      genre: movie.genre,
      rating: movie.rating,
      year: movie.year,
      description: movie.description,
      cover: movie.cover,
    })
    setShowAddModal(true)
  }

  const handleSubmit = () => {
    if (!formData.title.trim()) {
      alert('请输入影片名称')
      return
    }

    if (editingMovie) {
      updateMovie(editingMovie.id, { ...formData })
    } else {
      addMovie({ ...formData })
    }
    setShowAddModal(false)
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return hours > 0 ? `${hours}小时${mins}分钟` : `${mins}分钟`
  }

  const getGenreColor = (genre: string) => {
    const colors: Record<string, string> = {
      剧情: '#6366f1',
      科幻: '#8b5cf6',
      爱情: '#ec4899',
      动画: '#10b981',
      喜剧: '#f59e0b',
      动作: '#ef4444',
      悬疑: '#6b7280',
      恐怖: '#1f2937',
    }
    return colors[genre] || '#6366f1'
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.pageTitle}>片源点播清单</h2>
        <button className={styles.addBtn} onClick={handleAddMovie}>
          + 新增片源
        </button>
      </div>

      <div className={styles.filterBar}>
        <div className={styles.searchBox}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            type="text"
            placeholder="搜索影片名称..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        <div className={styles.genreFilter}>
          {genres.map((genre) => (
            <button
              key={genre}
              className={`${styles.genreBtn} ${
                selectedGenre === genre ? styles.active : ''
              }`}
              onClick={() => setSelectedGenre(genre)}
            >
              {genre}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.statsRow}>
        <div className={styles.statItem}>
          <span className={styles.statValue}>{movies.length}</span>
          <span className={styles.statLabel}>总片源数</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statValue}>{filteredMovies.length}</span>
          <span className={styles.statLabel}>筛选结果</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statValue}>
            {movies.length > 0
              ? (
                  movies.reduce((sum, m) => sum + m.duration, 0) / 60
                ).toFixed(0)
              : 0}
            h
          </span>
          <span className={styles.statLabel}>总时长</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statValue}>
            {movies.length > 0
              ? (
                  movies.reduce((sum, m) => sum + m.rating, 0) / movies.length
                ).toFixed(1)
              : 0}
          </span>
          <span className={styles.statLabel}>平均评分</span>
        </div>
      </div>

      <div className={styles.movieGrid}>
        {filteredMovies.map((movie) => (
          <div key={movie.id} className={styles.movieCard}>
            <div
              className={styles.movieCover}
              style={{
                background: `linear-gradient(135deg, ${getGenreColor(
                  movie.genre
                )}40, ${getGenreColor(movie.genre)}80)`,
              }}
            >
              <span className={styles.coverIcon}>🎬</span>
              <span
                className={styles.genreTag}
                style={{ background: getGenreColor(movie.genre) }}
              >
                {movie.genre}
              </span>
              <span className={styles.durationTag}>
                {formatDuration(movie.duration)}
              </span>
            </div>
            <div className={styles.movieInfo}>
              <div className={styles.movieHeader}>
                <h3 className={styles.movieTitle}>{movie.title}</h3>
                <span className={styles.movieYear}>{movie.year}</span>
              </div>
              <div className={styles.movieMeta}>
                <span className={styles.rating}>
                  ⭐ {movie.rating.toFixed(1)}
                </span>
                <span className={styles.runtime}>
                  {formatDuration(movie.duration)}
                </span>
              </div>
              <p className={styles.movieDesc}>
                {movie.description.length > 60
                  ? movie.description.slice(0, 60) + '...'
                  : movie.description}
              </p>
              <div className={styles.movieActions}>
                <button
                  className={styles.editBtn}
                  onClick={() => handleEditMovie(movie)}
                >
                  编辑
                </button>
                <button
                  className={styles.deleteBtn}
                  onClick={() => {
                    if (confirm(`确定删除《${movie.title}》吗？`))
                      deleteMovie(movie.id)
                  }}
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredMovies.length === 0 && (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>🎥</span>
          <h3>暂无片源</h3>
          <p>点击右上角按钮添加新片源</p>
        </div>
      )}

      {showAddModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>{editingMovie ? '编辑片源' : '新增片源'}</h3>
              <button
                className={styles.closeBtn}
                onClick={() => setShowAddModal(false)}
              >
                ×
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.formGroup}>
                <label>影片名称</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="请输入影片名称"
                  className={styles.formInput}
                />
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>类型</label>
                  <select
                    value={formData.genre}
                    onChange={(e) =>
                      setFormData({ ...formData, genre: e.target.value })
                    }
                    className={styles.formInput}
                  >
                    {genres
                      .filter((g) => g !== '全部')
                      .map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label>年份</label>
                  <input
                    type="number"
                    min="1900"
                    max="2030"
                    value={formData.year}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        year: parseInt(e.target.value) || 2024,
                      })
                    }
                    className={styles.formInput}
                  />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>片长（分钟）</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.duration}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        duration: parseInt(e.target.value) || 1,
                      })
                    }
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>评分</label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="0.1"
                    value={formData.rating}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        rating: parseFloat(e.target.value) || 0,
                      })
                    }
                    className={styles.formInput}
                  />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label>简介</label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="请输入影片简介"
                  className={styles.formTextarea}
                  rows={4}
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
                {editingMovie ? '保存修改' : '添加片源'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MovieList
