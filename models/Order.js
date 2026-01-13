const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  customer_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  delivery_date: {
    type: Date,
    required: true
  },
  items: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    qty: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true,
      min: 0
    }
  }],
  total_amount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  notes: {
    type: String,
    trim: true
  },
  cost_amount: {
    type: Number,
    min: 0,
    default: null
  },
  profit_amount: {
    type: Number,
    default: null
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// Pre-save middleware to calculate profit
orderSchema.pre('save', function(next) {
  if (this.cost_amount !== null && this.total_amount !== null) {
    this.profit_amount = this.total_amount - this.cost_amount;
  }
  next();
});

// Index for calendar queries
orderSchema.index({ delivery_date: 1 });
orderSchema.index({ customer_id: 1 });

module.exports = mongoose.model('Order', orderSchema);
