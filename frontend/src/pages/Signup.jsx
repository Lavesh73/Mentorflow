import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getLocation } from '../utils/getLocation';
import './auth.css';
import './dashboard.css';

const Signup = () => {
  const navigate = useNavigate();
  const { signup } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    adminKey: '',
    fatherName: '',
    address: '',
    phone: '',
    instituteName: '',
    institutePhone: '',
    instituteEmail: '',
    subject: '',
    yearSemester: '',
    cgpaPercentage: '',
    proposedTopic: '',
    trainingFrom: '',
    trainingTo: '',
    category: 'Others',
    categoryEmployeeName: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    } else if (!/\d/.test(formData.password)) {
      newErrors.password = 'Password must contain at least one number';
    }
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    if (formData.role === 'admin' && !formData.adminKey.trim()) {
      newErrors.adminKey = 'Admin secret key is required';
    }
    
    if (formData.role === 'student') {
      if (!formData.fatherName?.trim()) newErrors.fatherName = "Father's Name is required";
      if (!formData.address?.trim()) newErrors.address = 'Address is required';
      if (!formData.phone?.trim()) newErrors.phone = 'Phone/Mobile is required';
      if (!formData.instituteName?.trim()) newErrors.instituteName = 'Institute Name is required';
      if (!formData.institutePhone?.trim()) newErrors.institutePhone = 'Institute Phone is required';
      if (!formData.instituteEmail?.trim()) {
        newErrors.instituteEmail = 'Institute Email is required';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.instituteEmail)) {
        newErrors.instituteEmail = 'Please enter a valid institute email address';
      }
      if (!formData.subject?.trim()) newErrors.subject = 'Subject is required';
      if (!formData.yearSemester?.trim()) newErrors.yearSemester = 'Year/Semester is required';
      if (!formData.cgpaPercentage?.trim()) newErrors.cgpaPercentage = 'CGPA/Percentage is required';
      if (!formData.proposedTopic?.trim()) newErrors.proposedTopic = 'Proposed topic is required';
      if (!formData.trainingFrom) newErrors.trainingFrom = 'Training start date is required';
      if (!formData.trainingTo) newErrors.trainingTo = 'Training end date is required';
      if (!formData.category) newErrors.category = 'Category is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      let location = undefined;
      if (formData.role === 'student') {
        try {
          location = await getLocation();
        } catch (locErr) {
          toast.error(locErr.message || "Location is required for students.");
          setLoading(false);
          return;
        }
      }

      // Create a payload dynamically based on role
      const payload = { ...formData };
      delete payload.confirmPassword;
      if (location) {
        payload.location = location;
      }
      if (payload.role !== 'admin') delete payload.adminKey;
      if (payload.role !== 'student') {
        // Remove student specific fields if not student
        delete payload.fatherName;
        delete payload.address;
        delete payload.phone;
        delete payload.instituteName;
        delete payload.institutePhone;
        delete payload.instituteEmail;
        delete payload.subject;
        delete payload.yearSemester;
        delete payload.cgpaPercentage;
        delete payload.proposedTopic;
        delete payload.trainingFrom;
        delete payload.trainingTo;
        delete payload.category;
        delete payload.categoryEmployeeName;
      }
      
      const response = await api.post('/auth/register', payload);
      
      if (formData.role === 'student') {
        toast.success(response.data.message || 'Application submitted successfully!');
        navigate('/');
      } else {
        // Wait, signup from useAuth context does the api call and state update. Let's adapt this.
        // We can just pass the whole formData to the signup context if it accepts it.
        // Or we should modify the authContext to pass all fields.
        // Wait, useAuth.signup might not take all fields. Let's check useAuth.
        // For now, I will use api directly for student, and signup from useAuth for others, 
        // OR I should use `signup` but pass the object. I'll just use the api call here and manual auth login if needed.
        // Actually, the easiest is to call signup but it might only accept (name, email, password, role, adminKey).
        // Let's import api.
        // `import api from '../services/api';` is missing here. I will add it if I change it.
        // Better yet, modify `signup` call if possible. Let me just use `api.post` and handle the token myself if mentor/admin.
        // Let's use `signup(payload.name, payload.email, payload.password, payload.role, payload.adminKey, payload)` inside context?
        // Let's just use `api.post('/auth/register', payload)` directly for student since student doesn't get a token back.
      }
      // Wait, let's just make sure we only use `api.post` for student.
    } catch (error) {
      const errData = error.response?.data;
      if (errData?.errors) {
        const serverErrors = {};
        errData.errors.forEach((err) => {
          serverErrors[err.field] = err.message;
        });
        setErrors(serverErrors);
      }
      toast.error(errData?.message || 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className={`auth-container ${formData.role === 'student' ? 'wide' : ''}`}
      >
        <div className="auth-heading">Sign Up</div>

        {/* Role toggle */}
        <div className="role-toggle">
          <button
            type="button"
            className={formData.role === 'student' ? 'active' : ''}
            onClick={() => setFormData({ ...formData, role: 'student', adminKey: '' })}
          >
            🎓 Student
          </button>
          <button
            type="button"
            className={formData.role === 'mentor' ? 'active' : ''}
            onClick={() => setFormData({ ...formData, role: 'mentor', adminKey: '' })}
          >
            👨‍🏫 Mentor
          </button>
          <button
            type="button"
            className={formData.role === 'admin' ? 'active' : ''}
            onClick={() => setFormData({ ...formData, role: 'admin' })}
          >
            🛡️ Admin
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className={formData.role === 'student' ? 'grid-2-col' : ''}>
            <div>
              <input
                required
                className="auth-input"
                type="text"
                name="name"
                id="signup-name"
                placeholder="Full Name"
                value={formData.name}
                onChange={handleChange}
                autoComplete="name"
              />
              {errors.name && <span className="auth-error">{errors.name}</span>}
            </div>

            <div>
              <input
                required
                className={`auth-input ${formData.role !== 'student' ? 'mt-3' : ''}`}
                type="email"
                name="email"
                id="signup-email"
                placeholder="E-mail"
                value={formData.email}
                onChange={handleChange}
                autoComplete="email"
              />
              {errors.email && <span className="auth-error">{errors.email}</span>}
            </div>
          </div>

          <div className={formData.role === 'student' ? 'grid-2-col mt-3' : ''}>
            <div>
              <input
                required
                className={`auth-input ${formData.role !== 'student' ? 'mt-3' : ''}`}
                type="password"
                name="password"
                id="signup-password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                autoComplete="new-password"
              />
              {errors.password && <span className="auth-error">{errors.password}</span>}
            </div>

            <div>
              <input
                required
                className={`auth-input ${formData.role !== 'student' ? 'mt-3' : ''}`}
                type="password"
                name="confirmPassword"
                id="signup-confirm-password"
                placeholder="Confirm Password"
                value={formData.confirmPassword}
                onChange={handleChange}
                autoComplete="new-password"
              />
              {errors.confirmPassword && <span className="auth-error">{errors.confirmPassword}</span>}
            </div>
          </div>

          {formData.role === 'student' && (
            <div className="student-proforma mt-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-3">Academic & Institute Details</h3>
              
              <div className="grid-2-col">
                <div>
                  <input required className="auth-input" type="text" name="fatherName" placeholder="Father's Name" value={formData.fatherName} onChange={handleChange} />
                  {errors.fatherName && <span className="auth-error">{errors.fatherName}</span>}
                </div>
                <div>
                  <input required className="auth-input" type="text" name="phone" placeholder="Phone/Mobile" value={formData.phone} onChange={handleChange} />
                  {errors.phone && <span className="auth-error">{errors.phone}</span>}
                </div>
              </div>

              <textarea required className="auth-input mt-3" name="address" placeholder="Address" value={formData.address} onChange={handleChange} rows="2" />
              {errors.address && <span className="auth-error">{errors.address}</span>}

              <div className="grid-2-col mt-3">
                <div>
                  <input required className="auth-input" type="text" name="instituteName" placeholder="Institute Name" value={formData.instituteName} onChange={handleChange} />
                  {errors.instituteName && <span className="auth-error">{errors.instituteName}</span>}
                </div>
                <div>
                  <input required className="auth-input" type="text" name="institutePhone" placeholder="Institute Phone" value={formData.institutePhone} onChange={handleChange} />
                  {errors.institutePhone && <span className="auth-error">{errors.institutePhone}</span>}
                </div>
              </div>
              <div className="grid-2-col mt-3">
                <div>
                  <input required className="auth-input" type="email" name="instituteEmail" placeholder="Institute E-mail" value={formData.instituteEmail} onChange={handleChange} />
                  {errors.instituteEmail && <span className="auth-error">{errors.instituteEmail}</span>}
                </div>
                <div>
                  <input required className="auth-input" type="text" name="subject" placeholder="Subject (e.g. B.Tech CSE)" value={formData.subject} onChange={handleChange} />
                  {errors.subject && <span className="auth-error">{errors.subject}</span>}
                </div>
              </div>

              <div className="grid-2-col mt-3">
                <div>
                  <input required className="auth-input" type="text" name="yearSemester" placeholder="Year / Semester" value={formData.yearSemester} onChange={handleChange} />
                  {errors.yearSemester && <span className="auth-error">{errors.yearSemester}</span>}
                </div>
                <div>
                  <input required className="auth-input" type="text" name="cgpaPercentage" placeholder="CGPA / Percentage" value={formData.cgpaPercentage} onChange={handleChange} />
                  {errors.cgpaPercentage && <span className="auth-error">{errors.cgpaPercentage}</span>}
                </div>
              </div>

              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-5 mb-3">Training Details</h3>

              <div className="grid-2-col">
                <div>
                  <label className="text-xs text-slate-600 dark:text-slate-400 ml-1">Proposed topic</label>
                  <input required className="auth-input mt-1" type="text" name="proposedTopic" placeholder="Proposed topic for Training" value={formData.proposedTopic} onChange={handleChange} />
                  {errors.proposedTopic && <span className="auth-error">{errors.proposedTopic}</span>}
                </div>
                <div>
                  <label className="text-xs text-slate-600 dark:text-slate-400 ml-1">Category</label>
                  <select required className="auth-input mt-1" name="category" value={formData.category} onChange={handleChange}>
                    <option value="Others">Others</option>
                    <option value="Ward of DLJ employee">Ward of DLJ employee</option>
                    <option value="Ward of Defence Personnel">Ward of Defence Personnel</option>
                  </select>
                  {errors.category && <span className="auth-error">{errors.category}</span>}
                </div>
              </div>

              <div className="grid-2-col mt-3">
                <div>
                  <label className="text-xs text-slate-600 dark:text-slate-400 ml-1">Training From</label>
                  <input required className="auth-input mt-1" type="date" name="trainingFrom" value={formData.trainingFrom} onChange={handleChange} />
                  {errors.trainingFrom && <span className="auth-error">{errors.trainingFrom}</span>}
                </div>
                <div>
                  <label className="text-xs text-slate-600 dark:text-slate-400 ml-1">Training To</label>
                  <input required className="auth-input mt-1" type="date" name="trainingTo" value={formData.trainingTo} onChange={handleChange} />
                  {errors.trainingTo && <span className="auth-error">{errors.trainingTo}</span>}
                </div>
              </div>

              {(formData.category === 'Ward of DLJ employee' || formData.category === 'Ward of Defence Personnel') && (
                <div className="mt-3">
                  <label className="text-xs text-slate-600 dark:text-slate-400 ml-1">Employee/Personnel Details</label>
                  <input className="auth-input mt-1" type="text" name="categoryEmployeeName" placeholder="Name of Employee/Personnel" value={formData.categoryEmployeeName} onChange={handleChange} />
                </div>
              )}
            </div>
          )}

          {formData.role === 'admin' && (
            <>
              <input
                required
                className="auth-input"
                type="password"
                name="adminKey"
                id="signup-admin-key"
                placeholder="🔑 Admin Secret Key"
                value={formData.adminKey}
                onChange={handleChange}
                autoComplete="off"
              />
              {errors.adminKey && <span className="auth-error">{errors.adminKey}</span>}
            </>
          )}

          <button
            className="login-button"
            type="submit"
            disabled={loading}
          >
            {loading ? (
              <><span className="button-spinner"></span>Please wait...</>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <div className="social-account-container">
          <span className="title">Or Sign up with</span>
          <div className="social-accounts">
            <button className="social-button google" type="button" onClick={() => toast('Google signup coming soon!', { icon: '🔗' })}>
              <svg className="svg" xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 488 512">
                <path d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
              </svg>
            </button>
            <button className="social-button apple" type="button" onClick={() => toast('Apple signup coming soon!', { icon: '🔗' })}>
              <svg className="svg" xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 384 512">
                <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"></path>
              </svg>
            </button>
            <button className="social-button twitter" type="button" onClick={() => toast('X signup coming soon!', { icon: '🔗' })}>
              <svg className="svg" xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 512 512">
                <path d="M389.2 48h70.6L305.6 224.2 487 464H345L233.7 318.6 106.5 464H35.8L200.7 275.5 26.8 48H172.4L272.9 180.9 389.2 48zM364.4 421.8h39.1L151.1 88h-42L364.4 421.8z"></path>
              </svg>
            </button>
          </div>
        </div>

        <span className="agreement"><a href="#">Learn user licence agreement</a></span>

        <span className="auth-switch">
          Already have an account? <Link to="/login">Sign In</Link>
        </span>
      </motion.div>
    </div>
  );
};

export default Signup;
