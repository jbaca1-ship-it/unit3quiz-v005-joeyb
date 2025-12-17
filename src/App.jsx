import { useState, useEffect, useMemo } from 'react'
import Papa from 'papaparse'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
  PieChart,
  Pie,
  Cell
} from 'recharts'
import { useAuth } from './hooks/useAuth'
import { useVoteStatus } from './hooks/useVoteStatus'
import Auth from './components/Auth'
import VoterRegistration from './components/VoterRegistration'
import ThankYouMessage from './components/ThankYouMessage'
import VoteResults from './components/VoteResults'
import './App.css'

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#0088fe', '#00c49f', '#ffbb28', '#ff8042']

// Custom Tooltip component for supplier chart
const SupplierTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    // Get supplier name from payload or label
    const supplierName = payload[0]?.payload?.supplier || label || 'Unknown';
    return (
      <div style={{
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        border: '1px solid #ccc',
        borderRadius: '4px',
        padding: '10px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
      }}>
        <p style={{ margin: '0 0 8px 0', fontWeight: 'bold', fontSize: '14px', color: '#333' }}>
          Supplier: {supplierName}
        </p>
        {payload.map((entry, index) => (
          <p key={index} style={{ margin: '4px 0', color: entry.color || '#666', fontSize: '12px' }}>
            <span style={{ fontWeight: 'bold' }}>{entry.name}:</span> ${entry.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

function App() {
  // Authentication and vote status (the important stuff)
  const { user, loading: authLoading, logout } = useAuth()
  const { hasVoted, loading: voteLoading, voteData } = useVoteStatus(user)
  const [recentlySubmittedVote, setRecentlySubmittedVote] = useState(null)

  // Dashboard data (the charts)
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    supplier: 'All',
    warehouse: 'All' // All, Has Warehouse Sales, No Warehouse Sales
  })

  // Handle vote submission (optimistically update UI)
  const handleVoteSubmitted = (voteData) => {
    // Store the vote data immediately for display
    setRecentlySubmittedVote(voteData)
    // The useVoteStatus hook will catch up eventually, but we show success immediately
  }

  // Load and parse CSV
  useEffect(() => {
    fetch('/Warehouse_and_Retail_Sales.csv')
      .then(response => response.text())
      .then(csvText => {
        Papa.parse(csvText, {
          header: true,
          skipEmptyLines: true,
          dynamicTyping: true,
          complete: (results) => {
            // Convert numeric fields
            const processedData = results.data.map(row => ({
              ...row,
              'RETAIL SALES': parseFloat(row['RETAIL SALES']) || 0,
              'RETAIL TRANSFERS': parseFloat(row['RETAIL TRANSFERS']) || 0,
              'WAREHOUSE SALES': parseFloat(row['WAREHOUSE SALES']) || 0,
              MONTH: parseInt(row.MONTH) || 0,
              YEAR: parseInt(row.YEAR) || 0
            }))
            setData(processedData)
            setLoading(false)
          }
        })
      })
      .catch(error => {
        console.error('Error loading CSV:', error)
        setLoading(false)
      })
  }, [])

  // Get unique values for filters
  const uniqueSuppliers = useMemo(() => {
    const suppliers = [...new Set(data.map(d => d.SUPPLIER))].filter(Boolean).sort()
    return suppliers
  }, [data])

  // Filter data based on selected filters
  const filteredData = useMemo(() => {
    return data.filter(row => {
      if (filters.supplier !== 'All' && row.SUPPLIER !== filters.supplier) return false
      if (filters.warehouse === 'Has Warehouse Sales' && row['WAREHOUSE SALES'] === 0) return false
      if (filters.warehouse === 'No Warehouse Sales' && row['WAREHOUSE SALES'] > 0) return false
      return true
    })
  }, [data, filters])

  // Aggregate data by month
  const monthlyData = useMemo(() => {
    const monthlyMap = new Map()
    
    filteredData.forEach(row => {
      const key = `${row.YEAR}-${String(row.MONTH).padStart(2, '0')}`
      if (!monthlyMap.has(key)) {
        monthlyMap.set(key, {
          month: `${row.YEAR}-${String(row.MONTH).padStart(2, '0')}`,
          monthLabel: `${getMonthName(row.MONTH)} ${row.YEAR}`,
          retailSales: 0,
          retailTransfers: 0,
          warehouseSales: 0,
          totalSales: 0
        })
      }
      const entry = monthlyMap.get(key)
      entry.retailSales += row['RETAIL SALES']
      entry.retailTransfers += row['RETAIL TRANSFERS']
      entry.warehouseSales += row['WAREHOUSE SALES']
      entry.totalSales += row['RETAIL SALES'] + row['RETAIL TRANSFERS'] + row['WAREHOUSE SALES']
    })

    return Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month))
  }, [filteredData])

  // Aggregate data by supplier
  const supplierData = useMemo(() => {
    const supplierMap = new Map()
    
    filteredData.forEach(row => {
      const supplier = row.SUPPLIER || 'Unknown'
      if (!supplierMap.has(supplier)) {
        supplierMap.set(supplier, {
          supplier: supplier,
          retailSales: 0,
          retailTransfers: 0,
          warehouseSales: 0,
          totalSales: 0,
          recordCount: 0
        })
      }
      const entry = supplierMap.get(supplier)
      entry.retailSales += row['RETAIL SALES']
      entry.retailTransfers += row['RETAIL TRANSFERS']
      entry.warehouseSales += row['WAREHOUSE SALES']
      entry.totalSales += row['RETAIL SALES'] + row['RETAIL TRANSFERS'] + row['WAREHOUSE SALES']
      entry.recordCount += 1
    })

    return Array.from(supplierMap.values())
      .sort((a, b) => b.totalSales - a.totalSales)
      .slice(0, 20) // Top 20 suppliers
  }, [filteredData])

  // Warehouse sales segmentation
  const warehouseSegmentation = useMemo(() => {
    const hasWarehouse = filteredData.filter(row => row['WAREHOUSE SALES'] > 0)
    const noWarehouse = filteredData.filter(row => row['WAREHOUSE SALES'] === 0)
    
    const hasWarehouseTotal = hasWarehouse.reduce((sum, row) => 
      sum + row['RETAIL SALES'] + row['RETAIL TRANSFERS'] + row['WAREHOUSE SALES'], 0)
    const noWarehouseTotal = noWarehouse.reduce((sum, row) => 
      sum + row['RETAIL SALES'] + row['RETAIL TRANSFERS'] + row['WAREHOUSE SALES'], 0)

    return [
      { name: 'Has Warehouse Sales', value: hasWarehouseTotal, count: hasWarehouse.length },
      { name: 'No Warehouse Sales', value: noWarehouseTotal, count: noWarehouse.length }
    ]
  }, [filteredData])

  // Monthly warehouse vs retail comparison
  const monthlyWarehouseComparison = useMemo(() => {
    const monthlyMap = new Map()
    
    filteredData.forEach(row => {
      const key = `${row.YEAR}-${String(row.MONTH).padStart(2, '0')}`
      if (!monthlyMap.has(key)) {
        monthlyMap.set(key, {
          month: `${row.YEAR}-${String(row.MONTH).padStart(2, '0')}`,
          monthLabel: `${getMonthName(row.MONTH)} ${row.YEAR}`,
          warehouseSales: 0,
          retailSales: 0,
          retailTransfers: 0
        })
      }
      const entry = monthlyMap.get(key)
      entry.warehouseSales += row['WAREHOUSE SALES']
      entry.retailSales += row['RETAIL SALES']
      entry.retailTransfers += row['RETAIL TRANSFERS']
    })

    return Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month))
  }, [filteredData])

  // Monthly data segmented by supplier (firm)
  const monthlyDataBySupplier = useMemo(() => {
    // Get top suppliers by total sales
    const supplierTotals = new Map()
    filteredData.forEach(row => {
      const supplier = row.SUPPLIER || 'Unknown'
      const total = row['RETAIL SALES'] + row['RETAIL TRANSFERS'] + row['WAREHOUSE SALES']
      supplierTotals.set(supplier, (supplierTotals.get(supplier) || 0) + total)
    })
    
    // Get top 10 suppliers
    const topSuppliers = Array.from(supplierTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([supplier]) => supplier)
    
    // Create monthly map
    const monthlyMap = new Map()
    
    filteredData.forEach(row => {
      const supplier = row.SUPPLIER || 'Unknown'
      if (!topSuppliers.includes(supplier)) return // Only include top suppliers
      
      const key = `${row.YEAR}-${String(row.MONTH).padStart(2, '0')}`
      if (!monthlyMap.has(key)) {
        monthlyMap.set(key, {
          month: `${row.YEAR}-${String(row.MONTH).padStart(2, '0')}`,
          monthLabel: `${getMonthName(row.MONTH)} ${row.YEAR}`
        })
        // Initialize all suppliers to 0 for this month
        topSuppliers.forEach(sup => {
          monthlyMap.get(key)[sup] = 0
        })
      }
      const entry = monthlyMap.get(key)
      const totalSales = row['RETAIL SALES'] + row['RETAIL TRANSFERS'] + row['WAREHOUSE SALES']
      entry[supplier] = (entry[supplier] || 0) + totalSales
    })

    return Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month))
  }, [filteredData])

  function getMonthName(monthNum) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return months[monthNum - 1] || monthNum
  }

  // Calculate totals
  const totals = useMemo(() => {
    return filteredData.reduce((acc, row) => ({
      retailSales: acc.retailSales + row['RETAIL SALES'],
      retailTransfers: acc.retailTransfers + row['RETAIL TRANSFERS'],
      warehouseSales: acc.warehouseSales + row['WAREHOUSE SALES'],
      total: acc.total + row['RETAIL SALES'] + row['RETAIL TRANSFERS'] + row['WAREHOUSE SALES']
    }), { retailSales: 0, retailTransfers: 0, warehouseSales: 0, total: 0 })
  }, [filteredData])

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading data...</p>
      </div>
    )
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Warehouse & Retail Sales Dashboard</h1>
        <p className="subtitle">Segmented by Supplier and Warehouse</p>
        {/* Logout button for authenticated users */}
        {user && (
          <div className="user-info">
            <span>Logged in as: {user.email}</span>
            <button onClick={logout} className="logout-button">
              Logout
            </button>
          </div>
        )}
      </header>

      {/* Voter Registration Section - The Main Event */}
      {authLoading || (voteLoading && user) ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Verifying your existence...</p>
        </div>
      ) : !user ? (
        <Auth />
      ) : hasVoted || recentlySubmittedVote ? (
        <ThankYouMessage voteData={recentlySubmittedVote || voteData} />
      ) : (
        <VoterRegistration 
          user={user} 
          hasVoted={hasVoted}
          onVoteSubmitted={handleVoteSubmitted}
        />
      )}

      {/* Vote Results - Show everyone's votes (transparency!) */}
      {user && <VoteResults />}

      <div className="filters-panel">
        <h2>Segment Data</h2>
        <div className="filters-grid">
          <div className="filter-group">
            <label htmlFor="supplier-filter">Segment by Supplier:</label>
            <select
              id="supplier-filter"
              value={filters.supplier}
              onChange={(e) => setFilters({ ...filters, supplier: e.target.value })}
            >
              <option value="All">All Suppliers</option>
              {uniqueSuppliers.map(supplier => (
                <option key={supplier} value={supplier}>{supplier}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="warehouse-filter">Segment by Warehouse:</label>
            <select
              id="warehouse-filter"
              value={filters.warehouse}
              onChange={(e) => setFilters({ ...filters, warehouse: e.target.value })}
            >
              <option value="All">All Records</option>
              <option value="Has Warehouse Sales">Has Warehouse Sales</option>
              <option value="No Warehouse Sales">No Warehouse Sales</option>
            </select>
          </div>
        </div>

        <div className="totals-display">
          <div className="total-card">
            <h3>Total Retail Sales</h3>
            <p className="total-value">${totals.retailSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="total-card">
            <h3>Total Retail Transfers</h3>
            <p className="total-value">${totals.retailTransfers.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="total-card highlight">
            <h3>Total Warehouse Sales</h3>
            <p className="total-value">${totals.warehouseSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="total-card">
            <h3>Grand Total</h3>
            <p className="total-value">${totals.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
        </div>
      </div>

      <div className="charts-container">
        {/* Warehouse Segmentation Pie Chart */}
        <div className="chart-section">
          <h2>Warehouse Sales Segmentation</h2>
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={warehouseSegmentation}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent, value }) => `${name}: ${(percent * 100).toFixed(1)}% ($${value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })})`}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {warehouseSegmentation.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Warehouse vs Retail Comparison */}
        <div className="chart-section">
          <h2>Monthly Warehouse vs Retail Sales Comparison</h2>
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart data={monthlyWarehouseComparison}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="monthLabel" 
                angle={-45}
                textAnchor="end"
                height={100}
                interval={0}
              />
              <YAxis />
              <Tooltip 
                formatter={(value) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              />
              <Legend />
              <Bar dataKey="warehouseSales" fill="#ffc658" name="Warehouse Sales" />
              <Bar dataKey="retailSales" fill="#8884d8" name="Retail Sales" />
              <Bar dataKey="retailTransfers" fill="#82ca9d" name="Retail Transfers" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Sales Trend */}
        <div className="chart-section">
          <h2>Monthly Sales Trend (All Types)</h2>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="monthLabel" 
                angle={-45}
                textAnchor="end"
                height={100}
                interval={0}
              />
              <YAxis />
              <Tooltip 
                formatter={(value) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              />
              <Legend />
              <Line type="monotone" dataKey="retailSales" stroke="#8884d8" strokeWidth={2} name="Retail Sales" />
              <Line type="monotone" dataKey="retailTransfers" stroke="#82ca9d" strokeWidth={2} name="Retail Transfers" />
              <Line type="monotone" dataKey="warehouseSales" stroke="#ffc658" strokeWidth={3} name="Warehouse Sales" />
              <Line type="monotone" dataKey="totalSales" stroke="#ff7300" strokeWidth={3} name="Total Sales" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Top Suppliers by Sales */}
        <div className="chart-section">
          <h2>Top Suppliers by Total Sales (Segmented by Supplier)</h2>
          <ResponsiveContainer width="100%" height={500}>
            <BarChart data={supplierData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis 
                dataKey="supplier" 
                type="category" 
                width={200}
                tick={{ fontSize: 12 }}
              />
              <Tooltip content={<SupplierTooltip />} />
              <Legend />
              <Bar 
                dataKey="retailSales" 
                stackId="a" 
                fill="#8884d8" 
                name="Retail Sales"
                onClick={(data, index) => {
                  if (data && data.payload) {
                    alert(`Supplier: ${data.payload.supplier}\nTotal Sales: $${data.payload.totalSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)
                  }
                }}
                style={{ cursor: 'pointer' }}
              />
              <Bar 
                dataKey="retailTransfers" 
                stackId="a" 
                fill="#82ca9d" 
                name="Retail Transfers"
                onClick={(data, index) => {
                  if (data && data.payload) {
                    alert(`Supplier: ${data.payload.supplier}\nTotal Sales: $${data.payload.totalSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)
                  }
                }}
                style={{ cursor: 'pointer' }}
              />
              <Bar 
                dataKey="warehouseSales" 
                stackId="a" 
                fill="#ffc658" 
                name="Warehouse Sales"
                onClick={(data, index) => {
                  if (data && data.payload) {
                    alert(`Supplier: ${data.payload.supplier}\nTotal Sales: $${data.payload.totalSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)
                  }
                }}
                style={{ cursor: 'pointer' }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Total Sales */}
        <div className="chart-section">
          <h2>Monthly Total Sales</h2>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="monthLabel" 
                angle={-45}
                textAnchor="end"
                height={100}
                interval={0}
              />
              <YAxis />
              <Tooltip 
                formatter={(value) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              />
              <Legend />
              <Bar dataKey="totalSales" fill="#8884d8" name="Total Sales" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Data Segmented by Supplier (Firm) */}
        <div className="chart-section">
          <h2>Monthly Sales by Supplier (Firm)</h2>
          <ResponsiveContainer width="100%" height={500}>
            <LineChart data={monthlyDataBySupplier}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="monthLabel" 
                angle={-45}
                textAnchor="end"
                height={100}
                interval={0}
              />
              <YAxis />
              <Tooltip 
                formatter={(value, name) => {
                  return [`$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, name];
                }}
                labelFormatter={(label) => `Month: ${label}`}
              />
              <Legend />
              {monthlyDataBySupplier.length > 0 && Object.keys(monthlyDataBySupplier[0])
                .filter(key => key !== 'month' && key !== 'monthLabel')
                .map((supplier, index) => (
                  <Line 
                    key={supplier}
                    type="monotone" 
                    dataKey={supplier} 
                    stroke={COLORS[index % COLORS.length]} 
                    strokeWidth={2}
                    name={supplier}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                ))
              }
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="data-info">
        <p>Showing {filteredData.length.toLocaleString()} records out of {data.length.toLocaleString()} total records</p>
        <p>Warehouse Sales Records: {warehouseSegmentation[0]?.count.toLocaleString() || 0} | 
           Non-Warehouse Records: {warehouseSegmentation[1]?.count.toLocaleString() || 0}</p>
      </div>

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-links">
            <a 
              href="https://catalog.data.gov/dataset/warehouse-and-retail-sales" 
              target="_blank" 
              rel="noopener noreferrer"
              className="footer-link"
            >
              <span className="footer-link-icon">📊</span>
              <span>Source data: Warehouse and Retail Sales Dataset</span>
            </a>
            <a 
              href="https://github.com/jbaca1-ship-it/unit3quiz-v005-joeyb" 
              target="_blank" 
              rel="noopener noreferrer"
              className="footer-link"
            >
              <span className="footer-link-icon">🔗</span>
              <span>GitHub Repository</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
