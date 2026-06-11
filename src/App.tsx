import { useEffect, useMemo, useState } from 'react'
import './App.css'

type Page = 'dashboard' | 'daily' | 'monthly' | 'yearly'

type ModalType = 'daily' | 'monthTask' | 'yearly' | null

type Quadrant = 'importantUrgent' | 'importantNotUrgent' | 'notImportantUrgent' | 'notImportantNotUrgent'

type DailyTask = {
  id: string
  title: string
  detail: string
  done: boolean
  date: string
  reviewTime: string
  quadrant: Quadrant
}

type MonthTask = {
  id: string
  title: string
  detail: string
  done: boolean
  reviewTime: string
}

type MonthPlan = {
  month: number
  tasks: MonthTask[]
}

type YearlyGoal = {
  id: string
  title: string
  detail: string
  progress: number
  reviewTime: string
  createdAt: string
}

type Review = {
  id: string
  content: string
  createdAt: string
}

function createId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return String(Date.now() + Math.random())
}

function todayString() {
  return new Date().toISOString().slice(0, 10)
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function createDefaultMonthPlans(): MonthPlan[] {
  return Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    tasks: [],
  }))
}

const quadrantLabels: Record<Quadrant, string> = {
  importantUrgent: '重要且紧急',
  importantNotUrgent: '重要不紧急',
  notImportantUrgent: '不重要但紧急',
  notImportantNotUrgent: '不重要不紧急',
}

export default function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [modalType, setModalType] = useState<ModalType>(null)
  const [selectedMonth, setSelectedMonth] = useState(1)

  const [dailyTasks, setDailyTasks] = useState<DailyTask[]>(() =>
    readStorage<DailyTask[]>('openplan-daily-tasks', []),
  )

  const [monthPlans, setMonthPlans] = useState<MonthPlan[]>(() =>
    readStorage<MonthPlan[]>('openplan-month-plans', createDefaultMonthPlans()),
  )

  const [yearlyGoals, setYearlyGoals] = useState<YearlyGoal[]>(() =>
    readStorage<YearlyGoal[]>('openplan-yearly-goals', []),
  )

  const [reviews, setReviews] = useState<Review[]>(() =>
    readStorage<Review[]>('openplan-reviews', []),
  )

  const [dailyTitleDraft, setDailyTitleDraft] = useState('')
  const [dailyDetailDraft, setDailyDetailDraft] = useState('')
  const [dailyReviewTimeDraft, setDailyReviewTimeDraft] = useState('21:30')

  const [monthTitleDraft, setMonthTitleDraft] = useState('')
  const [monthDetailDraft, setMonthDetailDraft] = useState('')
  const [monthReviewTimeDraft, setMonthReviewTimeDraft] = useState('21:30')

  const [yearlyTitleDraft, setYearlyTitleDraft] = useState('')
  const [yearlyDetailDraft, setYearlyDetailDraft] = useState('')
  const [yearlyReviewTimeDraft, setYearlyReviewTimeDraft] = useState('21:30')

  useEffect(() => {
    localStorage.setItem('openplan-daily-tasks', JSON.stringify(dailyTasks))
  }, [dailyTasks])

  useEffect(() => {
    localStorage.setItem('openplan-month-plans', JSON.stringify(monthPlans))
  }, [monthPlans])

  useEffect(() => {
    localStorage.setItem('openplan-yearly-goals', JSON.stringify(yearlyGoals))
  }, [yearlyGoals])

  useEffect(() => {
    localStorage.setItem('openplan-reviews', JSON.stringify(reviews))
  }, [reviews])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentTime = new Date().toTimeString().slice(0, 5)
      const today = todayString()

      dailyTasks.forEach((task) => {
        const key = `openplan-reminded-daily-${task.id}-${today}`
        if (task.reviewTime === currentTime && !localStorage.getItem(key)) {
          alert(`OpenPlan 复盘提醒：${task.title}`)
          localStorage.setItem(key, 'true')
        }
      })

      monthPlans.forEach((plan) => {
        plan.tasks.forEach((task) => {
          const key = `openplan-reminded-month-${plan.month}-${task.id}-${today}`
          if (task.reviewTime === currentTime && !localStorage.getItem(key)) {
            alert(`OpenPlan ${plan.month} 月复盘提醒：${task.title}`)
            localStorage.setItem(key, 'true')
          }
        })
      })

      yearlyGoals.forEach((goal) => {
        const key = `openplan-reminded-year-${goal.id}-${today}`
        if (goal.reviewTime === currentTime && !localStorage.getItem(key)) {
          alert(`OpenPlan 年度目标复盘提醒：${goal.title}`)
          localStorage.setItem(key, 'true')
        }
      })
    }, 30 * 1000)

    return () => window.clearInterval(timer)
  }, [dailyTasks, monthPlans, yearlyGoals])

  const completedTasks = dailyTasks.filter((task) => task.done).length

  const completionRate = useMemo(() => {
    if (dailyTasks.length === 0) return 0
    return Math.round((completedTasks / dailyTasks.length) * 100)
  }, [dailyTasks.length, completedTasks])

  const selectedMonthPlan = monthPlans.find((plan) => plan.month === selectedMonth)

  const monthlyTaskTotal = monthPlans.reduce((sum, plan) => sum + plan.tasks.length, 0)

  const monthlyDoneTotal = monthPlans.reduce(
    (sum, plan) => sum + plan.tasks.filter((task) => task.done).length,
    0,
  )

  const yearlyAverageProgress = useMemo(() => {
    if (yearlyGoals.length === 0) return 0
    const total = yearlyGoals.reduce((sum, goal) => sum + goal.progress, 0)
    return Math.round(total / yearlyGoals.length)
  }, [yearlyGoals])

  function resetModalDrafts() {
    setDailyTitleDraft('')
    setDailyDetailDraft('')
    setDailyReviewTimeDraft('21:30')

    setMonthTitleDraft('')
    setMonthDetailDraft('')
    setMonthReviewTimeDraft('21:30')

    setYearlyTitleDraft('')
    setYearlyDetailDraft('')
    setYearlyReviewTimeDraft('21:30')
  }

  function openModal(type: ModalType) {
    setModalType(type)
  }

  function closeModal() {
    setModalType(null)
    resetModalDrafts()
  }

  function addReview(content: string) {
    const newReview: Review = {
      id: createId(),
      content,
      createdAt: new Date().toISOString(),
    }

    setReviews((prev) => [newReview, ...prev])
  }

  function confirmModal() {
    if (modalType === 'daily') {
      const title = dailyTitleDraft.trim()
      const detail = dailyDetailDraft.trim()

      if (!title) {
        alert('请输入日计划标题')
        return
      }

      const newTask: DailyTask = {
        id: createId(),
        title,
        detail,
        done: false,
        date: todayString(),
        reviewTime: dailyReviewTimeDraft,
        quadrant: 'importantNotUrgent',
      }

      setDailyTasks((prev) => [newTask, ...prev])
      addReview(`新增日计划：${title}${detail ? `\n详细内容：${detail}` : ''}`)
      closeModal()
      return
    }

    if (modalType === 'monthTask') {
      const title = monthTitleDraft.trim()
      const detail = monthDetailDraft.trim()

      if (!title) {
        alert('请输入月计划事项标题')
        return
      }

      const newTask: MonthTask = {
        id: createId(),
        title,
        detail,
        done: false,
        reviewTime: monthReviewTimeDraft,
      }

      setMonthPlans((prev) =>
        prev.map((plan) =>
          plan.month === selectedMonth
            ? { ...plan, tasks: [newTask, ...plan.tasks] }
            : plan,
        ),
      )

      addReview(`新增 ${selectedMonth} 月计划：${title}${detail ? `\n详细内容：${detail}` : ''}`)
      closeModal()
      return
    }

    if (modalType === 'yearly') {
      const title = yearlyTitleDraft.trim()
      const detail = yearlyDetailDraft.trim()

      if (!title) {
        alert('请输入年度目标标题')
        return
      }

      const newGoal: YearlyGoal = {
        id: createId(),
        title,
        detail,
        progress: 0,
        reviewTime: yearlyReviewTimeDraft,
        createdAt: new Date().toISOString(),
      }

      setYearlyGoals((prev) => [newGoal, ...prev])
      addReview(`新增年度目标：${title}${detail ? `\n详细内容：${detail}` : ''}`)
      closeModal()
    }
  }

  function toggleDailyTask(id: string) {
    setDailyTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task,
      ),
    )
  }

  function deleteDailyTask(id: string) {
    setDailyTasks((prev) => prev.filter((task) => task.id !== id))
  }

  function moveTaskToQuadrant(id: string, quadrant: Quadrant) {
    setDailyTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, quadrant } : task,
      ),
    )
  }

  function handleDragStart(taskId: string, event: React.DragEvent<HTMLButtonElement>) {
    event.dataTransfer.setData('text/plain', taskId)
  }

  function handleDrop(quadrant: Quadrant, event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault()
    const taskId = event.dataTransfer.getData('text/plain')
    if (taskId) moveTaskToQuadrant(taskId, quadrant)
  }

  function toggleMonthTask(month: number, taskId: string) {
    setMonthPlans((prev) =>
      prev.map((plan) =>
        plan.month === month
          ? {
              ...plan,
              tasks: plan.tasks.map((task) =>
                task.id === taskId ? { ...task, done: !task.done } : task,
              ),
            }
          : plan,
      ),
    )
  }

  function deleteMonthTask(month: number, taskId: string) {
    setMonthPlans((prev) =>
      prev.map((plan) =>
        plan.month === month
          ? {
              ...plan,
              tasks: plan.tasks.filter((task) => task.id !== taskId),
            }
          : plan,
      ),
    )
  }

  function updateYearlyProgress(id: string, progress: number) {
    setYearlyGoals((prev) =>
      prev.map((goal) =>
        goal.id === id ? { ...goal, progress } : goal,
      ),
    )
  }

  function deleteYearlyGoal(id: string) {
    setYearlyGoals((prev) => prev.filter((goal) => goal.id !== id))
  }

  function clearAllData() {
    const confirmed = window.confirm('确定要清空所有 OpenPlan 本地数据吗？')
    if (!confirmed) return

    localStorage.removeItem('openplan-daily-tasks')
    localStorage.removeItem('openplan-month-plans')
    localStorage.removeItem('openplan-yearly-goals')
    localStorage.removeItem('openplan-reviews')

    setDailyTasks([])
    setMonthPlans(createDefaultMonthPlans())
    setYearlyGoals([])
    setReviews([])
    setSelectedMonth(1)
    closeModal()
  }

  function renderDashboard() {
    return (
      <section className="page">
        <div className="home-ai-row">
          <a
            className="chatgpt-icon"
            href="https://chatgpt.com/"
            target="_blank"
            rel="noreferrer"
            aria-label="打开 ChatGPT"
            title="打开 ChatGPT"
          >
            ✦
          </a>
        </div>

        <div className="home-quote">
          <p className="home-logo">OpenPlan</p>
          <h2>且以微渺而恒定的努力，对抗盛大而冗长的空虚</h2>
        </div>

        <div className="date-reminder">
          <span>日期提醒</span>
          <strong>{new Date().toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long',
          })}</strong>
        </div>

        <div className="dashboard-bubbles">
          <div className="bubble-card bubble-one">
            <span>当日计划</span>
            <strong>{dailyTasks.length}</strong>
            <p>{completedTasks} 个已完成</p>
          </div>

          <div className="bubble-card bubble-two">
            <span>完成率</span>
            <strong>{completionRate}%</strong>
            <p>今日执行进度</p>
          </div>

          <div className="bubble-card bubble-three">
            <span>每月规划</span>
            <strong>{monthlyTaskTotal}</strong>
            <p>{monthlyDoneTotal} 个已完成</p>
          </div>

          <div className="bubble-card bubble-four">
            <span>年度目标</span>
            <strong>{yearlyAverageProgress}%</strong>
            <p>年度平均进度</p>
          </div>
        </div>

        <div className="panel highlight-panel">
          <h3>🏷️ 最近一次复盘</h3>
          <p className="review-preview">
            {reviews[0]?.content || '暂无复盘内容。添加任一计划后，这里会自动记录最近一次复盘提示。'}
          </p>
        </div>
      </section>
    )
  }

  function renderDailyPlan() {
    const quadrantOrder: Quadrant[] = [
      'importantNotUrgent',
      'importantUrgent',
      'notImportantNotUrgent',
      'notImportantUrgent',
    ]
  
    return (
      <section className="page">
        <div className="section-head">
          <div>
            <h2>当日计划</h2>
            <p className="muted">添加计划后，可把今日事项拖动到时间管理四象限中。</p>
          </div>
  
          <button className="primary-btn" type="button" onClick={() => openModal('daily')}>
            添加当日计划
          </button>
        </div>
  
        <div className="daily-list-card dopamine-card">
          <h3>今日事项</h3>
          <p className="daily-tip">拖动下方事项按钮到四象限；点击按钮颜色加深表示已完成。</p>
  
          <div className="daily-chip-list">
            {dailyTasks.length === 0 && (
              <div className="empty">暂无任务，点击右上方添加当日计划。</div>
            )}
  
  {dailyTasks.map((task) => (
  <div className="daily-chip-wrap" key={task.id}>
    <button
      type="button"
      draggable
      onDragStart={(event) => handleDragStart(task.id, event)}
      onClick={() => toggleDailyTask(task.id)}
      className={task.done ? 'daily-drag-chip completed' : 'daily-drag-chip'}
      title={task.detail || task.title}
    >
      <span>{task.title}</span>
      <small>{quadrantLabels[task.quadrant]}</small>
    </button>

    <button
      type="button"
      className="chip-delete-btn"
      onClick={() => deleteDailyTask(task.id)}
    >
      ×
    </button>
  </div>
))}
          </div>
        </div>
  
        <div className="matrix-wrap dopamine-card">
          <div className="axis-label axis-top">重要 ↑</div>
          <div className="axis-label axis-left">不紧急 ←</div>
          <div className="axis-label axis-right">→ 紧急</div>
          <div className="axis-label axis-bottom">↓ 不重要</div>
  
          <div className="matrix">
            {quadrantOrder.map((quadrant) => (
              <div
                key={quadrant}
                className={`quadrant ${quadrant}`}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => handleDrop(quadrant, event)}
              >
                <h3>{quadrantLabels[quadrant]}</h3>
  
                <div className="task-chip-area">
                  {dailyTasks
                    .filter((task) => task.quadrant === quadrant)
                    .map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        draggable
                        onDragStart={(event) => handleDragStart(task.id, event)}
                        onClick={() => toggleDailyTask(task.id)}
                        className={task.done ? 'task-chip completed' : 'task-chip'}
                        title={task.detail || task.title}
                      >
                        {task.title}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  function renderMonthlyPlan() {
    return (
      <section className="page">
        <div className="section-head">
          <div>
            <h2>每月规划</h2>
            <p className="muted">12 个月左对齐排列，每个月都可以添加和勾选提示事项。</p>
          </div>

          <button className="primary-btn" type="button" onClick={() => openModal('monthTask')}>
            添加本月事项
          </button>
        </div>

        <div className="month-layout">
          <div className="month-list">
            {monthPlans.map((plan) => {
              const doneCount = plan.tasks.filter((task) => task.done).length

              return (
                <button
                  type="button"
                  key={plan.month}
                  className={selectedMonth === plan.month ? 'month-tab active' : 'month-tab'}
                  onClick={() => setSelectedMonth(plan.month)}
                >
                  <span>{plan.month} 月</span>
                  <small>
                    {doneCount}/{plan.tasks.length}
                  </small>
                </button>
              )
            })}
          </div>

          <div className="month-detail">
            <div className="month-detail-head">
              <div>
                <h3>{selectedMonth} 月提示事项</h3>
                <p>按事项清单顺序左对齐排列，可勾选完成。</p>
              </div>
            </div>

            <div className="list compact-list">
              {selectedMonthPlan?.tasks.length === 0 && (
                <div className="empty">这个月暂无事项，点击“添加本月事项”。</div>
              )}

              {selectedMonthPlan?.tasks.map((task) => (
                <div className="item" key={task.id}>
                  <label className="check-line">
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={() => toggleMonthTask(selectedMonth, task.id)}
                    />
                    <span className={task.done ? 'done' : ''}>{task.title}</span>
                  </label>

                  <div className="item-detail">
                    {task.detail && <p>{task.detail}</p>}
                    <small>复盘提醒：{task.reviewTime}</small>
                  </div>

                  <button
                    type="button"
                    className="ghost danger"
                    onClick={() => deleteMonthTask(selectedMonth, task.id)}
                  >
                    删除
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    )
  }

  function renderYearlyPlan() {
    return (
      <section className="page">
        <div className="section-head">
          <div>
            <h2>年度目标</h2>
            <p className="muted">年度目标使用加粗标题和明显进度条。</p>
          </div>

          <button className="primary-btn" type="button" onClick={() => openModal('yearly')}>
            添加年度目标
          </button>
        </div>

        <div className="list yearly-list">
          {yearlyGoals.length === 0 && (
            <div className="empty">暂无年度目标，点击右上方添加年度目标。</div>
          )}

          {yearlyGoals.map((goal) => (
            <div className="yearly-goal" key={goal.id}>
              <div className="goal-head">
                <strong>{goal.title}</strong>
                <button
                  type="button"
                  className="ghost danger"
                  onClick={() => deleteYearlyGoal(goal.id)}
                >
                  删除
                </button>
              </div>

              {goal.detail && <p className="year-detail">{goal.detail}</p>}
              <small className="year-reminder">复盘提醒：{goal.reviewTime}</small>

              <div className="year-progress-number">{goal.progress}%</div>

              <div className="large-progress-track">
                <div
                  className="large-progress-fill"
                  style={{ width: `${goal.progress}%` }}
                />
              </div>

              <input
                className="year-range"
                type="range"
                min="0"
                max="100"
                value={goal.progress}
                onChange={(event) =>
                  updateYearlyProgress(goal.id, Number(event.target.value))
                }
              />
            </div>
          ))}
        </div>
      </section>
    )
  }

  function renderPage() {
    if (page === 'daily') return renderDailyPlan()
    if (page === 'monthly') return renderMonthlyPlan()
    if (page === 'yearly') return renderYearlyPlan()
    return renderDashboard()
  }

  function renderModal() {
    if (!modalType) return null

    const isDaily = modalType === 'daily'
    const isMonth = modalType === 'monthTask'
    const isYearly = modalType === 'yearly'

    const title = isDaily ? '添加当日计划' : isMonth ? `添加 ${selectedMonth} 月事项` : '添加年度目标'
    const description = isDaily
      ? '请输入标题、详细内容和本次计划的复盘提醒时间。'
      : isMonth
        ? '请输入月计划事项，并设置复盘提醒时间。'
        : '请输入年度目标，并设置长期目标复盘提醒时间。'

    const titleValue = isDaily ? dailyTitleDraft : isMonth ? monthTitleDraft : yearlyTitleDraft
    const detailValue = isDaily ? dailyDetailDraft : isMonth ? monthDetailDraft : yearlyDetailDraft
    const timeValue = isDaily ? dailyReviewTimeDraft : isMonth ? monthReviewTimeDraft : yearlyReviewTimeDraft

    function updateTitle(nextValue: string) {
      if (isDaily) setDailyTitleDraft(nextValue)
      if (isMonth) setMonthTitleDraft(nextValue)
      if (isYearly) setYearlyTitleDraft(nextValue)
    }

    function updateDetail(nextValue: string) {
      if (isDaily) setDailyDetailDraft(nextValue)
      if (isMonth) setMonthDetailDraft(nextValue)
      if (isYearly) setYearlyDetailDraft(nextValue)
    }

    function updateTime(nextValue: string) {
      if (isDaily) setDailyReviewTimeDraft(nextValue)
      if (isMonth) setMonthReviewTimeDraft(nextValue)
      if (isYearly) setYearlyReviewTimeDraft(nextValue)
    }

    return (
      <div className="modal-backdrop" role="presentation">
        <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <h3 id="modal-title">{title}</h3>
          <p>{description}</p>

          <label className="modal-field">
            <span>标题</span>
            <input
              value={titleValue}
              onChange={(event) => updateTitle(event.target.value)}
              placeholder="请输入计划标题"
              autoFocus
            />
          </label>

          <label className="modal-field">
            <span>详细内容</span>
            <textarea
              className="modal-textarea"
              value={detailValue}
              onChange={(event) => updateDetail(event.target.value)}
              placeholder="请输入具体安排、备注或执行标准"
            />
          </label>

          <label className="modal-field">
            <span>复盘提醒</span>
            <input
              type="time"
              value={timeValue}
              onChange={(event) => updateTime(event.target.value)}
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="cancel-btn" onClick={closeModal}>
              取消
            </button>

            <button type="button" className="confirm-btn" onClick={confirmModal}>
              确认
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div>
          <h1>OpenPlan</h1>
        </div>

        <nav>
          <button
            type="button"
            className={page === 'dashboard' ? 'active' : ''}
            onClick={() => setPage('dashboard')}
          >
            首页
          </button>

          <button
            type="button"
            className={page === 'daily' ? 'active' : ''}
            onClick={() => setPage('daily')}
          >
            当日计划
          </button>

          <button
            type="button"
            className={page === 'monthly' ? 'active' : ''}
            onClick={() => setPage('monthly')}
          >
            每月规划
          </button>

          <button
            type="button"
            className={page === 'yearly' ? 'active' : ''}
            onClick={() => setPage('yearly')}
          >
            年度目标
          </button>
        </nav>

        <button type="button" className="clear" onClick={clearAllData}>
          清空本地数据
        </button>
      </aside>

      <main className="content">{renderPage()}</main>

      {renderModal()}
    </div>
  )
}