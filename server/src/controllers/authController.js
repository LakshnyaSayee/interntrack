import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { HttpError } from '../middleware/errors.js';

// Rejects non-strings too, which blocks query injection such as { "$ne": null }.
function readString(body, field) {
  const value = body?.[field];
  if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, `${field} is required`);
  return value;
}

function sendSession(res, status, user) {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.status(status).json({ token, user: { id: user.id, name: user.name, email: user.email } });
}

export async function register(req, res) {
  const name = readString(req.body, 'name');
  const email = readString(req.body, 'email');
  const password = readString(req.body, 'password');
  // bcrypt only reads the first 72 bytes of a password.
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, 'Password must be 8 to 72 characters');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });
  sendSession(res, 201, user);
}

export async function login(req, res) {
  const email = readString(req.body, 'email').trim().toLowerCase();
  const password = readString(req.body, 'password');

  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for both cases, so nobody can probe which emails exist.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Wrong email or password');
  }
  sendSession(res, 200, user);
}
