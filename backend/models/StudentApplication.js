import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const studentApplicationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    fatherName: {
      type: String,
      required: [true, "Father's Name is required"],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    phone: {
      type: String,
      required: [true, 'Phone/Mobile is required'],
      trim: true,
    },
    instituteName: {
      type: String,
      required: [true, 'Institute Name is required'],
      trim: true,
    },
    institutePhone: {
      type: String,
      required: [true, 'Institute Phone is required'],
      trim: true,
    },
    instituteEmail: {
      type: String,
      required: [true, 'Institute Email is required'],
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid institute email address',
      ],
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
    },
    yearSemester: {
      type: String,
      required: [true, 'Year/Semester is required'],
      trim: true,
    },
    cgpaPercentage: {
      type: String,
      required: [true, 'CGPA/Percentage is required'],
      trim: true,
    },
    proposedTopic: {
      type: String,
      required: [true, 'Proposed topic for Training is required'],
      trim: true,
    },
    trainingFrom: {
      type: Date,
      required: [true, 'Training start date is required'],
    },
    trainingTo: {
      type: Date,
      required: [true, 'Training end date is required'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['Ward of DLJ employee', 'Ward of Defence Personnel', 'Others'],
    },
    categoryEmployeeName: {
      type: String,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'approved', 'rejected'],
        message: '{VALUE} is not a valid status',
      },
      default: 'pending',
    },
    location: {
      latitude: { type: Number },
      longitude: { type: Number },
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
studentApplicationSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

const StudentApplication = mongoose.model('StudentApplication', studentApplicationSchema);

export default StudentApplication;
