require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Backend running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Could not start the backend:', error.message);
    console.error('Check that MongoDB is running and backend/.env has the correct MONGO_URI.');
    process.exit(1);
  }
}

startServer();
