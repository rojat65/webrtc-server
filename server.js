const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require("socket.io");

// Render.com'un HTTPS yönlendirmesiyle uyumlu çalışması için
// 'trust proxy' ayarını ekliyoruz.
app.set('trust proxy', 1); 

const io = new Server(server, {
  cors: {
    origin: "*", // Her yerden erişime izin ver (Android uygulamaları için)
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// İki cihazın da katılacağı statik bir oda.
const ROOM_NAME = "private_stream_room_123";

app.get('/', (req, res) => {
  res.send('Signaling Server Aktif. Sadece WebSocket bağlantıları kabul edilir.');
});

io.on('connection', (socket) => {
  console.log('Bir istemci bağlandı:', socket.id);

  // Cihazlar odaya katılır
  socket.on('join-room', () => {
    socket.join(ROOM_NAME);
    console.log(`Cihaz ${socket.id} odaya katıldı: ${ROOM_NAME}`);
    socket.to(ROOM_NAME).emit('other_device_joined');
  });

  // CİHAZ A (İzleyici) -> CİHAZ B (Yayıncı)
  socket.on('start-stream', () => {
    console.log(`Cihaz A (${socket.id}) yayını başlatma komutu gönderdi.`);
    socket.to(ROOM_NAME).emit('start-stream');
  });

  // CİHAZ A (İzleyici) -> CİHAZ B (Yayıncı)
  socket.on('stop-stream', () => {
    console.log(`Cihaz A (${socket.id}) yayını durdurma komutu gönderdi.`);
    socket.to(ROOM_NAME).emit('stop-stream');
  });

  // --- WebRTC Sinyalleşme ---

  socket.on('offer', (offerSdp) => {
    console.log('Offer alındı, diğer cihaza iletiliyor...');
    socket.to(ROOM_NAME).emit('offer', offerSdp);
  });

  socket.on('answer', (answerSdp) => {
    console.log('Answer alındı, diğer cihaza iletiliyor...');
    socket.to(ROOM_NAME).emit('answer', answerSdp);
  });

  socket.on('ice-candidate', (candidate) => {
    socket.to(ROOM_NAME).emit('ice-candidate', candidate);
  });

  socket.on('disconnect', () => {
    console.log('Bir istemcinin bağlantısı kesildi:', socket.id);
    socket.to(ROOM_NAME).emit('device_disconnected');
  });
});

server.listen(PORT, () => {
  console.log(`Signaling server ${PORT} portunda çalışıyor...`);
});
