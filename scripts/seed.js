require('dotenv').config();
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Order = require('../models/Order');

// Sample data
const sampleCustomers = [
  {
    name: 'Sarah Johnson',
    phone: '555-0101',
    email: 'sarah.j@email.com',
    address: '123 Main St, Cityville',
    notes: 'Prefers chocolate flavors'
  },
  {
    name: 'Michael Chen',
    phone: '555-0102',
    email: 'mchen@email.com',
    address: '456 Oak Ave, Townsburg',
    notes: 'Gluten-free only'
  },
  {
    name: 'Emma Davis',
    phone: '555-0103',
    email: 'emma.d@email.com',
    address: '789 Pine Rd, Villageton',
    notes: 'Regular customer - vanilla cupcakes'
  },
  {
    name: 'James Wilson',
    phone: '555-0104',
    address: '321 Elm St, Hamletville',
    notes: 'Corporate orders - bulk discounts'
  },
  {
    name: 'Olivia Brown',
    phone: '555-0105',
    email: 'olivia.brown@email.com',
    address: '654 Maple Dr, Cityville'
  }
];

const sampleItems = [
  { name: 'Chocolate Cupcake', price: 4.50 },
  { name: 'Vanilla Cupcake', price: 4.00 },
  { name: 'Red Velvet Cupcake', price: 5.00 },
  { name: 'Lemon Cupcake', price: 4.50 },
  { name: 'Carrot Cake Mini', price: 5.50 },
  { name: 'Gluten-Free Chocolate', price: 6.00 },
  { name: 'Mini Cheesecake', price: 5.00 },
  { name: 'Brownie Bite', price: 3.50 }
];

async function seedDatabase() {
  try {
    console.log('🌱 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await Customer.deleteMany({});
    await Order.deleteMany({});

    // Insert customers
    console.log('👥 Creating customers...');
    const customers = await Customer.insertMany(sampleCustomers);
    console.log(`✅ Created ${customers.length} customers`);

    // Create orders for the next 2 weeks
    console.log('📦 Creating orders...');
    const orders = [];
    const today = new Date();

    customers.forEach((customer, idx) => {
      // Create 2-3 orders per customer
      const numOrders = 2 + Math.floor(Math.random() * 2);
      
      for (let i = 0; i < numOrders; i++) {
        const daysAhead = Math.floor(Math.random() * 14) + 1;
        const deliveryDate = new Date(today);
        deliveryDate.setDate(today.getDate() + daysAhead);
        deliveryDate.setHours(10 + Math.floor(Math.random() * 8), 0, 0, 0);

        // Random items
        const numItems = 1 + Math.floor(Math.random() * 3);
        const orderItems = [];
        let total = 0;

        for (let j = 0; j < numItems; j++) {
          const item = sampleItems[Math.floor(Math.random() * sampleItems.length)];
          const qty = 6 + Math.floor(Math.random() * 19); // 6-24
          orderItems.push({
            name: item.name,
            qty: qty,
            price: item.price
          });
          total += qty * item.price;
        }

        const statuses = ['pending', 'confirmed', 'in-progress'];
        const status = statuses[Math.floor(Math.random() * statuses.length)];

        orders.push({
          customer_id: customer._id,
          delivery_date: deliveryDate,
          items: orderItems,
          total_amount: total,
          status: status,
          notes: i === 0 ? 'First order of the week' : ''
        });
      }
    });

    await Order.insertMany(orders);
    console.log(`✅ Created ${orders.length} orders`);

    console.log('\n🎉 Database seeded successfully!');
    console.log('📊 Summary:');
    console.log(`   - Customers: ${customers.length}`);
    console.log(`   - Orders: ${orders.length}`);
    console.log('\n🚀 You can now start the server with: npm run dev\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Error seeding database:', err);
    process.exit(1);
  }
}

seedDatabase();
