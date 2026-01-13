const Order = require('../models/Order');

// View reports page
exports.viewReports = async (req, res) => {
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

    // Get summary statistics
    const summary = await Order.aggregate([
      {
        $match: {
          delivery_date: { $gte: startDate, $lte: endDate },
          status: { $ne: 'cancelled' }
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$total_amount' },
          totalCost: { $sum: { $ifNull: ['$cost_amount', 0] } },
          totalProfit: { $sum: { $ifNull: ['$profit_amount', 0] } },
          orderCount: { $sum: 1 },
          ordersWithCost: {
            $sum: { $cond: [{ $ne: ['$cost_amount', null] }, 1, 0] }
          }
        }
      }
    ]);

    const stats = summary.length > 0 ? summary[0] : {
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
    let groupFormat, sortField;
    
    if (period === 'year') {
      groupFormat = '%Y-%m';
      sortField = { _id: 1 };
    } else if (period === 'week') {
      groupFormat = '%Y-%m-%d';
      sortField = { _id: 1 };
    } else {
      groupFormat = '%Y-%m-%d';
      sortField = { _id: 1 };
    }

    const timeSeriesData = await Order.aggregate([
      {
        $match: {
          delivery_date: { $gte: startDate, $lte: endDate },
          status: { $ne: 'cancelled' }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: groupFormat, date: '$delivery_date' } },
          revenue: { $sum: '$total_amount' },
          cost: { $sum: { $ifNull: ['$cost_amount', 0] } },
          profit: { $sum: { $ifNull: ['$profit_amount', 0] } },
          orders: { $sum: 1 }
        }
      },
      { $sort: sortField }
    ]);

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
exports.getCustomReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start and end dates are required' });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    const summary = await Order.aggregate([
      {
        $match: {
          delivery_date: { $gte: start, $lte: end },
          status: { $ne: 'cancelled' }
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$total_amount' },
          totalCost: { $sum: { $ifNull: ['$cost_amount', 0] } },
          totalProfit: { $sum: { $ifNull: ['$profit_amount', 0] } },
          orderCount: { $sum: 1 },
          ordersWithCost: {
            $sum: { $cond: [{ $ne: ['$cost_amount', null] }, 1, 0] }
          }
        }
      }
    ]);

    const stats = summary.length > 0 ? summary[0] : {
      totalRevenue: 0,
      totalCost: 0,
      totalProfit: 0,
      orderCount: 0,
      ordersWithCost: 0
    };

    stats.profitMargin = stats.totalRevenue > 0 
      ? ((stats.totalProfit / stats.totalRevenue) * 100).toFixed(2)
      : 0;

    const timeSeriesData = await Order.aggregate([
      {
        $match: {
          delivery_date: { $gte: start, $lte: end },
          status: { $ne: 'cancelled' }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$delivery_date' } },
          revenue: { $sum: '$total_amount' },
          cost: { $sum: { $ifNull: ['$cost_amount', 0] } },
          profit: { $sum: { $ifNull: ['$profit_amount', 0] } },
          orders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      stats,
      timeSeriesData
    });
  } catch (err) {
    console.error('Error fetching custom report:', err);
    res.status(500).json({ error: 'Error fetching report' });
  }
};
