const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Stockage des messages et utilisateurs
let messages = [];
let users = {};
const EXPIRATION = 24 * 60 * 60 * 1000; // 24 heures

// Supprime les anciens messages toutes les 10 minutes
setInterval(() => {
    const now = Date.now();
    messages = messages.filter(msg => now - msg.time < EXPIRATION);
}, 10 * 60 * 1000);

app.use(express.static(__dirname));

io.on('connection', (socket) => {

    // Nouvel utilisateur
    socket.on('login', username => {
        users[socket.id] = username;
        console.log(`${username} est connecté`);

        // Envoyer l'historique
        const now = Date.now();
        const recentMessages = messages.filter(msg => now - msg.time < EXPIRATION);
        socket.emit('chatHistory', recentMessages);

        // Notifier les autres
        socket.broadcast.emit('systemMessage', `${username} s'est connecté`);
        io.emit('updateUsers', Object.values(users));
    });

    // Recevoir un message
    socket.on('chatMessage', data => {
        const message = {...data, time: Date.now()};
        messages.push(message);
        socket.broadcast.emit('chatMessage', message);
    });

    // Déconnexion
    socket.on('disconnect', () => {
        const username = users[socket.id];
        if(username){
            console.log(`${username} est déconnecté`);
            socket.broadcast.emit('systemMessage', `${username} s'est déconnecté`);
            delete users[socket.id];
            io.emit('updateUsers', Object.values(users));
        }
    });
});

const PORT = 3000;
server.listen(PORT, () => console.log(`Serveur démarré sur http://localhost:${PORT}`));
