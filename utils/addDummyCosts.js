require('dotenv').config();
const mongoose = require('mongoose');
const Order = require('../models/Order');

async function addDummyCosts() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find all orders
    const allOrders = await Order.find({ 
      status: { $ne: 'cancelled' }
    });

    console.log(`Found ${allOrders.length} total orders in database`);
    console.log('Adding/updating dummy costs for all orders...\n');

    let updated = 0;
    for (const order of allOrders) {
      // Generate random cost between 50-75% of total amount
      const costPercentage = 0.5 + Math.random() * 0.25; // 50% to 75%
      const costAmount = Math.round(order.total_amount * costPercentage * 100) / 100;
      
      order.cost_amount = costAmount;
      // profit_amount will be auto-calculated by pre-save middleware
      await order.save();
      
      updated++;
      console.log(`Updated Order #${order.order_id}: Cost ₹${costAmount.toFixed(2)}, Profit ₹${order.profit_amount.toFixed(2)}`);
    }

    console.log(`\n✅ Successfully updated ${updated} orders with dummy cost data`);
    
    // Close connection
    await mongoose.connection.close();
    console.log('✅ MongoDB connection closed');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
}

addDummyCosts();
