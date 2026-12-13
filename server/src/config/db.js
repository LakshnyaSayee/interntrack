import mongoose from 'mongoose';

export function connectDB(uri) {
  if (!uri) throw new Error('MongoDB connection string is missing');
  return mongoose.connect(uri);
}
