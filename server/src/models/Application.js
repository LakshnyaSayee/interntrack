import mongoose from 'mongoose';

export const STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];

const applicationSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: [true, 'Company is required'], trim: true, maxlength: 80 },
    role: { type: String, required: [true, 'Role is required'], trim: true, maxlength: 80 },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Invalid status' },
      default: 'Applied',
    },
    appliedOn: { type: Date, default: Date.now },
    deadline: { type: Date, default: null },
    link: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
      // Only web links, so a "javascript:" URL can never become a clickable link.
      match: [/^(https?:\/\/\S+)?$/i, 'Link must start with http:// or https://'],
    },
    notes: { type: String, trim: true, default: '', maxlength: 1000 },
  },
  { timestamps: true }
);

export default mongoose.model('Application', applicationSchema);
