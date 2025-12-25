import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Search, Filter, GraduationCap, Star, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/App';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CourseCatalog = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [level, setLevel] = useState('all');

  useEffect(() => {
    fetchCourses();
  }, [category, level]);

  const fetchCourses = async () => {
    try {
      const params = {};
      if (category !== 'all') params.category = category;
      if (level !== 'all') params.level = level;
      if (search) params.search = search;

      const response = await axios.get(`${API}/courses`, { params });
      setCourses(response.data);
    } catch (error) {
      console.error('Failed to fetch courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchCourses();
  };

  return (
    <div className="min-h-screen bg-background">
      <nav className="bg-white/70 backdrop-blur-xl border-b border-border/50">
        <div className="px-6 md:px-12 lg:px-24 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <GraduationCap className="w-8 h-8 text-primary" />
            <span className="text-2xl font-heading font-bold text-primary">Lumina Learning</span>
          </div>
          <div className="flex items-center gap-4">
            {user ? (
              <Button
                data-testid="dashboard-btn"
                onClick={() => {
                  if (user.role === 'student') navigate('/dashboard/student');
                  else if (user.role === 'instructor') navigate('/dashboard/instructor');
                  else if (user.role === 'admin') navigate('/dashboard/admin');
                }}
                className="h-12 px-8 rounded-full bg-primary text-white font-semibold hover:scale-[1.02] transition-all"
              >
                Dashboard
              </Button>
            ) : (
              <Button
                data-testid="sign-in-btn"
                onClick={() => navigate('/auth')}
                className="h-12 px-8 rounded-full bg-primary text-white font-semibold hover:scale-[1.02] transition-all"
              >
                Sign In
              </Button>
            )}
          </div>
        </div>
      </nav>

      <div className="px-6 md:px-12 lg:px-24 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="mb-12">
            <h1 className="text-5xl md:text-6xl font-heading font-bold tracking-tight mb-4">Explore Courses</h1>
            <p className="text-lg text-muted-foreground">Discover your next learning adventure</p>
          </div>

          <div className="mb-8 grid grid-cols-1 md:grid-cols-4 gap-4">
            <form onSubmit={handleSearch} className="md:col-span-2">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
                <Input
                  data-testid="search-input"
                  type="text"
                  placeholder="Search courses..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-12 pl-12 rounded-xl"
                />
              </div>
            </form>

            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger data-testid="category-filter" className="h-12 rounded-xl">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="Web Development">Web Development</SelectItem>
                <SelectItem value="Data Science">Data Science</SelectItem>
                <SelectItem value="Design">Design</SelectItem>
                <SelectItem value="Business">Business</SelectItem>
                <SelectItem value="Marketing">Marketing</SelectItem>
              </SelectContent>
            </Select>

            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger data-testid="level-filter" className="h-12 rounded-xl">
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="Beginner">Beginner</SelectItem>
                <SelectItem value="Intermediate">Intermediate</SelectItem>
                <SelectItem value="Advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <p className="text-xl font-heading">Loading courses...</p>
            </div>
          ) : courses.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-xl text-muted-foreground">No courses found. Try adjusting your filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" data-testid="courses-grid">
              {courses.map((course) => (
                <div
                  key={course.id}
                  data-testid={`course-card-${course.id}`}
                  className="overflow-hidden rounded-2xl bg-white border border-border/20 shadow-sm hover:shadow-md transition-all group cursor-pointer"
                  onClick={() => navigate(`/courses/${course.id}`)}
                >
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="p-6">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-3 py-1 rounded-full bg-muted text-xs font-medium text-muted-foreground">
                        {course.category}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-accent/20 text-xs font-medium text-accent-foreground">
                        {course.level}
                      </span>
                    </div>
                    <h3 className="text-xl font-heading font-semibold mb-2 line-clamp-2">{course.title}</h3>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{course.description}</p>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-accent text-accent" />
                        <span className="text-sm font-medium">{course.rating_avg.toFixed(1)}</span>
                        <span className="text-sm text-muted-foreground">({course.total_reviews})</span>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Users className="w-4 h-4" />
                        <span className="text-sm">{course.total_students}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-heading font-bold text-primary">${course.price}</span>
                      <Button
                        data-testid={`view-course-${course.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/courses/${course.id}`);
                        }}
                        className="h-10 px-6 rounded-full bg-primary text-white hover:scale-[1.02] transition-all"
                      >
                        View Course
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
  );
};

export default CourseCatalog;
