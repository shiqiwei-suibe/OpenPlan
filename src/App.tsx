import { useEffect, useMemo, useState } from 'react'
import './App.css'

type Page = 'dashboard' | 'daily' | 'monthly' | 'yearly'

type ModalType = 'daily' | 'monthTask' | 'yearly' | 'yearDetail' | null

type Quadrant =
  | 'importantUrgent'
  | 'importantNotUrgent'
  | 'notImportantUrgent'
  | 'notImportantNotUrgent'

type YearCategory = 'life' | 'health' | 'growth' | 'side'

type LinkType = 'none' | 'daily' | 'month'

type ReminderSet = {
  first: string
  secondEnabled: boolean
  second: string
}

type DailyTask = {
  id: string
  title: string
  detail: string
  done: boolean
  date: string
  reminders: ReminderSet
  quadrant: Quadrant
}

type MonthTask = {
  id: string
  title: string
  detail: string
  done: boolean
  reminders: ReminderSet
}

type MonthPlan = {
  month: number
  tasks: MonthTask[]
}

type YearlyGoal = {
  id: string
  title: string
  detail: string
  category: YearCategory
  progress: number
  reminders: ReminderSet
  linkedType: LinkType
  linkedId: string
  createdAt: string
}

type Review = {
  id: string
  content: string
  createdAt: string
}

const quadrantLabels: Record<Quadrant, string> = {
  importantUrgent: '重要且紧急',
  importantNotUrgent: '重要不紧急',
  notImportantUrgent: '不重要但紧急',
  notImportantNotUrgent: '不重要不紧急',
}

const yearCategoryLabels: Record<YearCategory, string> = {
  life: '⛳️生活',
  health: '🏋️健康',
  growth: '💪自我提升',
  side: '💸副业爱好',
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

function nowDateTimeLocal() {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  const local = new Date(now.getTime() - offset * 60 * 1000)
  return local.toISOString().slice(0, 16)
}

function tomorrowDateTimeLocal() {
  const now = new Date()
  now.setDate(now.getDate() + 1)
  now.setHours(9, 0, 0, 0)
  const offset = now.getTimezoneOffset()
  const local = new Date(now.getTime() - offset * 60 * 1000)
  return local.toISOString().slice(0, 16)
}

function createDefaultReminder(): ReminderSet {
  return {
    first: nowDateTimeLocal(),
    secondEnabled: false,
    second: tomorrowDateTimeLocal(),
  }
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

function normalizeMonthPlans(rawPlans: MonthPlan[]) {
  const defaultPlans = createDefaultMonthPlans()

  return defaultPlans.map((defaultPlan) => {
    const existing = rawPlans.find((plan) => plan.month === defaultPlan.month)
    return existing || defaultPlan
  })
}

function formatDateTime(value: string) {
  if (!value) return '未设置'

  try {
    return new Date(value).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return value
  }
}

export default function App() {
  const currentMonth = new Date().getMonth() + 1

  const [page, setPage] = useState<Page>('dashboard')
  const [modalType, setModalType] = useState<ModalType>(null)
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [selectedYearGoalId, setSelectedYearGoalId] = useState('')

  const [dailyTasks, setDailyTasks] = useState<DailyTask[]>(() =>
    readStorage<DailyTask[]>('openplan-daily-tasks', []),
  )

  const [monthPlans, setMonthPlans] = useState<MonthPlan[]>(() =>
    normalizeMonthPlans(readStorage<MonthPlan[]>('openplan-month-plans', createDefaultMonthPlans())),
  )

  const [yearlyGoals, setYearlyGoals] = useState<YearlyGoal[]>(() =>
    readStorage<YearlyGoal[]>('openplan-yearly-goals', []),
  )

  const [reviews, setReviews] = useState<Review[]>(() =>
    readStorage<Review[]>('openplan-reviews', []),
  )

  const [dailyTitleDraft, setDailyTitleDraft] = useState('')
  const [dailyDetailDraft, setDailyDetailDraft] = useState('')
  const [dailyReminderDraft, setDailyReminderDraft] = useState<ReminderSet>(() => createDefaultReminder())

  const [monthTitleDraft, setMonthTitleDraft] = useState('')
  const [monthDetailDraft, setMonthDetailDraft] = useState('')
  const [monthReminderDraft, setMonthReminderDraft] = useState<ReminderSet>(() => createDefaultReminder())

  const [yearlyTitleDraft, setYearlyTitleDraft] = useState('')
  const [yearlyDetailDraft, setYearlyDetailDraft] = useState('')
  const [yearlyCategoryDraft, setYearlyCategoryDraft] = useState<YearCategory>('life')
  const [yearlyReminderDraft, setYearlyReminderDraft] = useState<ReminderSet>(() => createDefaultReminder())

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
      const currentMinute = nowDateTimeLocal()
      const today = todayString()

      dailyTasks.forEach((task) => {
        const firstKey = `openplan-reminded-daily-first-${task.id}-${today}`
        const secondKey = `openplan-reminded-daily-second-${task.id}-${today}`

        if (task.reminders?.first === currentMinute && !localStorage.getItem(firstKey)) {
          alert(`OpenPlan 当日计划提醒：${task.title}`)
          localStorage.setItem(firstKey, 'true')
        }

        if (
          task.reminders?.secondEnabled &&
          task.reminders.second === currentMinute &&
          !localStorage.getItem(secondKey)
        ) {
          alert(`OpenPlan 当日计划第二次提醒：${task.title}`)
          localStorage.setItem(secondKey, 'true')
        }
      })

      monthPlans.forEach((plan) => {
        plan.tasks.forEach((task) => {
          const firstKey = `openplan-reminded-month-first-${plan.month}-${task.id}-${today}`
          const secondKey = `openplan-reminded-month-second-${plan.month}-${task.id}-${today}`

          if (task.reminders?.first === currentMinute && !localStorage.getItem(firstKey)) {
            alert(`OpenPlan ${plan.month} 月规划提醒：${task.title}`)
            localStorage.setItem(firstKey, 'true')
          }

          if (
            task.reminders?.secondEnabled &&
            task.reminders.second === currentMinute &&
            !localStorage.getItem(secondKey)
          ) {
            alert(`OpenPlan ${plan.month} 月规划第二次提醒：${task.title}`)
            localStorage.setItem(secondKey, 'true')
          }
        })
      })

      yearlyGoals.forEach((goal) => {
        const firstKey = `openplan-reminded-year-first-${goal.id}-${today}`
        const secondKey = `openplan-reminded-year-second-${goal.id}-${today}`

        if (goal.reminders?.first === currentMinute && !localStorage.getItem(firstKey)) {
          alert(`OpenPlan 年度目标提醒：${goal.title}`)
          localStorage.setItem(firstKey, 'true')
        }

        if (
          goal.reminders?.secondEnabled &&
          goal.reminders.second === currentMinute &&
          !localStorage.getItem(secondKey)
        ) {
          alert(`OpenPlan 年度目标第二次提醒：${goal.title}`)
          localStorage.setItem(secondKey, 'true')
        }
      })
    }, 30 * 1000)

    return () => window.clearInterval(timer)
  }, [dailyTasks, monthPlans, yearlyGoals])

  const monthOrder = useMemo(() => {
    return Array.from({ length: 12 }, (_, index) => {
      const value = currentMonth + index
      return value > 12 ? value - 12 : value
    })
  }, [currentMonth])

  const selectedMonthPlan = monthPlans.find((plan) => plan.month === selectedMonth)

  const completedTasks = dailyTasks.filter((task) => task.done).length

  const completionRate = useMemo(() => {
    if (dailyTasks.length === 0) return 0
    return Math.round((completedTasks / dailyTasks.length) * 100)
  }, [dailyTasks.length, completedTasks])

  const monthlyTaskTotal = monthPlans.reduce((sum, plan) => sum + plan.tasks.length, 0)

  const monthlyDoneTotal = monthPlans.reduce(
    (sum, plan) => sum + plan.tasks.filter((task) => task.done).length,
    0,
  )

  function getMonthProgress(month: number) {
    const plan = monthPlans.find((item) => item.month === month)
    if (!plan || plan.tasks.length === 0) return 0

    const doneCount = plan.tasks.filter((task) => task.done).length
    return Math.round((doneCount / plan.tasks.length) * 100)
  }

  function getYearGoalProgress(goal: YearlyGoal) {
    if (goal.linkedType === 'daily') {
      const linkedTask = dailyTasks.find((task) => task.id === goal.linkedId)
      return linkedTask?.done ? 100 : 0
    }

    if (goal.linkedType === 'month') {
      return getMonthProgress(Number(goal.linkedId))
    }

    return 0
  }
  function updateYearlyLink(id: string, linkedType: LinkType, linkedId: string) {
    setYearlyGoals((prev) =>
      prev.map((goal) =>
        goal.id === id ? { ...goal, linkedType, linkedId } : goal,
      ),
    )
  }

  const yearlyAverageProgress = useMemo(() => {
    if (yearlyGoals.length === 0) return 0
    const total = yearlyGoals.reduce((sum, goal) => sum + getYearGoalProgress(goal), 0)
    return Math.round(total / yearlyGoals.length)
  }, [yearlyGoals, dailyTasks, monthPlans])

  const selectedYearGoal = yearlyGoals.find((goal) => goal.id === selectedYearGoalId)

  function resetModalDrafts() {
    setDailyTitleDraft('')
    setDailyDetailDraft('')
    setDailyReminderDraft(createDefaultReminder())

    setMonthTitleDraft('')
    setMonthDetailDraft('')
    setMonthReminderDraft(createDefaultReminder())

    setYearlyTitleDraft('')
    setYearlyDetailDraft('')
    setYearlyCategoryDraft('life')
    setYearlyReminderDraft(createDefaultReminder())
  }

  function openModal(type: ModalType) {
    setModalType(type)
  }

  function closeModal() {
    setModalType(null)
    setSelectedYearGoalId('')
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
        alert('请输入当日计划标题')
        return
      }

      const newTask: DailyTask = {
        id: createId(),
        title,
        detail,
        done: false,
        date: todayString(),
        reminders: dailyReminderDraft,
        quadrant: 'importantNotUrgent',
      }

      setDailyTasks((prev) => [newTask, ...prev])
      addReview(`新增当日计划：${title}${detail ? `\n详细内容：${detail}` : ''}`)
      closeModal()
      return
    }

    if (modalType === 'monthTask') {
      const title = monthTitleDraft.trim()
      const detail = monthDetailDraft.trim()

      if (!title) {
        alert('请输入每月规划事项标题')
        return
      }

      const newTask: MonthTask = {
        id: createId(),
        title,
        detail,
        done: false,
        reminders: monthReminderDraft,
      }

      setMonthPlans((prev) =>
        prev.map((plan) =>
          plan.month === selectedMonth
            ? { ...plan, tasks: [newTask, ...plan.tasks] }
            : plan,
        ),
      )

      addReview(`新增 ${selectedMonth} 月规划：${title}${detail ? `\n详细内容：${detail}` : ''}`)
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
        category: yearlyCategoryDraft,
        progress: 0,
        reminders: yearlyReminderDraft,
        linkedType: 'none',
        linkedId: '',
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


  function deleteYearlyGoal(id: string) {
    setYearlyGoals((prev) => prev.filter((goal) => goal.id !== id))
    closeModal()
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
    setSelectedMonth(currentMonth)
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
          <strong>
            {new Date().toLocaleDateString('zh-CN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              weekday: 'long',
            })}
          </strong>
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
              <button
                key={task.id}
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
            <p className="muted">从当前月份开始滚动排列，每个月都可以添加和勾选提示事项。</p>
          </div>

          <button className="primary-btn" type="button" onClick={() => openModal('monthTask')}>
            添加本月事项
          </button>
        </div>

        <div className="month-layout">
          <div className="month-list month-list-scroll">
            {monthOrder.map((month) => {
              const plan = monthPlans.find((item) => item.month === month)
              const doneCount = plan?.tasks.filter((task) => task.done).length || 0
              const taskCount = plan?.tasks.length || 0

              return (
                <button
                  type="button"
                  key={month}
                  className={selectedMonth === month ? 'month-tab active' : 'month-tab'}
                  onClick={() => setSelectedMonth(month)}
                >
                  <span>{month} 月</span>
                  <small>
                    {doneCount}/{taskCount}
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
                    <small>第一次提醒：{formatDateTime(task.reminders.first)}</small>
                    {task.reminders.secondEnabled && (
                      <small>第二次提醒：{formatDateTime(task.reminders.second)}</small>
                    )}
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
    const categories: YearCategory[] = ['life', 'health', 'growth', 'side']
  
    return (
      <section className="page">
        <div className="section-head">
          <div>
            <h2>年度目标</h2>
          </div>
  
          <button className="primary-btn" type="button" onClick={() => openModal('yearly')}>
            添加年度目标
          </button>
        </div>
  
        <div className="year-table-board">
          {categories.map((category) => {
            const goalsInCategory = yearlyGoals.filter((goal) => goal.category === category)
  
            return (
              <div className="year-table-column" key={category}>
                <div className="year-table-head">
                  <h3>{yearCategoryLabels[category]}</h3>
                </div>
  
                <div className="year-table-list">
                  {goalsInCategory.length === 0 && (
                    <div className="year-empty">暂无目标</div>
                  )}
  
                  {goalsInCategory.map((goal) => {
                    const currentProgress = getYearGoalProgress(goal)
  
                    return (
                      <button
                        key={goal.id}
                        type="button"
                        className="year-progress-card"
                        onClick={() => {
                          setSelectedYearGoalId(goal.id)
                          openModal('yearDetail')
                        }}
                      >
                        <span>{goal.title}</span>
  
                        <div className="year-card-progress-meta">
                          <small>
                            {goal.linkedType === 'daily' && '日计划同步'}
                            {goal.linkedType === 'month' && '月计划同步'}
                            {goal.linkedType === 'none' && '未链接'}
                          </small>
  
                          <strong>{currentProgress}%</strong>
                        </div>
  
                        <div className="year-card-progress-track">
                          <div
                            className="year-card-progress-fill"
                            style={{ width: `${currentProgress}%` }}
                          />
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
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

  function renderReminderInputs(
    value: ReminderSet,
    setValue: React.Dispatch<React.SetStateAction<ReminderSet>>,
  ) {
    return (
      <>
        <label className="modal-field">
          <span>第一次提醒日期和时间</span>
          <input
            type="datetime-local"
            value={value.first}
            onChange={(event) =>
              setValue((prev) => ({
                ...prev,
                first: event.target.value,
              }))
            }
          />
        </label>

        {!value.secondEnabled && (
          <button
            type="button"
            className="second-reminder-btn"
            onClick={() =>
              setValue((prev) => ({
                ...prev,
                secondEnabled: true,
              }))
            }
          >
            添加第二次提醒
          </button>
        )}

        {value.secondEnabled && (
          <label className="modal-field">
            <span>第二次提醒日期和时间</span>
            <input
              type="datetime-local"
              value={value.second}
              onChange={(event) =>
                setValue((prev) => ({
                  ...prev,
                  second: event.target.value,
                }))
              }
            />
          </label>
        )}
      </>
    )
  }

  function renderYearDetailModal() {
    if (!selectedYearGoal) return null

    const currentProgress = getYearGoalProgress(selectedYearGoal)

    return (
      <div className="modal-backdrop" role="presentation">
        <div className="modal-card year-detail-modal" role="dialog" aria-modal="true">
          <h3>{selectedYearGoal.title}</h3>

          {selectedYearGoal.detail && <p>{selectedYearGoal.detail}</p>}

          <div className="year-detail-meta">
            <span>分类：{yearCategoryLabels[selectedYearGoal.category]}</span>
            <span>第一次提醒：{formatDateTime(selectedYearGoal.reminders.first)}</span>
            {selectedYearGoal.reminders.secondEnabled && (
              <span>第二次提醒：{formatDateTime(selectedYearGoal.reminders.second)}</span>
            )}
          </div>

          <div className="year-progress-number">{currentProgress}%</div>

          <div className="large-progress-track">
            <div
              className="large-progress-fill"
              style={{ width: `${currentProgress}%` }}
            />
          </div>


          <div className="link-panel">
            <h4>链接到日计划或月计划</h4>

            <div className="link-actions">
              <select
                value={
                  selectedYearGoal.linkedType === 'daily'
                    ? selectedYearGoal.linkedId
                    : ''
                }
                onChange={(event) => {
                  if (event.target.value) {
                    updateYearlyLink(selectedYearGoal.id, 'daily', event.target.value)
                  }
                }}
              >
                <option value="">选择一个日计划</option>
                {dailyTasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.done ? '✅' : '⬜️'} {task.title}
                  </option>
                ))}
              </select>

              <select
                value={
                  selectedYearGoal.linkedType === 'month'
                    ? selectedYearGoal.linkedId
                    : ''
                }
                onChange={(event) => {
                  if (event.target.value) {
                    updateYearlyLink(selectedYearGoal.id, 'month', event.target.value)
                  }
                }}
              >
                <option value="">选择一个月份</option>
                {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                  <option key={month} value={String(month)}>
                    {month} 月完成度 {getMonthProgress(month)}%
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="cancel-link-btn"
                onClick={() => updateYearlyLink(selectedYearGoal.id, 'none', '')}
              >
                取消链接
              </button>
            </div>

            <p>
              当前模式：
              {selectedYearGoal.linkedType === 'daily' && '已链接到日计划，进度由该日计划是否完成决定。'}
              {selectedYearGoal.linkedType === 'month' && '已链接到月计划，进度由该月事项完成率决定。'}
              {selectedYearGoal.linkedType === 'none' && '未链接请在下方选择一个日计划或月份来同步完成度。'}
            </p>
          </div>

          <div className="modal-actions">
            <button type="button" className="cancel-btn" onClick={closeModal}>
              关闭
            </button>

            <button
              type="button"
              className="danger-confirm-btn"
              onClick={() => deleteYearlyGoal(selectedYearGoal.id)}
            >
              删除目标
            </button>
          </div>
        </div>
      </div>
    )
  }

  function renderModal() {
    if (modalType === 'yearDetail') return renderYearDetailModal()
    if (!modalType) return null

    const isDaily = modalType === 'daily'
    const isMonth = modalType === 'monthTask'
    const isYearly = modalType === 'yearly'

    const title = isDaily ? '添加当日计划' : isMonth ? `添加 ${selectedMonth} 月事项` : '添加年度目标'
    const description = isDaily
      ? '请输入标题、详细内容，并设置提醒日期和时间。'
      : isMonth
        ? '请输入月规划事项，并设置提醒日期和时间。'
        : '请输入年度目标、分类，并设置提醒日期和时间。'

    return (
      <div className="modal-backdrop" role="presentation">
        <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <h3 id="modal-title">{title}</h3>
          <p>{description}</p>

          {isYearly && (
            <label className="modal-field">
              <span>年度目标分类</span>
              <select
                value={yearlyCategoryDraft}
                onChange={(event) => setYearlyCategoryDraft(event.target.value as YearCategory)}
              >
                <option value="life">⛳️生活</option>
                <option value="health">🏋️健康</option>
                <option value="growth">💪自我提升</option>
                <option value="side">💸副业爱好</option>
              </select>
            </label>
          )}

          <label className="modal-field">
            <span>标题</span>
            <input
              value={isDaily ? dailyTitleDraft : isMonth ? monthTitleDraft : yearlyTitleDraft}
              onChange={(event) => {
                if (isDaily) setDailyTitleDraft(event.target.value)
                if (isMonth) setMonthTitleDraft(event.target.value)
                if (isYearly) setYearlyTitleDraft(event.target.value)
              }}
              placeholder="请输入计划标题"
              autoFocus
            />
          </label>

          <label className="modal-field">
            <span>详细内容</span>
            <textarea
              className="modal-textarea"
              value={isDaily ? dailyDetailDraft : isMonth ? monthDetailDraft : yearlyDetailDraft}
              onChange={(event) => {
                if (isDaily) setDailyDetailDraft(event.target.value)
                if (isMonth) setMonthDetailDraft(event.target.value)
                if (isYearly) setYearlyDetailDraft(event.target.value)
              }}
              placeholder="请输入具体安排、备注或执行标准"
            />
          </label>

          {isDaily && renderReminderInputs(dailyReminderDraft, setDailyReminderDraft)}
          {isMonth && renderReminderInputs(monthReminderDraft, setMonthReminderDraft)}
          {isYearly && renderReminderInputs(yearlyReminderDraft, setYearlyReminderDraft)}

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