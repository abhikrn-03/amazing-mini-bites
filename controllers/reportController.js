const { db } = require('../models/database');

// View reports page
exports.viewReports = (req, res) => {
  try {
    const period = req.query.period || 'month';
    const currentDate = new Date();
    
    let startDate, endDate;
    
    // Calculate date range based on period
    switch (period) {
      case 'custom':
        if (req.query.startDate && req.query.endDate) {
          startDate = new Date(req.query.startDate);
          endDate = new Date(req.query.endDate);
          // Set end date to end of day
          endDate.setHours(23, 59, 59, 999);
        } else {
          // Default to current month if dates not provided
          startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
          endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        }
        break;
      case 'week':
        startDate = new Date(currentDate);
        startDate.setDate(currentDate.getDate() - 7);
        endDate = currentDate;
        break;
      case 'year':
        startDate = new Date(currentDate.getFullYear(), 0, 1);
        endDate = new Date(currentDate.getFullYear(), 11, 31);
        break;
      case 'month':
      default:
        startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        break;
    }

    const startDateStr = startDate.toISOString();
    const endDateStr = endDate.toISOString();

    // Get summary statistics
    const summaryResult = db.prepare(`
      SELECT 
        COUNT(*) as orderCount,
        COALESCE(SUM(total_amount), 0) as totalRevenue,
        COALESCE(SUM(cost_amount), 0) as totalCost,
        COALESCE(SUM(profit_amount), 0) as totalProfit,
        SUM(CASE WHEN cost_amount IS NOT NULL THEN 1 ELSE 0 END) as ordersWithCost
      FROM orders
      WHERE delivery_date >= ? AND delivery_date <= ?
      AND status != 'cancelled'
    `).get(startDateStr, endDateStr);

    const stats = summaryResult || {
      totalRevenue: 0,
      totalCost: 0,
      totalProfit: 0,
      orderCount: 0,
      ordersWithCost: 0
    };

    // Calculate profit margin
    stats.profitMargin = stats.totalRevenue > 0 
      ? ((stats.totalProfit / stats.totalRevenue) * 100).toFixed(2)
      : 0;

    // Get time-series data for charts
    let dateFormat;
    
    if (period === 'year') {
      dateFormat = '%Y-%m';
    } else {
      dateFormat = '%Y-%m-%d';
    }

    const timeSeriesData = db.prepare(`
      SELECT 
        strftime('${dateFormat}', delivery_date) as _id,
        SUM(total_amount) as revenue,
        COALESCE(SUM(cost_amount), 0) as cost,
        COALESCE(SUM(profit_amount), 0) as profit,
        COUNT(*) as orders
      FROM orders
      WHERE delivery_date >= ? AND delivery_date <= ?
      AND status != 'cancelled'
      GROUP BY strftime('${dateFormat}', delivery_date)
      ORDER BY _id ASC
    `).all(startDateStr, endDateStr);

    res.render('reports/index', {
      title: 'Financial Reports',
      stats,
      timeSeriesData: JSON.stringify(timeSeriesData),
      period,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    });
  } catch (err) {
    console.error('Error loading reports:', err);
    res.status(500).send('Error loading reports');
  }
};

// Get custom date range report
exports.getCustomReport = (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start and end dates are required' });
    }

    const start = new Date(startDate).toISOString();
    const end = new Date(endDate).toISOString();

    // Get summary statistics
    const summaryResult = db.prepare(`
      SELECT 
        COUNT(*) as orderCount,
        COALESCE(SUM(total_amount), 0) as totalRevenue,
        COALESCE(SUM(cost_amount), 0) as totalCost,
        COALESCE(SUM(profit_amount), 0) as totalProfit,
        SUM(CASE WHEN cost_amount IS NOT NULL THEN 1 ELSE 0 END) as ordersWithCost
      FROM orders
      WHERE delivery_date >= ? AND delivery_date <= ?
      AND status != 'cancelled'
    `).get(start, end);

    const stats = summaryResult || {
      totalRevenue: 0,
      totalCost: 0,
      totalProfit: 0,
      orderCount: 0,
      ordersWithCost: 0
    };

    stats.profitMargin = stats.totalRevenue > 0 
      ? ((stats.totalProfit / stats.totalRevenue) * 100).toFixed(2)
      : 0;

    const timeSeriesData = db.prepare(`
      SELECT 
        strftime('%Y-%m-%d', delivery_date) as _id,
        SUM(total_amount) as revenue,
        COALESCE(SUM(cost_amount), 0) as cost,
        COALESCE(SUM(profit_amount), 0) as profit,
        COUNT(*) as orders
      FROM orders
      WHERE delivery_date >= ? AND delivery_date <= ?
      AND status != 'cancelled'
      GROUP BY strftime('%Y-%m-%d', delivery_date)
      ORDER BY _id ASC
    `).all(start, end);

    res.json({
      stats,
      timeSeriesData
    });
  } catch (err) {
    console.error('Error fetching custom report:', err);
    res.status(500).json({ error: 'Error fetching report' });
  }
};
