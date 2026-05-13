
const SPORTS = {
  all: { label: 'Усі', emoji: '🌐' },
  tennis: { label: 'Теніс', emoji: '🎾' },
  football: { label: 'Футбол', emoji: '⚽' },
  basketball: { label: 'Баскетбол', emoji: '🏀' },
  yoga: { label: 'Йога', emoji: '🧘‍♀️' },
  volleyball: { label: 'Волейбол', emoji: '🏐' },
};

const IMAGES = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
  'linear-gradient(135deg, #fccb90 0%, #d57eeb 100%)',
  'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)',
];

let venues = [
  { id: 1, name: 'Тенісний корт "Еліт"', sport: 'tennis', price: 500, desc: 'Хард, критий, LED-освітлення', img: 0 },
  { id: 2, name: 'Футбольне поле "Динамо"', sport: 'football', price: 800, desc: 'Штучна трава, 40x20м', img: 1 },
  { id: 3, name: 'Баскетбольний зал "Сокіл"', sport: 'basketball', price: 600, desc: 'Паркет, 3 кільця, роздягальні', img: 2 },
  { id: 4, name: 'Студія йоги "Гармонія"', sport: 'yoga', price: 300, desc: 'Килимки, дзеркала, кондиціонер', img: 3 },
  { id: 5, name: 'Тенісний корт "Відкритий"', sport: 'tennis', price: 350, desc: 'Грунт, відкритий, 2 корти', img: 4 },
  { id: 6, name: 'Волейбольний майданчик "Пляж"', sport: 'volleyball', price: 400, desc: 'Пісок, сітка, душові', img: 5 },
  { id: 7, name: 'Міні-футбол "Арена"', sport: 'football', price: 1200, desc: 'Критий, професійне покриття', img: 6 },
  { id: 8, name: 'Баскетбол "Стріт"', sport: 'basketball', price: 250, desc: 'Вуличний, асфальт, 2 кільця', img: 7 },
];

let bookings = [];
let currentUser = null;
let selectedVenueId = null;
let activeSport = 'all';
let nextId = 9;

function isPrimeTime(hour, date) {
  const d = new Date(date);
  const weekend = d.getDay() === 0 || d.getDay() === 6;
  return (hour >= 18 && hour < 22) || weekend;
}

function calcPrice(venue, startHour, duration, date) {
  let total = 0;
  let primeExtra = 0;
  for (let h = startHour; h < startHour + duration; h++) {
    const base = venue.price;
    if (isPrimeTime(h, date)) {
      primeExtra += base * 0.2;
    }
    total += base;
  }
  return { base: total, prime: primeExtra, total: total + primeExtra };
}

function toast(msg, isError) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast show' + (isError ? ' error' : '');
  setTimeout(() => el.className = 'toast', 3000);
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
}

// ===== NAVIGATION =====
document.querySelectorAll('[data-page]').forEach(el => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    const page = el.dataset.page;
    if ((page === 'bookings' || page === 'admin') && !currentUser) {
      openModal('modal-auth');
      return;
    }
    showPage(page);
  });
});

function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelectorAll('.nav a[data-page]').forEach(a => {
    a.classList.toggle('active', a.dataset.page === page);
  });
  if (page === 'catalog') renderVenues();
  if (page === 'bookings') renderBookings();
  if (page === 'admin') renderSchedule();
  // Close mobile nav
  document.getElementById('nav').classList.remove('open');
  document.getElementById('burger').classList.remove('open');
  window.scrollTo(0, 0);
}

// Burger
document.getElementById('burger').addEventListener('click', () => {
  document.getElementById('burger').classList.toggle('open');
  document.getElementById('nav').classList.toggle('open');
});

// ===== AUTH =====
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    
    if (btn.dataset.tab === 'login') {
      tabLogin.classList.remove('hidden-element');
      tabRegister.classList.add('hidden-element');
    } else {
      tabLogin.classList.add('hidden-element');
      tabRegister.classList.remove('hidden-element');
    }
  });
});



document.getElementById('btn-auth').addEventListener('click', (e) => {
  e.preventDefault();
  
  if (currentUser || localStorage.getItem('token')) {
    // Видаляємо дані сесії
    currentUser = null;
    localStorage.removeItem('token');
    
    updateAuthUI();
    toast('Ви вийшли з акаунту');
    showPage('home');
  } else {
    openModal('modal-auth');
  }
});

document.getElementById('btn-login').addEventListener('click', async () => {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-pass').value;

  if (!email || !password) return toast('Заповніть усі поля', true);

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (response.ok) {
      // Зберігаємо користувача та токен
      currentUser = data.user;
      localStorage.setItem('token', data.token); // Зберігаємо токен для майбутніх запитів [cite: 158]
      
      closeModal('modal-auth');
      updateAuthUI();
      toast('Ласкаво просимо, ' + currentUser.name + '!');
      
      // Якщо це адмін, відкриваємо доступ до адмінки [cite: 288]
      if (currentUser.role === 'admin') {
          renderSchedule();
      }
    } else {
      toast(data.message || 'Невірний логін або пароль', true);
    }
  } catch (error) {
    toast('Помилка зєднання з сервером', true);
  }
});

document.getElementById('btn-register').addEventListener('click', async () => {
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-pass').value;

  // Базова валідація на фронтенді
  if (!name || !email || !password) return toast('Заповніть усі поля', true);
  if (password.length < 6) return toast('Пароль має бути мін. 6 символів', true);

  try {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    const data = await response.json();

    if (response.ok) {
      toast('Акаунт створено! Тепер ви можете увійти.');
      // Перемикаємо вкладку на "Вхід"
      document.querySelector('[data-tab="login"]').click();
    } else {
      toast(data.message || 'Помилка реєстрації', true);
    }
  } catch (error) {
    toast('Сервер недоступний', true);
  }
});

function updateAuthUI() {
  const btn = document.getElementById('btn-auth');
  const navBookings = document.getElementById('nav-bookings');
  const navAdmin = document.getElementById('nav-admin');
  if (currentUser) {
    btn.textContent = currentUser.name + ' (вийти)';
    btn.classList.add('logged-in');
    navBookings.classList.remove('hidden-element');
    
    if (currentUser.role === 'admin') {
      navAdmin.classList.remove('hidden-element');
    } else {
      navAdmin.classList.add('hidden-element');
    }
  } else {
    btn.textContent = 'Увійти';
    btn.classList.remove('logged-in');
    navBookings.classList.add('hidden-element');
    navAdmin.classList.add('hidden-element');
  }
}

// ===== FILTERS =====
function renderFilters() {
  const container = document.getElementById('filters');
  container.innerHTML = Object.entries(SPORTS).map(([key, s]) =>
    `<button class="filter-btn ${key === activeSport ? 'active' : ''}" data-sport="${key}">${s.emoji} ${s.label}</button>`
  ).join('');
  container.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeSport = btn.dataset.sport;
      renderFilters();
      renderVenues();
    });
  });
}

// ===== VENUES =====
function renderVenues() {
  renderFilters();
  const grid = document.getElementById('venues-grid');
  const filtered = activeSport === 'all' ? venues : venues.filter(v => v.sport === activeSport);
  if (!filtered.length) {
    grid.innerHTML = '<div class="empty-state"><div class="icon">😞</div><p>Майданчиків не знайдено</p></div>';
    return;
  }
  grid.innerHTML = filtered.map(v => `
    <div class="card">
      <div class="card-img" style="background:${IMAGES[v.img % IMAGES.length]};">
        <div class="card-badge">${SPORTS[v.sport]?.label || v.sport}</div>
      </div>
      <div class="card-body">
        <h3>${v.name}</h3>
        <p class="card-meta">${v.desc}</p>
        <div class="card-price">
          <span class="amount">${v.price} грн</span>
          <span class="unit">/ година</span>
        </div>
        <div class="card-prime">⚠️ Прайм-тайм (18-22, вихідні): ${Math.round(v.price * 1.2)} грн/год</div>
        <button class="btn-book" data-id="${v.id}">📅 Забронювати</button>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('.btn-book').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!currentUser) {
        openModal('modal-auth');
        return;
      }
      openBookingModal(parseInt(btn.dataset.id));
    });
  });
}

// ===== BOOKING MODAL =====
function openBookingModal(venueId) {
  selectedVenueId = venueId;
  const venue = venues.find(v => v.id === venueId);
  document.getElementById('booking-venue-name').textContent = 'Бронювання: ' + venue.name;

  // Set min date to today
  const dateInput = document.getElementById('booking-date');
  const today = new Date().toISOString().split('T')[0];
  dateInput.min = today;
  dateInput.value = today;

  // Time slots 9-21
  const startSelect = document.getElementById('booking-start');
  startSelect.innerHTML = '';
  for (let h = 9; h <= 21; h++) {
    const opt = document.createElement('option');
    opt.value = h;
    opt.textContent = h + ':00';
    startSelect.appendChild(opt);
  }

  updatePriceSummary();
  openModal('modal-booking');
}

function updatePriceSummary() {
  const venue = venues.find(v => v.id === selectedVenueId);
  if (!venue) return;
  const date = document.getElementById('booking-date').value;
  const startHour = parseInt(document.getElementById('booking-start').value);
  const duration = parseInt(document.getElementById('booking-duration').value);
  const p = calcPrice(venue, startHour, duration, date);

  document.getElementById('ps-base').textContent = p.base + ' грн';
  const primeRow = document.getElementById('ps-prime-row');
  const primeNote = document.getElementById('prime-note');
  if (p.prime > 0) {
    primeRow.classList.remove('hidden-element');
    primeRow.classList.add('flex-row');
    primeNote.classList.remove('hidden-element');
    document.getElementById('ps-prime').textContent = '+' + p.prime + ' грн';
  } else {
    primeRow.classList.add('hidden-element');
    primeRow.classList.remove('flex-row');
    primeNote.classList.add('hidden-element');
  }
  document.getElementById('ps-total').textContent = p.total + ' грн';
}

['booking-date', 'booking-start', 'booking-duration'].forEach(id => {
  document.getElementById(id).addEventListener('change', updatePriceSummary);
});

document.getElementById('btn-confirm-booking').addEventListener('click', async () => {
  // 1. Додати перевірку venue
  const venue = venues.find(v => v.id === selectedVenueId);
  if (!venue) {
    return toast('Майданчик не знайдено', true);
  }

  // 2. Отримати всі дані
  const date = document.getElementById('booking-date').value;
  const startHour = parseInt(document.getElementById('booking-start').value);
  const duration = parseInt(document.getElementById('booking-duration').value);

  // 3. Розширена валідація
  if (!date) return toast('Оберіть дату', true);
  if (!startHour || startHour < 0 || startHour > 23) {
    return toast('Оберіть коректний час початку', true);
  }
  if (!duration || duration < 1) {
    return toast('Оберіть тривалість', true);
  }

  // 4. Перевірка токена
  const token = localStorage.getItem('token');
  if (!token) {
    return toast('Будь ласка, увійдіть у систему', true);
  }

  // 5. Розрахунок ціни
  const priceData = calcPrice(venue, startHour, duration, date);
  if (!priceData || !priceData.total) {
    return toast('Помилка розрахунку ціни', true);
  }

  // 6. Заблокувати кнопку під час запиту
  const btnConfirm = document.getElementById('btn-confirm-booking');
  const originalText = btnConfirm.textContent;
  btnConfirm.disabled = true;
  btnConfirm.textContent = 'Обробка...';

  try {
    const response = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        venueId: selectedVenueId,
        date,
        startHour,
        duration,
        totalPrice: priceData.total
      })
    });

    const data = await response.json();

    if (response.ok) {
      closeModal('modal-booking');
      toast(`Бронювання підтверджено! ${venue.name}, ${date}`);
      
      // Оновлюємо список бронювань
      if (document.getElementById('page-bookings')?.classList.contains('active')) {
        await renderBookings();
      }
      
      // Очищаємо форму (опціонально)
      document.getElementById('booking-date').value = '';
      document.getElementById('booking-start').value = '';
      document.getElementById('booking-duration').value = '';
      
    } else {
      // Обробка специфічних помилок
      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('token'); // Видаляємо невалідний токен
        toast('Сесія закінчилась. Увійдіть знову', true);
        // Перенаправлення на логін (якщо є функція)
        // showLoginPage();
      } else {
        toast(data.message || 'Помилка бронювання', true);
      }
    }
    
  } catch (error) {
    console.error('Помилка бронювання:', error);
    toast('Помилка з\'єднання з сервером', true);
    
  } finally {
    // Розблокувати кнопку
    btnConfirm.disabled = false;
    btnConfirm.textContent = originalText;
  }
});

// ===== MY BOOKINGS =====
async function renderBookings() {
  const container = document.getElementById('bookings-container');
  const token = localStorage.getItem('token');

  // 1. Перевірка авторизації
  if (!token) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">🔒</div>
        <p>Увійдіть, щоб побачити свої бронювання</p>
      </div>
    `;
    return;
  }

  // 2. Показати індикатор завантаження
  container.innerHTML = `
    <div class="loading-state">
      <div class="spinner"></div>
      <p>Завантаження бронювань...</p>
    </div>
  `;

  try {
    // 3. Отримуємо бронювання з сервера
    const response = await fetch('/api/bookings', {
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    // 4. Обробка помилок авторизації
    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem('token');
      container.innerHTML = `
        <div class="empty-state">
          <div class="icon">⚠️</div>
          <p>Сесія закінчилась. Будь ласка, увійдіть знову</p>
        </div>
      `;
      // Опціонально: перенаправити на сторінку логіну
      // showLoginPage();
      return;
    }

    // 5. Перевірка успішності запиту
    if (!response.ok) {
      throw new Error('Помилка отримання бронювань');
    }

    const data = await response.json();
    const myBookings = data.bookings || [];

    // 6. Пустий список
    if (!myBookings.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="icon">📋</div>
          <p>У вас поки немає бронювань</p>
          <button class="btn-primary" onclick="showPage('page-venues')">Забронювати майданчик</button>
        </div>
      `;
      return;
    }

    // 7. Рендеримо список бронювань
    container.innerHTML = `
      <div class="bookings-list">
        ${myBookings.map(booking => renderBookingCard(booking)).join('')}
      </div>
    `;

    // 8. Додаємо обробники для кнопок скасування
    attachCancelHandlers(container, token);

  } catch (error) {
    console.error('Помилка завантаження бронювань:', error);
    container.innerHTML = `
      <div class="error-state">
        <div class="icon">❌</div>
        <p>Помилка завантаження даних</p>
        <button class="btn-secondary" onclick="renderBookings()">Спробувати ще раз</button>
      </div>
    `;
  }
}

// Функція для рендерингу однієї картки бронювання
function renderBookingCard(booking) {
  // Знаходимо майданчик (з перевіркою існування venues)
  const venue = (window.venues || []).find(v => v.id === booking.venueId);
  const venueName = venue ? venue.name : 'Майданчик не знайдено';
  
  // Форматування часу
  const endHour = booking.startHour + booking.duration;
  const timeRange = `${String(booking.startHour).padStart(2, '0')}:00 – ${String(endHour).padStart(2, '0')}:00`;
  
  // Визначаємо чи можна скасувати
  const canCancel = booking.status === 'pending' || booking.status === 'active';
  
  // Переклад статусів
  const statusLabels = {
    'pending': 'Очікує',
    'confirmed': 'Підтверджено',
    'active': 'Активне',
    'cancelled': 'Скасовано',
    'completed': 'Завершено'
  };
  const statusText = statusLabels[booking.status] || booking.status;

  return `
    <div class="booking-item" data-booking-id="${booking.id}">
      <div class="booking-info">
        <h4>${venueName}</h4>
        <p>📅 ${formatDate(booking.date)} | ⏰ ${timeRange} | 💰 ${booking.totalPrice} грн</p>
      </div>
      <div class="booking-flex-row">
        <span class="booking-status status-${booking.status}">${statusText}</span>
        ${canCancel ? `
          <button class="btn-cancel" data-id="${booking.id}">
            Скасувати
          </button>
        ` : ''}
      </div>
    </div>
  `;
}

// Функція для форматування дати (опціонально)
function formatDate(dateString) {
  const date = new Date(dateString);
  const options = { day: 'numeric', month: 'long', year: 'numeric' };
  return date.toLocaleDateString('uk-UA', options);
}

// Функція для додавання обробників скасування
function attachCancelHandlers(container, token) {
  container.querySelectorAll('.btn-cancel').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      
      const bookingId = btn.dataset.id;
      const bookingCard = btn.closest('.booking-item');
      
      // Підтвердження
      if (!confirm('Ви впевнені, що хочете скасувати це бронювання?')) {
        return;
      }

      // Блокуємо кнопку
      btn.disabled = true;
      btn.textContent = 'Скасування...';

      try {
        const response = await fetch(`/api/bookings/${bookingId}`, {
          method: 'DELETE',
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          toast('✅ Бронювання скасовано');
          
          // Анімація видалення (опціонально)
          if (bookingCard) {
            bookingCard.style.opacity = '0.5';
            bookingCard.style.transition = 'opacity 0.3s';
          }
          
          // Оновлюємо список через невелику затримку
          setTimeout(() => renderBookings(), 300);
          
        } else {
          const data = await response.json();
          toast(data.message || 'Помилка скасування', true);
          btn.disabled = false;
          btn.textContent = 'Скасувати';
        }
        
      } catch (error) {
        console.error('Помилка скасування:', error);
        toast('Помилка з\'єднання з сервером', true);
        btn.disabled = false;
        btn.textContent = 'Скасувати';
      }
    });
  });
}

function canCancelBooking(booking) {
  const bookingStart = new Date(booking.date + 'T' + String(booking.startHour).padStart(2, '0') + ':00:00');
  const hoursLeft = (bookingStart - new Date()) / (1000 * 60 * 60);
  return hoursLeft >= 12;
}

// ===== ADMIN =====
document.getElementById('btn-add-venue').addEventListener('click', () => {
  const name = document.getElementById('admin-name').value.trim();
  const sport = document.getElementById('admin-sport').value;
  const price = parseInt(document.getElementById('admin-price').value);
  const desc = document.getElementById('admin-desc').value.trim();

  if (!name || !price) return toast('Вкажіть назву та ціну', true);

  venues.push({
    id: nextId++,
    name,
    sport,
    price,
    desc: desc || SPORTS[sport].label,
    img: Math.floor(Math.random() * IMAGES.length),
  });

  document.getElementById('admin-name').value = '';
  document.getElementById('admin-price').value = '';
  document.getElementById('admin-desc').value = '';
  toast('Майданчик "' + name + '" додано!');
  renderSchedule();
});

function renderSchedule() {
  const body = document.getElementById('schedule-body');
  const today = new Date().toISOString().split('T')[0];
  body.innerHTML = venues.map(v => {
    let cells = `<td><strong>${v.name}</strong></td>`;
    for (let h = 9; h <= 21; h++) {
      const booked = bookings.find(b =>
        b.venueId === v.id &&
        b.date === today &&
        b.status === 'active' &&
        h >= b.startHour &&
        h < b.startHour + b.duration
      );
      cells += `<td>${booked ? '<span class="slot-busy">Зайнято</span>' : '<span class="slot-free">Вільно</span>'}</td>`;
    }
    return `<tr>${cells}</tr>`;
  }).join('');
}

// Close modals on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.classList.remove('open');
  });
});

// ===== INIT =====
renderVenues();