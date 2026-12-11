
import Chatbot from './Chatbot'
import { useEffect, useState } from 'react'
import './App.css'


const API_URL = 'http://127.0.0.1:8000/forecast'
const CUSTOM_API_URL = 'http://127.0.0.1:8000/forecast/custom'

const PAGES = [
  'Dashboard',
  'Trend Analysis',
  'Forecasting',
  'Custom Forecast',
  'Image Analysis',
  'Reports'
]

function formatNumber(value, fallback = 'N/A') {
  const num = Number(value)
  return Number.isFinite(num) ? num.toFixed(2) : fallback
}

function getTrend(item) {
  const last = Number(item.last_week_value ?? 0)
  const next = Number(item.predicted_next_week ?? 0)
  const difference = next - last

  if (difference > 0.5) return 'Rising'
  if (difference < -0.5) return 'Falling'
  return 'Stable'
}

function TrendBadge({ item }) {
  const trend = getTrend(item)

  return (
    <span className={`status ${trend.toLowerCase()}`}>
      {trend}
    </span>
  )
}

function App() {
  const [predictions, setPredictions] = useState([])
  const [totalTrends, setTotalTrends] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [activePage, setActivePage] = useState('Dashboard')
  const [search, setSearch] = useState('')
  const [trendFilter, setTrendFilter] = useState('All')

  // Image Analysis states
  const [imagePreview, setImagePreview] = useState('')
  const [imageName, setImageName] = useState('')
  const [imageError, setImageError] = useState('')

  // Custom Forecast states
  const [keyword, setKeyword] = useState('cotton')
  const [category, setCategory] = useState('Clothing')
  const [period, setPeriod] = useState('Next Week')
  const [region, setRegion] = useState('Global')
  const [customResult, setCustomResult] = useState(null)
  const [customLoading, setCustomLoading] = useState(false)
  const [customError, setCustomError] = useState('')

  // Load forecast data from FastAPI
  useEffect(() => {
    const controller = new AbortController()

    async function fetchForecast() {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(API_URL, {
          signal: controller.signal
        })

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`)
        }

        const data = await response.json()
        const list = Array.isArray(data.predictions)
          ? data.predictions
          : []

        setPredictions(list)
        setTotalTrends(data.total_trends ?? list.length)
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load forecast data.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchForecast()

    return () => controller.abort()
  }, [])

  const sortedPredictions = [...predictions].sort(
    (a, b) =>
      Number(b.predicted_next_week ?? 0) -
      Number(a.predicted_next_week ?? 0)
  )

  const averageMAE = predictions.length
    ? predictions.reduce(
        (sum, item) => sum + Number(item.MAE ?? 0),
        0
      ) / predictions.length
    : 0

  const averageRMSE = predictions.length
    ? predictions.reduce(
        (sum, item) => sum + Number(item.RMSE ?? 0),
        0
      ) / predictions.length
    : 0

  const topPrediction = sortedPredictions[0]

  const filteredPredictions = predictions.filter((item) => {
    const name = String(item.fashion_keyword ?? '')
    const matchesSearch = name
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesFilter =
      trendFilter === 'All' || getTrend(item) === trendFilter

    return matchesSearch && matchesFilter
  })

  // Custom Forecast API function
  async function handleCustomForecast(event) {
    event.preventDefault()

    if (!keyword.trim()) {
      setCustomError('Please enter a fashion keyword.')
      setCustomResult(null)
      return
    }

    setCustomLoading(true)
    setCustomError('')
    setCustomResult(null)

    try {
      const response = await fetch(CUSTOM_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          keyword: keyword.trim(),
          category,
          period,
          region
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to generate the forecast.'
        )
      }

      setCustomResult(data.forecast)
    } catch (err) {
      setCustomError(err.message || 'Something went wrong.')
    } finally {
      setCustomLoading(false)
    }
  }

  // Download CSV report
  function downloadReport() {
    const headings = [
      'Fashion Keyword',
      'Last Week Value',
      'Predicted Next Week',
      'MAE',
      'RMSE',
      'Trend'
    ]

    const rows = predictions.map((item) => [
      item.fashion_keyword ?? '',
      item.last_week_value ?? '',
      item.predicted_next_week ?? '',
      item.MAE ?? '',
      item.RMSE ?? '',
      getTrend(item)
    ])

    const csv = [headings, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'fashion-trend-report.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Image upload and preview
  function handleImageUpload(event) {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setImageError('Please select a valid image file.')
      setImageName('')
      setImagePreview('')
      return
    }

    setImageError('')
    setImageName(file.name)

    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result)
      }
    }

    reader.readAsDataURL(file)
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <h2>Loading Fashion Forecasts...</h2>
        <p>Please wait while we connect to the forecasting API.</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="loading-screen">
        <h2>API Connection Error</h2>
        <p className="error-text">{error}</p>
        <p>
          Please make sure the FastAPI backend is running at:
        </p>
        <code>{API_URL}</code>
      </div>
    )
  }

  return (
    <div className="dashboard">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2 className="brand">
          Fashion<span>AI</span>
        </h2>

        <p className="menu-title">MAIN MENU</p>

        <nav className="navigation">
          {PAGES.map((page) => (
            <button
              key={page}
              className={`nav-button ${
                activePage === page ? 'active' : ''
              }`}
              onClick={() => {
                setActivePage(page)
                setSearch('')
                setTrendFilter('All')
              }}
            >
              {page}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          AI Fashion Forecasting
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">

        <header className="top-header">
          <div>
            <h1>{activePage}</h1>
            <p>AI-powered fashion trend forecasting platform</p>
          </div>

          <div className="profile">Admin</div>
        </header>

        {/* Dashboard */}
        {activePage === 'Dashboard' && (
          <>
            <section className="welcome">
              <h2>Discover What's Trending</h2>
              <p>
                Explore machine learning predictions for next week.
              </p>
            </section>

            <section className="stats">
              <div className="stat-card">
                <p>Total Fashion Trends</p>
                <h2>{totalTrends}</h2>
                <span>From Google Trends dataset</span>
              </div>

              <div className="stat-card">
                <p>Top Prediction</p>
                <h2>
                  {topPrediction
                    ? formatNumber(topPrediction.predicted_next_week)
                    : 'N/A'}
                </h2>
                <span>
                  {topPrediction?.fashion_keyword || 'No data'}
                </span>
              </div>

              <div className="stat-card">
                <p>Average MAE</p>
                <h2>{formatNumber(averageMAE)}</h2>
                <span>Average across keywords</span>
              </div>

              <div className="stat-card">
                <p>Average RMSE</p>
                <h2>{formatNumber(averageRMSE)}</h2>
                <span>Average across keywords</span>
              </div>
            </section>

            <section className="content-grid">
              <div className="panel">
                <h2>Top 10 Fashion Predictions</h2>
                <p className="muted">
                  Predictions from the Python ML API
                </p>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Keyword</th>
                        <th>Last Week</th>
                        <th>Prediction</th>
                        <th>Trend</th>
                      </tr>
                    </thead>

                    <tbody>
                      {sortedPredictions.slice(0, 10).map((item, index) => (
                        <tr key={`${item.fashion_keyword}-${index}`}>
                          <td>{item.fashion_keyword}</td>
                          <td>{formatNumber(item.last_week_value)}</td>
                          <td>{formatNumber(item.predicted_next_week)}</td>
                          <td><TrendBadge item={item} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel">
                <h2>Forecast Overview</h2>
                <p className="muted">Top 10 predicted keywords</p>

                {sortedPredictions.slice(0, 10).map((item, index) => {
                  const value = Number(item.predicted_next_week ?? 0)
                  const width = Math.min(Math.max(value, 0), 100)

                  return (
                    <div
                      className="bar-item"
                      key={`${item.fashion_keyword}-${index}`}
                    >
                      <div className="bar-label">
                        <span>{item.fashion_keyword}</span>
                        <span>{formatNumber(value)}</span>
                      </div>

                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${width}%` }}
                        ></div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          </>
        )}

        {/* Trend Analysis */}
        {activePage === 'Trend Analysis' && (
          <section className="panel page-panel">
            <h2>Fashion Trend Analysis</h2>
            <p className="muted">
              Search and explore all {totalTrends} fashion keywords.
            </p>

            <div className="filter-row">
              <input
                className="form-control"
                type="text"
                placeholder="Search fashion keyword..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              <select
                className="form-control"
                value={trendFilter}
                onChange={(event) => setTrendFilter(event.target.value)}
              >
                <option value="All">All Trends</option>
                <option value="Rising">Rising Trends</option>
                <option value="Falling">Falling Trends</option>
                <option value="Stable">Stable Trends</option>
              </select>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Keyword</th>
                    <th>Last Week</th>
                    <th>Next Week</th>
                    <th>Change</th>
                    <th>Trend</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPredictions.map((item, index) => {
                    const change =
                      Number(item.predicted_next_week ?? 0) -
                      Number(item.last_week_value ?? 0)

                    return (
                      <tr key={`${item.fashion_keyword}-${index}`}>
                        <td>{item.fashion_keyword}</td>
                        <td>{formatNumber(item.last_week_value)}</td>
                        <td>{formatNumber(item.predicted_next_week)}</td>
                        <td>{formatNumber(change)}</td>
                        <td><TrendBadge item={item} /></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {filteredPredictions.length === 0 && (
              <p className="empty-message">
                No matching fashion keyword found.
              </p>
            )}
          </section>
        )}

        {/* Forecasting */}
        {activePage === 'Forecasting' && (
          <section className="panel page-panel">
            <h2>Next Week Fashion Forecast</h2>
            <p className="muted">
              Machine learning predictions for {totalTrends} keywords.
            </p>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Keyword</th>
                    <th>Last Week</th>
                    <th>Predicted Next Week</th>
                    <th>MAE</th>
                    <th>RMSE</th>
                    <th>Trend</th>
                  </tr>
                </thead>

                <tbody>
                  {sortedPredictions.map((item, index) => (
                    <tr key={`${item.fashion_keyword}-${index}`}>
                      <td>{item.fashion_keyword}</td>
                      <td>{formatNumber(item.last_week_value)}</td>
                      <td>{formatNumber(item.predicted_next_week)}</td>
                      <td>{formatNumber(item.MAE)}</td>
                      <td>{formatNumber(item.RMSE)}</td>
                      <td><TrendBadge item={item} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Custom Forecast */}
        {activePage === 'Custom Forecast' && (
          <section className="panel page-panel custom-page">
            <div className="section-heading">
              <h2>Custom Fashion Forecast</h2>
              <p className="muted">
                Enter your preferences to explore a fashion trend prediction.
              </p>
            </div>

            <div className="info-banner">
              <strong>How does it work?</strong>
              <p>
                Select a fashion keyword and your preferences. The system
                checks its historical Google Trends data and displays its
                predicted popularity for the next week.
              </p>
            </div>

            <form
              className="custom-form"
              onSubmit={handleCustomForecast}
            >
              <div className="form-field">
                <label htmlFor="keyword">Fashion Keyword</label>
                <input
                  id="keyword"
                  className="form-control"
                  type="text"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="Example: cotton"
                  required
                />
                <small>Enter a keyword available in the dataset.</small>
              </div>

              <div className="form-field">
                <label htmlFor="category">Fashion Category</label>
                <select
                  id="category"
                  className="form-control"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="Clothing">Clothing</option>
                  <option value="Footwear">Footwear</option>
                  <option value="Accessories">Accessories</option>
                </select>
                <small>Select the category related to your keyword.</small>
              </div>

              <div className="form-field">
                <label htmlFor="period">Forecast Period</label>
                <select
                  id="period"
                  className="form-control"
                  value={period}
                  onChange={(event) => setPeriod(event.target.value)}
                >
                  <option value="Next Week">Next Week</option>
                </select>
                <small>The current model supports next-week forecasts.</small>
              </div>

              <div className="form-field">
                <label htmlFor="region">Region</label>
                <select
                  id="region"
                  className="form-control"
                  value={region}
                  onChange={(event) => setRegion(event.target.value)}
                >
                  <option value="Global">Global</option>
                  <option value="India">India</option>
                </select>
                <small>
                  Region is recorded as input information; the model currently
                  uses global trend data.
                </small>
              </div>

              <div className="form-actions">
                <button
                  className="action-button"
                  type="submit"
                  disabled={customLoading}
                >
                  {customLoading
                    ? 'Generating Forecast...'
                    : 'Generate Forecast'}
                </button>
              </div>
            </form>

            {customError && (
              <div className="alert-error">
                {customError}
              </div>
            )}

            {customResult && (
              <div className="result-card">
                <div className="result-heading">
                  <div>
                    <span className="result-label">FORECAST RESULT</span>
                    <h2>{customResult.fashion_keyword}</h2>
                  </div>

                  <span className={`status ${getTrend(customResult).toLowerCase()}`}>
                    {getTrend(customResult)}
                  </span>
                </div>

                <div className="result-grid">
                  <div className="result-metric">
                    <span>Last Week Popularity</span>
                    <strong>
                      {formatNumber(customResult.last_week_value)}
                    </strong>
                  </div>

                  <div className="result-metric highlight-metric">
                    <span>Predicted Next Week</span>
                    <strong>
                      {formatNumber(customResult.predicted_next_week)}
                    </strong>
                  </div>

                  <div className="result-metric">
                    <span>MAE</span>
                    <strong>{formatNumber(customResult.MAE)}</strong>
                  </div>

                  <div className="result-metric">
                    <span>RMSE</span>
                    <strong>{formatNumber(customResult.RMSE)}</strong>
                  </div>
                </div>

                <div className="english-explanation">
                  <h3>Prediction Explanation</h3>
                  <p>
                    The predicted Google Trends popularity for
                    <strong> {customResult.fashion_keyword} </strong>
                    next week is
                    <strong> {formatNumber(customResult.predicted_next_week)} </strong>
                    compared with
                    <strong> {formatNumber(customResult.last_week_value)} </strong>
                    last week.
                    This indicates a
                    <strong> {getTrend(customResult).toLowerCase()} </strong>
                    trend based on the model's prediction.
                  </p>
                </div>

                <p className="result-note">
                  Note: This prediction is based on historical Google Trends
                  data. It represents search interest, not guaranteed sales
                  or actual product demand. Category and region are currently
                  recorded as input details and do not change the model output.
                </p>
              </div>
            )}

            {!customResult && !customError && (
              <div className="empty-result">
                <h3>Your forecast will appear here</h3>
                <p>
                  Complete the form and click Generate Forecast to see the result.
                </p>
              </div>
            )}
          </section>
        )}

        {/* Image Analysis */}
        {activePage === 'Image Analysis' && (
          <section className="panel page-panel">
            <h2>Fashion Image Analysis</h2>
            <p className="muted">
              Upload a fashion image to preview it.
            </p>

            <div className="upload-area">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
              />

              {imageError && (
                <p className="error-text">{imageError}</p>
              )}

              {imageName && (
                <p className="selected-file">
                  Selected image: {imageName}
                </p>
              )}

              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Fashion preview"
                  className="image-preview"
                />
              )}

              <p>
                Image upload and preview are ready. AI image tagging
                is not connected yet.
              </p>
            </div>
          </section>
        )}

        {/* Reports */}
        {activePage === 'Reports' && (
          <section className="panel page-panel">
            <h2>Fashion Trend Reports</h2>
            <p className="muted">
              Download your fashion forecasting results.
            </p>

            <div className="report-stats">
              <div>
                <span>Total Keywords</span>
                <strong>{totalTrends}</strong>
              </div>

              <div>
                <span>Average MAE</span>
                <strong>{formatNumber(averageMAE)}</strong>
              </div>

              <div>
                <span>Average RMSE</span>
                <strong>{formatNumber(averageRMSE)}</strong>
              </div>
            </div>

            <button
              className="action-button"
              onClick={downloadReport}
              disabled={predictions.length === 0}
            >
              Download CSV Report
            </button>
          </section>
        )}

        <footer>
          AI Fashion Trend Forecasting | Connected to FastAPI
        </footer>
      </main>

      <Chatbot />

    </div>
  )
}

export default App
