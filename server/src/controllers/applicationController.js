import mongoose from 'mongoose';
import Application, { STATUSES } from '../models/Application.js';
import { HttpError } from '../middleware/errors.js';

const EDITABLE = ['company', 'role', 'status', 'appliedOn', 'deadline', 'link', 'notes'];

// Copy only allowed fields, so a client cannot set `owner` or `_id`.
function pickFields(body = {}) {
  return Object.fromEntries(EDITABLE.filter((key) => key in body).map((key) => [key, body[key]]));
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function list(req, res) {
  const { status, search, sort } = req.query;
  const filter = { owner: req.userId };

  if (STATUSES.includes(status)) filter.status = status;
  if (typeof search === 'string' && search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }];
  }

  const applications = await Application.find(filter).sort({ appliedOn: -1, createdAt: -1 });

  if (sort === 'deadline') {
    // MongoDB would put empty deadlines first, so order these in JavaScript.
    const time = (app) => app.deadline?.getTime() ?? Number.MAX_SAFE_INTEGER;
    applications.sort((a, b) => time(a) - time(b));
  }

  res.json(applications);
}

export async function stats(req, res) {
  const groups = await Application.aggregate([
    // aggregate() does not convert strings to ObjectId automatically.
    { $match: { owner: new mongoose.Types.ObjectId(req.userId) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const { _id, count } of groups) byStatus[_id] = count;

  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  res.json({ total, byStatus });
}

export async function create(req, res) {
  const application = await Application.create({ ...pickFields(req.body), owner: req.userId });
  res.status(201).json(application);
}

export async function update(req, res) {
  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, owner: req.userId },
    pickFields(req.body),
    { returnDocument: 'after', runValidators: true }
  );
  if (!application) throw new HttpError(404, 'Application not found');
  res.json(application);
}

export async function remove(req, res) {
  const application = await Application.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (!application) throw new HttpError(404, 'Application not found');
  res.status(204).end();
}
