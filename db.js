const { Sequelize } = require('sequelize');

// Buradaki bilgileri kendi MySQL bilgilerine göre doldur
const sequelize = new Sequelize('chat_db', 'root', 'Rojhat.1907', {
    host: 'localhost',
    dialect: 'mysql',
    logging: false // Terminalde sürekli SQL sorgusu görmemek için kapatabilirsin
});

const connectDB = async () => {
    try {
        await sequelize.authenticate();
        console.log('MySQL Bağlantısı Başarılı! ✅');
    } catch (error) {
        console.error('Bağlantı Hatası: ❌', error);
    }
};

module.exports = { sequelize, connectDB };