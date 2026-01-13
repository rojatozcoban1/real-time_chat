const { DataTypes } = require('sequelize');
const { sequelize } = require('../db'); // Bir önceki adımda oluşturduğumuz db.js

const User = sequelize.define('User', {
    // Benzersiz kullanıcı kimliği
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    // Kullanıcı adı (unique: true ile benzersiz olmasını sağlıyoruz)
    username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    // E-posta adresi (hesap bilgisi olarak kullanılacak)
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: { isEmail: true }
    },
    // Şifre (bcrypt ile hash'lenmiş olarak saklanacak)
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    // Hesap bilgisi eklentisi: Hakkımda yazısı
    bio: {
        type: DataTypes.TEXT,
        defaultValue: "Merhaba, ben bir sohbet tutkunuyum!"
    },
    // Profil resmi için dosya yolu veya URL
    profilePic: {
        type: DataTypes.STRING,
        defaultValue: ""
    }
}, {
    timestamps: true // createdAt ve updatedAt alanlarını otomatik ekler
});

module.exports = User;