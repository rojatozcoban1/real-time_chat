import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import './App.css';

const socket = io.connect("http://localhost:3001");

function App() {
  // Auth State
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");

  // Profil State
  const [newBio, setNewBio] = useState("");
  const [isEditingBio, setIsEditingBio] = useState(false);

  // Chat/Oda State
  const [room, setRoom] = useState("Genel"); // Varsayılan oda
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);
  const [typingStatus, setTypingStatus] = useState("");
  const [roomsList] = useState(["Genel", "Yazılım", "Oyun", "Müzik"]); // Örnek odalar

  const handleAuth = async () => {
    try {
      const endpoint = isRegisterMode ? "/api/register" : "/api/login";
      const payload = isRegisterMode ? { username, email, password } : { email, password };
      const response = await axios.post(`http://localhost:3001${endpoint}`, payload);

      if (!isRegisterMode) {
        localStorage.setItem("token", response.data.token);
        setUser(response.data.user);
        setUsername(response.data.user.username);
        // Giriş yapınca otomatik genel odaya bağlan
        socket.emit("join_room", "Genel");
      } else {
        alert("Kayıt başarılı! Giriş yapabilirsiniz.");
        setIsRegisterMode(false);
      }
    } catch (error) {
      alert("Kimlik doğrulama hatası!");
    }
  };

  const changeRoom = (newRoom) => {
    if (room !== newRoom) {
      setChat([]); // Oda değişince ekranı temizle
      setRoom(newRoom);
      socket.emit("join_room", newRoom);
    }
  };

  const sendMessage = async () => {
    if (message !== "") {
      const messageData = {
        room,
        author: username,
        type: "text",
        message: message,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      await socket.emit("send_message", messageData);
      setChat((list) => [...list, messageData]);
      setMessage("");
    }
  };

  useEffect(() => {
    socket.on("receive_message", (data) => {
      setChat((list) => [...list, data]);
    });
    socket.on("display_typing", (data) => {
      setTypingStatus(`${data.author} yazıyor...`);
      setTimeout(() => setTypingStatus(""), 3000);
    });
    return () => socket.off();
  }, []);

  // --- RENDERING ---

  if (!user) {
    return (
      <div className="auth-overlay">
        <div className="auth-card">
          <h3>{isRegisterMode ? "Hesap Oluştur" : "Tekrar Hoş Geldin!"}</h3>
          <p>{isRegisterMode ? "Aramıza katılmak için bilgileri doldur." : "Seni tekrar gördüğümüze sevindik!"}</p>
          {isRegisterMode && (
            <input type="text" placeholder="Kullanıcı Adı" onChange={(e) => setUsername(e.target.value)} />
          )}
          <input type="email" placeholder="E-posta" onChange={(e) => setEmail(e.target.value)} />
          <input type="password" placeholder="Şifre" onChange={(e) => setPassword(e.target.value)} />
          <button onClick={handleAuth}>{isRegisterMode ? "Kaydol" : "Giriş Yap"}</button>
          <p className="auth-toggle" onClick={() => setIsRegisterMode(!isRegisterMode)}>
            {isRegisterMode ? "Zaten hesabın var mı?" : "Bir hesaba mı ihtiyacın var?"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      {/* SOL PANEL: SIDEBAR */}
      <div className="sidebar">
        <div className="sidebar-header">Discord Clone</div>
        <div className="room-list">
          {roomsList.map((r) => (
            <div
              key={r}
              className={`room-item ${room === r ? "active" : ""}`}
              onClick={() => changeRoom(r)}
            >
              {r}
            </div>
          ))}
        </div>

        {/* KULLANICI PANELİ */}
        <div className="user-settings-panel">
          <div className="user-info-block" onClick={() => setIsEditingBio(!isEditingBio)}>
            <div className="avatar-placeholder">{username[0]?.toUpperCase()}</div>
            <div className="user-text">
              <div className="message-username">{username}</div>
              <div className="message-timestamp" style={{ fontSize: '10px' }}>#0001</div>
            </div>
          </div>
        </div>
      </div>

      {/* SAĞ PANEL: CHAT */}
      <div className="chat-container">
        <div className="chat-header">
          <h3># {room}</h3>
        </div>

        <div className="messages-list">
          {chat.map((msg, i) => (
            <div key={i} className="message-row">
              <div className="avatar-placeholder">{msg.author[0]?.toUpperCase()}</div>
              <div className="message-text-content">
                <div className="message-user-meta">
                  <span className="message-username">{msg.author}</span>
                  <span className="message-timestamp">{msg.time}</span>
                </div>
                <div className="message-body">{msg.message}</div>
              </div>
            </div>
          ))}
          {typingStatus && <div className="message-timestamp" style={{ paddingLeft: '16px' }}>{typingStatus}</div>}
        </div>

        <div className="chat-input-wrapper">
          <div className="input-box-container">
            <input
              placeholder={`#${room} kanalına mesaj gönder`}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                socket.emit("typing", { room, author: username });
              }}
              onKeyPress={(e) => e.key === "Enter" && sendMessage()}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;