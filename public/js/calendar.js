// Calendar functionality
let currentDate = dayjs();
let ordersData = [];

async function fetchOrders(month) {
  try {
    const response = await fetch(`/api/orders?month=${month}`);
    if (!response.ok) throw new Error('Failed to fetch orders');
    ordersData = await response.json();
    renderCalendar();
  } catch (err) {
    console.error('Error fetching orders:', err);
  }
}

function renderCalendar() {
  const year = currentDate.year();
  const month = currentDate.month();
  
  // Update header
  document.getElementById('currentMonth').textContent = currentDate.format('MMMM YYYY');

  // Get first and last day of month
  const firstDay = dayjs(new Date(year, month, 1));
  const lastDay = firstDay.endOf('month');
  const startDate = firstDay.startOf('week');
  const endDate = lastDay.endOf('week');

  // Build calendar grid
  const grid = document.getElementById('calendarGrid');
  grid.innerHTML = '';

  // Day headers
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  dayNames.forEach(day => {
    const header = document.createElement('div');
    header.className = 'calendar-day-header';
    header.textContent = day;
    grid.appendChild(header);
  });

  // Calendar days
  let currentDay = startDate;
  while (currentDay.isBefore(endDate) || currentDay.isSame(endDate, 'day')) {
    const dayElement = document.createElement('div');
    dayElement.className = 'calendar-day';

    const isCurrentMonth = currentDay.month() === month;
    const isToday = currentDay.isSame(dayjs(), 'day');

    if (!isCurrentMonth) {
      dayElement.classList.add('other-month');
    }
    if (isToday) {
      dayElement.classList.add('today');
    }

    // Day number
    const dayNumber = document.createElement('div');
    dayNumber.className = 'calendar-day-number';
    dayNumber.textContent = currentDay.date();
    dayElement.appendChild(dayNumber);

    // Find orders for this day
    const dayOrders = ordersData.filter(order => {
      return dayjs(order.delivery_date).isSame(currentDay, 'day');
    });

    if (dayOrders.length > 0 && isCurrentMonth) {
      // Order count badge
      const countBadge = document.createElement('div');
      countBadge.className = 'order-count';
      countBadge.textContent = dayOrders.length;
      dayElement.appendChild(countBadge);

      // Show first few orders
      const ordersContainer = document.createElement('div');
      ordersContainer.className = 'calendar-day-orders';
      
      dayOrders.slice(0, 3).forEach(order => {
        const orderBadge = document.createElement('div');
        orderBadge.className = 'order-badge';
        orderBadge.textContent = order.customer_id.name;
        ordersContainer.appendChild(orderBadge);
      });

      dayElement.appendChild(ordersContainer);

      // Click handler to show modal
      dayElement.addEventListener('click', () => {
        showOrdersModal(currentDay, dayOrders);
      });
    }

    grid.appendChild(dayElement);
    currentDay = currentDay.add(1, 'day');
  }
}

function showOrdersModal(date, orders) {
  const modal = document.getElementById('orderModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalContent = document.getElementById('modalContent');

  modalTitle.textContent = `Orders for ${date.format('MMMM D, YYYY')}`;

  modalContent.innerHTML = '';
  orders.forEach(order => {
    const orderDiv = document.createElement('div');
    orderDiv.className = 'modal-order';
    orderDiv.innerHTML = `
      <h4>${order.customer_id.name}</h4>
      <p><strong>Time:</strong> ${dayjs(order.delivery_date).format('h:mm A')}</p>
      <p><strong>Status:</strong> <span class="badge badge-${order.status}">${order.status}</span></p>
      <p><strong>Amount:</strong> ₹${order.total_amount.toFixed(2)}</p>
      <p><strong>Items:</strong> ${order.items.length} item(s)</p>
    `;
    orderDiv.addEventListener('click', () => {
      window.location.href = `/orders/${order._id}`;
    });
    modalContent.appendChild(orderDiv);
  });

  modal.showModal();
}

// Navigation handlers
document.getElementById('prevMonth').addEventListener('click', () => {
  currentDate = currentDate.subtract(1, 'month');
  const monthStr = currentDate.format('YYYY-MM');
  fetchOrders(monthStr);
});

document.getElementById('nextMonth').addEventListener('click', () => {
  currentDate = currentDate.add(1, 'month');
  const monthStr = currentDate.format('YYYY-MM');
  fetchOrders(monthStr);
});

// Close modal
document.getElementById('closeModal').addEventListener('click', () => {
  document.getElementById('orderModal').close();
});

// Close modal when clicking outside (on backdrop)
document.getElementById('orderModal').addEventListener('click', (e) => {
  const modal = document.getElementById('orderModal');
  // If the click is directly on the dialog (backdrop), close it
  if (e.target === modal) {
    modal.close();
  }
});

// Initial load
if (document.getElementById('calendarGrid')) {
  const monthStr = currentDate.format('YYYY-MM');
  fetchOrders(monthStr);
}
