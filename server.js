const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors'); // 1. CORS paketini dahil ettik
const { connectDB, sequelize } = require('./db');
const User = require('./models/User');

const app = express();

// 2. Middleware sıralaması çok önemlidir, CORS en üstte olmalı
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "http://localhost:3000",
        methods: ["GET", "POST"]
    },
    maxHttpBufferSize: 1e7
});

connectDB();
sequelize.sync({ force: false })
    .then(() => console.log("MySQL Tabloları Hazır! 🛡️"))
    .catch(err => console.error("Tablo Hatası: ", err));

// --- API ROTLARI ---

app.post("/api/register", async (req, res) => {
    try {
        const { username, email, password } = req.body;
        const userExists = await User.findOne({ where: { email } });
        if (userExists) return res.status(400).json({ message: "E-posta kullanımda!" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await User.create({
            username,
            email,
            password: hashedPassword
        });
        res.status(201).json({ message: "Kayıt başarılı!", userId: newUser.id });
    } catch (error) {
        res.status(500).json({ message: "Sunucu hatası!" });
    }
});

app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ where: { email } });
        if (!user) return res.status(404).json({ message: "Kullanıcı bulunamadı!" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: "Hatalı şifre!" });

        const token = jwt.sign({ id: user.id }, "gizli_anahtar_123", { expiresIn: "1h" });
        res.status(200).json({
            token,
            user: { id: user.id, username: user.username, bio: user.bio, email: user.email }
        });
    } catch (error) {
        res.status(500).json({ message: "Giriş hatası!" });
    }
});

app.put("/api/user/update", async (req, res) => {
    try {
        const { userId, bio } = req.body;
        const user = await User.findByPk(userId);
        if (!user) return res.status(404).json({ message: "Kullanıcı bulunamadı!" });

        user.bio = bio;
        await user.save();

        res.status(200).json({ message: "Profil başarıyla güncellendi!", user });
    } catch (error) {
        res.status(500).json({ message: "Güncelleme sırasında hata oluştu!" });
    }
});

// --- SOCKET.IO MANTIĞI ---

io.on('connection', (socket) => {
    console.log(`Kullanıcı Bağlandı: ${socket.id}`);

    socket.on("join_room", (room) => {
        socket.join(room);
        console.log(`Kullanıcı ${socket.id}, ${room} odasına katıldı.`);
    });

    socket.on("send_message", (data) => {
        socket.to(data.room).emit("receive_message", data);
    });

    socket.on("typing", (data) => {
        socket.to(data.room).emit("display_typing", data);
    });

    socket.on('disconnect', () => {
        console.log('Kullanıcı ayrıldı: ' + socket.id);
    });
});

const PORT = 3001;
server.listen(PORT, () => {
    console.log(`Sunucu ${PORT} portunda çalışıyor...`);
});