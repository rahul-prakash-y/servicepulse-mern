import mongoose from 'mongoose';

export async function connectDB() {
  const { MONGO_URI } = process.env;

  if (!MONGO_URI) {
    console.error('MONGO_URI is not configured.');
    process.exit(1);
  }

  const connection = await mongoose.connect(MONGO_URI);
  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
}
