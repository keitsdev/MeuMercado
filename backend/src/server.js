require('dotenv').config();
const app = require('./app');
const config = require('./config');

const server = app.listen(config.port, '0.0.0.0', () => {
  const database = config.hasSupabaseConfig ? 'Supabase' : 'memória (desenvolvimento, não persistente)';
  console.log(`Meu Mercado API disponível em http://localhost:${config.port} — dados: ${database}`);
});

function shutdown(signal) {
  console.log(`\n${signal}: a encerrar a API…`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
