import env from './config/env.js';
import { initializeFirebaseAdmin } from './config/firebaseAdmin.js';
import app from './app.js';

let serverInstance = null;

function startServer() {
  initializeFirebaseAdmin();

  serverInstance = app.listen(env.port, () => {
    console.info(
      `[Server] The Lost & Found Detective API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });
}

function shutdown(signal) {
  console.info(`[Server] Received ${signal}. Shutting down gracefully...`);
  if (serverInstance) {
    serverInstance.close(() => {
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
