const http = require('http');
const app = require('./app');

const numeroPort = process.env.PORT || 3011;

const server = http.createServer(app);

server.listen(numeroPort, () => {
  console.log(`Le serveur Flappy Bird ecoute sur http://localhost:${numeroPort}`);
});