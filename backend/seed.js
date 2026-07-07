import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Internship from './models/Internship.js';

dotenv.config();

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Create mentor (password auto-hashed by User model pre-save hook)
    let mentor = await User.findOne({ email: 'lavesh@mentorflow.com' });
    if (!mentor) {
      mentor = await User.create({
        name: 'Lavesh',
        email: 'lavesh@mentorflow.com',
        password: '123456',
        role: 'mentor',
        status: 'active',
      });
      console.log('✅ Mentor created: Lavesh (lavesh@mentorflow.com)');
    } else {
      console.log('ℹ️  Mentor already exists: Lavesh');
    }

    // Create student
    let student = await User.findOne({ email: 'teststudent1@mentorflow.com' });
    if (!student) {
      student = await User.create({
        name: 'teststudent1',
        email: 'teststudent1@mentorflow.com',
        password: '123456',
        role: 'student',
        status: 'active',
      });
      console.log('✅ Student created: teststudent1 (teststudent1@mentorflow.com)');
    } else {
      console.log('ℹ️  Student already exists: teststudent1');
    }

    // Create internship linking student to mentor
    const existingInternship = await Internship.findOne({
      student: student._id,
      mentor: mentor._id,
    });
    if (!existingInternship) {
      await Internship.create({
        student: student._id,
        mentor: mentor._id,
        title: 'Full Stack Development Internship',
        description: 'Web development internship under mentor Lavesh',
        startDate: new Date(),
        endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
        status: 'active',
      });
      console.log('✅ Internship created: teststudent1 under Lavesh (90 days)');
    } else {
      console.log('ℹ️  Internship already exists');
    }

    // Create admin
    let admin = await User.findOne({ email: 'admin@mentorflow.com' });
    if (!admin) {
      admin = await User.create({
        name: 'ADMIN',
        email: 'admin@mentorflow.com',
        password: '123456',
        role: 'admin',
        status: 'active',
      });
      console.log('✅ Admin created: ADMIN (admin@mentorflow.com)');
    } else {
      console.log('ℹ️  Admin already exists: ADMIN');
    }

    console.log('\n🎉 Seed complete!\n');
    console.log('Admin login:   admin@mentorflow.com / 123456');
    console.log('Mentor login:  lavesh@mentorflow.com / 123456');
    console.log('Student login: teststudent1@mentorflow.com / 123456\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error.stack || error);
    process.exit(1);
  }
};

seed();
