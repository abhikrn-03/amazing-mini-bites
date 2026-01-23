const Customer = require('../models/Customer');
const Order = require('../models/Order');
const { db, BackupManager } = require('../models/database');

// Sample customer data with more variety
const sampleCustomers = [
  {
    name: 'Sarah Johnson',
    phone: '555-0101',
    email: 'sarah.j@email.com',
    address: '123 Main St',
    city: 'Cityville',
    important_dates: [
      { occasion: 'Birthday', date: '2026-03-15' },
      { occasion: 'Anniversary', date: '2026-07-22' }
    ]
  },
  {
    name: 'Michael Chen',
    phone: '555-0102',
    email: 'mchen@email.com',
    address: '456 Oak Ave',
    city: 'Townsburg',
    important_dates: [
      { occasion: 'Birthday', date: '2026-05-10' }
    ]
  },
  {
    name: 'Emma Davis',
    phone: '555-0103',
    email: 'emma.d@email.com',
    address: '789 Pine Rd',
    city: 'Villageton',
    important_dates: [
      { occasion: 'Wedding Anniversary', date: '2026-06-18' },
      { occasion: 'Son\'s Birthday', date: '2026-04-25' }
    ]
  },
  {
    name: 'James Wilson',
    phone: '555-0104',
    address: '321 Elm St',
    city: 'Hamletville',
    important_dates: [
      { occasion: 'Corporate Event', date: '2026-08-30' }
    ]
  },
  {
    name: 'Olivia Brown',
    phone: '555-0105',
    email: 'olivia.brown@email.com',
    address: '654 Maple Dr',
    city: 'Cityville',
    important_dates: []
  },
  {
    name: 'Liam Martinez',
    phone: '555-0106',
    email: 'liam.m@email.com',
    address: '987 Birch Ln',
    city: 'Metropolis',
    important_dates: [
      { occasion: 'Graduation Party', date: '2026-05-20' }
    ]
  },
  {
    name: 'Ava Thompson',
    phone: '555-0107',
    email: 'ava.t@email.com',
    address: '147 Cedar Ave',
    city: 'Cityville',
    important_dates: [
      { occasion: 'Baby Shower', date: '2026-04-12' }
    ]
  },
  {
    name: 'Noah Rodriguez',
    phone: '555-0108',
    address: '258 Willow Way',
    city: 'Townsburg',
    important_dates: [
      { occasion: 'Retirement Party', date: '2026-09-15' }
    ]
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
  { name: 'Brownie Bite', price: 3.50 },
  { name: 'Strawberry Shortcake', price: 5.25 },
  { name: 'Tiramisu Mini', price: 6.50 }
];

const deliveryLocations = [
  'Home Delivery',
  'Office Building',
  'Community Center',
  'Church Hall',
  'School Cafeteria',
  'Restaurant Venue',
  'Hotel Banquet Hall',
  'Park Pavilion'
];

function seedDatabase() {
  try {
    console.log('🌱 Starting database seed...');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    db.prepare('DELETE FROM order_items').run();
    db.prepare('DELETE FROM orders').run();
    db.prepare('DELETE FROM customer_dates').run();
    db.prepare('DELETE FROM customers').run();
    console.log('✅ Cleared existing data');

    // Insert customers
    console.log('👥 Creating customers...');
    const customerIds = [];
    
    for (const customerData of sampleCustomers) {
      const customer = Customer.create(customerData);
      customerIds.push(customer.id);
    }
    
    console.log(`✅ Created ${customerIds.length} customers`);

    // Create orders for the next 3 weeks
    console.log('📦 Creating orders...');
    let orderCount = 0;
    const today = new Date();

    customerIds.forEach((customerId, idx) => {
      // Create 2-4 orders per customer
      const numOrders = 2 + Math.floor(Math.random() * 3);
      
      for (let i = 0; i < numOrders; i++) {
        const daysAhead = Math.floor(Math.random() * 21) + 1; // 1-21 days ahead
        const deliveryDate = new Date(today);
        deliveryDate.setDate(today.getDate() + daysAhead);
        deliveryDate.setHours(10 + Math.floor(Math.random() * 8), 0, 0, 0);

        // Random items (1-4 different items)
        const numItems = 1 + Math.floor(Math.random() * 4);
        const orderItems = [];

        for (let j = 0; j < numItems; j++) {
          const item = sampleItems[Math.floor(Math.random() * sampleItems.length)];
          const quantity = 6 + Math.floor(Math.random() * 19); // 6-24 units
          orderItems.push({
            name: item.name,
            quantity: quantity,
            price: item.price
          });
        }

        const statuses = ['pending', 'confirmed', 'in-progress'];
        const status = statuses[Math.floor(Math.random() * statuses.length)];
        
        const deliveryLocation = deliveryLocations[Math.floor(Math.random() * deliveryLocations.length)];

        // Randomly add cost/profit for some orders (60% of orders)
        const hasCost = Math.random() < 0.6;
        const totalAmount = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const costAmount = hasCost ? totalAmount * (0.3 + Math.random() * 0.3) : null; // 30-60% cost

        const order = Order.create({
          customer_id: customerId,
          delivery_date: deliveryDate.toISOString(),
          delivery_location: deliveryLocation,
          items: orderItems,
          status: status,
          notes: i === 0 ? 'Regular customer - high priority' : (Math.random() < 0.3 ? 'Special dietary requirements noted' : ''),
          cost_amount: costAmount ? parseFloat(costAmount.toFixed(2)) : null
        });

        orderCount++;
      }
    });

    console.log(`✅ Created ${orderCount} orders`);

    // Sync backups
    console.log('💾 Syncing backups...');
    BackupManager.syncBackups();

    console.log('\n🎉 Database seeded successfully!');
    console.log('📊 Summary:');
    console.log(`   - Customers: ${customerIds.length}`);
    console.log(`   - Orders: ${orderCount}`);
    console.log(`   - Important Dates: ${sampleCustomers.reduce((sum, c) => sum + c.important_dates.length, 0)}`);
    console.log('\n🚀 You can now start the server with: npm run dev\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Error seeding database:', err);
    process.exit(1);
  }
}

seedDatabase();
