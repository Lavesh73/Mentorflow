import mongoose from 'mongoose';

const dailyRecordSchema = new mongoose.Schema(
  {
    internship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Internship',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    content: {
      type: String,
      default: '',
    },
    attachments: [
      {
        url: { type: String, required: true },
        filename: { type: String, required: true },
        mimetype: { type: String },
      },
    ],
    location: {
      latitude: { type: Number },
      longitude: { type: Number },
    },
  },
  {
    timestamps: true,
  }
);

// Ensure a student can only submit one record per internship per day
dailyRecordSchema.index({ internship: 1, student: 1, date: 1 }, { unique: true });

const DailyRecord = mongoose.model('DailyRecord', dailyRecordSchema);
export default DailyRecord;
