const express = require('express');
const path = require('path');
const app = express();
const sequelize = require('./config/database');
const User = require('./models/User');
const Booking = require('./models/Booking');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const PORT = process.env.PORT || 3000;
const SECRET_KEY = process.env.SECRET_KEY || "super_secret_activespace_key";

app.use(express.static(path.join(__dirname, 'frontend')));
app.use(express.json());

User.hasMany(Booking, { foreignKey: 'userId' });
Booking.belongsTo(User, { foreignKey: 'userId' });


function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

    if (!token) {
        return res.status(401).json({ message: "Токен не надано" });
    }

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) {
            return res.status(403).json({ message: "Недійсний токен" });
        }
        req.user = user; 
        next();
    });
}


app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        
        if (!name || !email || !password) {
            return res.status(400).json({ message: "Всі поля обов'язкові" });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: "Пароль має містити мінімум 6 символів" });
        }

        
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: "Email вже використовується" });
        }

        // Хешування пароля
        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(password, salt);

        
        const newUser = await User.create({
            name,
            email,
            password_hash,
            role: 'client'
        });

        res.status(201).json({ 
            message: "Реєстрація успішна!",
            userId: newUser.id 
        });

    } catch (error) {
        console.error("Помилка реєстрації:", error);
        res.status(500).json({ message: "Помилка сервера" });
    }
});


app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        
        if (!email || !password) {
            return res.status(400).json({ message: "Email та пароль обов'язкові" });
        }

        
        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(401).json({ message: "Невірний email або пароль" });
        }

    
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) {
            return res.status(401).json({ message: "Невірний email або пароль" });
        }

        // Створення JWT токена
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            SECRET_KEY,
            { expiresIn: '24h' }
        );

        res.json({
            message: "Вхід успішний!",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Помилка логіну:", error);
        res.status(500).json({ message: "Помилка сервера" });
    }
});


app.post('/api/bookings', authenticateToken, async (req, res) => {
    try {
        const { venueId, date, startHour, duration, totalPrice } = req.body;

        if (!venueId || !date || !startHour || !duration || !totalPrice) {
            return res.status(400).json({ message: "Всі поля обов'язкові" });
        }

        const booking = await Booking.create({
            venueId,
            date,
            startHour,
            duration,
            totalPrice,
            userId: req.user.id,
            status: 'pending'
        });

        res.status(201).json({
            message: "Бронювання створено!",
            booking
        });

    } catch (error) {
        console.error("Помилка створення бронювання:", error);
        res.status(500).json({ message: "Помилка сервера" });
    }
});


app.get('/api/bookings', authenticateToken, async (req, res) => {
    try {
        const bookings = await Booking.findAll({
            where: { userId: req.user.id },
            order: [['date', 'DESC']]
        });

        res.json({ bookings });

    } catch (error) {
        console.error("Помилка отримання бронювань:", error);
        res.status(500).json({ message: "Помилка сервера" });
    }
});


app.delete('/api/bookings/:id', authenticateToken, async (req, res) => {
    try {
        const bookingId = req.params.id;

        const booking = await Booking.findOne({
            where: { 
                id: bookingId,
                userId: req.user.id 
            }
        });

        if (!booking) {
            return res.status(404).json({ message: "Бронювання не знайдено" });
        }

        await booking.destroy();

        res.json({ message: "Бронювання скасовано" });

    } catch (error) {
        console.error("Помилка скасування бронювання:", error);
        res.status(500).json({ message: "Помилка сервера" });
    }
});


async function start() {
    try {
        await sequelize.sync({ force: false }); 
        console.log(" З'єднання з БД встановлено");

        app.listen(PORT, () => {
            console.log(` Сервер працює: http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error(" Помилка запуску:", error);
    }
}

start();