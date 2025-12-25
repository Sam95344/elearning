import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { GraduationCap, BookOpen, Trophy, Heart, LogOut, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/App';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [enrollmentsRes, certificatesRes] = await Promise.all([
        axios.get(`${API}/enrollments/my`),
        axios.get(`${API}/certificates/my`)
      ]);
      setEnrollments(enrollmentsRes.data);
      setCertificates(certificatesRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const generateCertificate = async (courseId) => {
    try {
      await axios.post(`${API}/certificates/generate?course_id=${courseId}`);
      toast.success('Certificate generated!');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to generate certificate');
    }
  };

  const downloadCertificate = async (certId) => {
    try {
      const response = await axios.get(`${API}/certificates/${certId}/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `certificate_${certId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error('Failed to download certificate');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.success('Logged out successfully');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl font-heading">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <nav className="bg-white/70 backdrop-blur-xl border-b border-border/50">
        <div className="px-6 md:px-12 lg:px-24 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <GraduationCap className="w-8 h-8 text-primary" />
            <span className="text-2xl font-heading font-bold text-primary">Lumina Learning</span>
          </div>
          <div className="flex items-center gap-4">
            <Button
              data-testid="explore-courses-btn"
              onClick={() => navigate('/courses')}
              variant="ghost"
              className="rounded-full"
            >
              <BookOpen className="w-5 h-5 mr-2" />
              Explore Courses
            </Button>
            <Button
              data-testid="wishlist-btn"
              onClick={() => navigate('/wishlist')}
              variant="ghost"
              className="rounded-full"
            >
              <Heart className="w-5 h-5 mr-2" />
              Wishlist
            </Button>
            <Button
              data-testid="profile-btn"
              onClick={() => navigate('/profile')}
              variant="ghost"
              className="rounded-full"
            >
              <User className="w-5 h-5 mr-2" />
              Profile
            </Button>
            <Button
              data-testid="logout-btn"
              onClick={handleLogout}
              variant="outline"
              className="rounded-full"
            >
              <LogOut className="w-5 h-5 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </nav>

      <div className="px-6 md:px-12 lg:px-24 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="mb-12">
            <h1 className="text-5xl font-heading font-bold tracking-tight mb-2" data-testid="dashboard-title">
              Welcome back, {user?.name}!
            </h1>
            <p className="text-lg text-muted-foreground">Continue your learning journey</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-enrolled">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Enrolled Courses</span>
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
              <span className="text-3xl font-heading font-bold">{enrollments.length}</span>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-completed">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Completed</span>
                <Trophy className="w-5 h-5 text-accent-foreground" />
              </div>
              <span className="text-3xl font-heading font-bold">
                {enrollments.filter((e) => e.completed).length}
              </span>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-certificates">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Certificates</span>
                <Trophy className="w-5 h-5 text-primary" />
              </div>
              <span className="text-3xl font-heading font-bold">{certificates.length}</span>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-progress">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Avg Progress</span>
                <GraduationCap className="w-5 h-5 text-primary" />
              </div>
              <span className="text-3xl font-heading font-bold">
                {enrollments.length > 0
                  ? Math.round(
                      enrollments.reduce((acc, e) => acc + e.progress_percentage, 0) / enrollments.length
                    )
                  : 0}%
              </span>
            </div>
          </div>

          <div className="mb-12">
            <h2 className="text-3xl font-heading font-bold mb-6">My Courses</h2>
            {enrollments.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-3xl border border-border/40">
                <BookOpen className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <p className="text-xl text-muted-foreground mb-4">No enrolled courses yet</p>
                <Button
                  data-testid="browse-courses-btn"
                  onClick={() => navigate('/courses')}
                  className="h-12 px-8 rounded-full bg-accent text-accent-foreground font-bold"
                >
                  Browse Courses
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" data-testid="enrolled-courses-grid">
                {enrollments.map((enrollment) => (
                  <div
                    key={enrollment.id}
                    data-testid={`enrollment-card-${enrollment.id}`}
                    className="overflow-hidden rounded-2xl bg-white border border-border/20 shadow-sm hover:shadow-md transition-all"
                  >
                    <img
                      src={enrollment.course.thumbnail}
                      alt={enrollment.course.title}
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-6">
                      <h3 className="text-xl font-heading font-semibold mb-3 line-clamp-2">
                        {enrollment.course.title}
                      </h3>
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">Progress</span>
                          <span className="text-sm font-semibold">{enrollment.progress_percentage.toFixed(0)}%</span>
                        </div>
                        <Progress value={enrollment.progress_percentage} className="h-2" />
                      </div>
                      {enrollment.completed ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-accent-foreground">
                            <Trophy className="w-5 h-5" />
                            <span className="font-semibold">Completed!</span>
                          </div>
                          {certificates.find((c) => c.course_id === enrollment.course_id) ? (
                            <Button
                              data-testid={`download-cert-${enrollment.id}`}
                              onClick={() => {
                                const cert = certificates.find((c) => c.course_id === enrollment.course_id);
                                downloadCertificate(cert.id);
                              }}
                              className="w-full h-10 rounded-full bg-primary text-white"
                            >
                              Download Certificate
                            </Button>
                          ) : (
                            <Button
                              data-testid={`generate-cert-${enrollment.id}`}
                              onClick={() => generateCertificate(enrollment.course_id)}
                              className="w-full h-10 rounded-full bg-accent text-accent-foreground"
                            >
                              Generate Certificate
                            </Button>
                          )}
                        </div>
                      ) : (
                        <Button
                          data-testid={`continue-learning-${enrollment.id}`}
                          onClick={() => navigate(`/courses/${enrollment.course_id}/learn`)}
                          className="w-full h-10 rounded-full bg-primary text-white"
                        >
                          Continue Learning
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
