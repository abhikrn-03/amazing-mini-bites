# Amazing Mini Bites - Internal Bakery Management App

Internal admin tool for managing bakery customers, orders, and delivery calendar.

## Features

- 👥 **Customer Management** - Add, view, and search customers
- 📦 **Order Management** - Create orders with multiple items, track status
- 📅 **Calendar View** - Visual delivery schedule by month
- 📱 **Mobile-First Design** - Large tap targets, responsive layout
- 🎨 **Clean UI** - Powered by Pico.css for simplicity

## Tech Stack

- **Backend:** Node.js, Express
- **Database:** MongoDB Atlas
- **Template Engine:** EJS
- **CSS Framework:** Pico.css
- **Date Library:** Day.js

## Setup Instructions

### Prerequisites

- Node.js (LTS version)
- MongoDB Atlas account (free M0 cluster)

### Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd amazing-mini-bites
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment variables:**
   The `.env` file is already configured with MongoDB connection string.

4. **Seed the database (optional):**
   ```bash
   npm run seed
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```

6. **Access the app:**
   - Local: http://localhost:3000
   - Mobile (same network): http://<your-local-ip>:3000

## Usage

### Development

```bash
npm run dev    # Start with nodemon (auto-restart)
npm start      # Start without nodemon
npm run seed   # Seed database with sample data
```

### Accessing from Mobile

1. Find your Windows machine's local IP address:
   ```powershell
   ipconfig
   ```
   Look for "IPv4 Address" under your active network connection.

2. On your mobile device (connected to same WiFi):
   ```
   http://<your-ip-address>:3000
   ```

## Project Structure

```
amazing-mini-bites/
├── controllers/         # Business logic
│   ├── customerController.js
│   └── orderController.js
├── models/             # Mongoose schemas
│   ├── Customer.js
│   └── Order.js
├── routes/             # Express routes
│   ├── api.js
│   ├── calendar.js
│   ├── customers.js
│   └── orders.js
├── views/              # EJS templates
│   ├── calendar/
│   ├── customers/
│   ├── orders/
│   ├── home.ejs
│   ├── layout.ejs
│   └── 404.ejs
├── public/             # Static assets
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── calendar.js
│       └── main.js
├── scripts/            # Utility scripts
│   └── seed.js
├── server.js           # Express server
├── .env                # Environment variables
└── package.json        # Dependencies
```

## API Endpoints

### Customers
- `GET /api/customers?query=<search>` - List/search customers
- `POST /api/customers` - Create customer

### Orders
- `GET /api/orders?month=YYYY-MM` - Get orders by month
- `POST /api/orders` - Create order
- `GET /api/orders/:id` - Get single order

## Future Enhancements

- [ ] Authentication/login system
- [ ] HTTPS support
- [ ] Deployment to Mac Mini with PM2
- [ ] Reverse proxy (Nginx/Caddy)
- [ ] Email notifications
- [ ] Print receipts/invoices
- [ ] Advanced reporting

## License

MIT License - See LICENSE file
