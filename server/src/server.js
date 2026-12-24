require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 5000;

connectDB().finally(() => {
  app.listen(PORT, () => console.log(`[server] NexaHire API listening on port ${PORT}`));
});
