import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { GraduationCap, BookOpen, Users, TrendingUp, LogOut, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/App';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const InstructorDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      const response = await axios.get(`${API}/instructor/courses`);
      setCourses(response.data);
    } catch (error) {
      console.error('Failed to fetch courses:', error);
      toast.error('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.success('Logged out successfully');
  };

  const handlePublish = async (courseId) => {
    try {
      await axios.put(`${API}/courses/${courseId}/publish`);
      toast.success('Course published!');
      fetchCourses();
    } catch (error) {
      toast.error('Failed to publish course');
    }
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
              data-testid="create-course-btn"
              onClick={() => navigate('/instructor/create-course')}
              className="h-12 px-6 rounded-full bg-accent text-accent-foreground font-bold"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create Course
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
              Instructor Dashboard
            </h1>
            <p className="text-lg text-muted-foreground">Welcome back, {user?.name}!</p>
            {!user?.instructor_approved && (
              <div className="mt-4 p-4 rounded-xl bg-accent/20 border border-accent" data-testid="approval-notice">
                <p className="text-accent-foreground font-medium">
                  Your instructor account is pending approval. You can create courses, but they won't be visible until approved.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-courses">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Total Courses</span>
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
              <span className="text-3xl font-heading font-bold">{courses.length}</span>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-published">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Published</span>
                <TrendingUp className="w-5 h-5 text-accent-foreground" />
              </div>
              <span className="text-3xl font-heading font-bold">
                {courses.filter((c) => c.status === 'published').length}
              </span>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-students">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Total Students</span>
                <Users className="w-5 h-5 text-primary" />
              </div>
              <span className="text-3xl font-heading font-bold">
                {courses.reduce((acc, c) => acc + c.total_students, 0)}
              </span>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-rating">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Avg Rating</span>
                <GraduationCap className="w-5 h-5 text-accent-foreground" />
              </div>
              <span className="text-3xl font-heading font-bold">
                {courses.length > 0
                  ? (courses.reduce((acc, c) => acc + c.rating_avg, 0) / courses.length).toFixed(1)
                  : '0.0'}
              </span>
            </div>
          </div>

          <div>
            <h2 className="text-3xl font-heading font-bold mb-6">My Courses</h2>
            {courses.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-3xl border border-border/40">
                <BookOpen className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <p className="text-xl text-muted-foreground mb-4">You haven't created any courses yet</p>
                <Button
                  data-testid="create-first-course-btn"
                  onClick={() => navigate('/instructor/create-course')}
                  className="h-12 px-8 rounded-full bg-accent text-accent-foreground font-bold"
                >
                  Create Your First Course
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" data-testid="courses-grid">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    data-testid={`course-card-${course.id}`}
                    className="overflow-hidden rounded-2xl bg-white border border-border/20 shadow-sm hover:shadow-md transition-all"
                  >
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-6">
                      <div className="flex items-center gap-2 mb-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          course.status === 'published'
                            ? 'bg-accent/20 text-accent-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          {course.status}
                        </span>
                      </div>
                      <h3 className="text-xl font-heading font-semibold mb-3 line-clamp-2">{course.title}</h3>
                      <div className="flex items-center justify-between mb-4 text-sm text-muted-foreground">
                        <span>{course.total_students} students</span>
                        <span>{course.rating_avg.toFixed(1)} rating</span>
                      </div>
                      <div className="flex gap-2">
                        {course.status === 'draft' && (
                          <Button
                            data-testid={`publish-${course.id}`}
                            onClick={() => handlePublish(course.id)}
                            className="flex-1 h-10 rounded-full bg-accent text-accent-foreground"
                          >
                            Publish
                          </Button>
                        )}
                        <Button
                          data-testid={`manage-${course.id}`}
                          onClick={() => navigate(`/courses/${course.id}`)}
                          variant="outline"
                          className="flex-1 h-10 rounded-full"
                        >
                          Manage
                        </Button>
                      </div>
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

export default InstructorDashboard;
