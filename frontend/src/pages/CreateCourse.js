import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { GraduationCap, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/App';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CreateCourse = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [courseData, setCourseData] = useState({
    title: '',
    description: '',
    category: '',
    price: 0,
    level: '',
    thumbnail: ''
  });
  const [lessons, setLessons] = useState([]);
  const [newLesson, setNewLesson] = useState({
    title: '',
    video_url: '',
    duration: 0,
    description: ''
  });
  const [loading, setLoading] = useState(false);

  const handleAddLesson = () => {
    if (!newLesson.title || !newLesson.video_url || !newLesson.duration) {
      toast.error('Please fill all lesson fields');
      return;
    }
    setLessons([...lessons, { ...newLesson, order: lessons.length + 1 }]);
    setNewLesson({ title: '', video_url: '', duration: 0, description: '' });
    toast.success('Lesson added!');
  };

  const handleRemoveLesson = (index) => {
    setLessons(lessons.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lessons.length === 0) {
      toast.error('Please add at least one lesson');
      return;
    }

    setLoading(true);
    try {
      const courseResponse = await axios.post(`${API}/courses`, courseData);
      const courseId = courseResponse.data.id;

      for (const lesson of lessons) {
        await axios.post(`${API}/courses/${courseId}/lessons`, lesson);
      }

      toast.success('Course created successfully!');
      navigate('/dashboard/instructor');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create course');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <nav className="bg-white/70 backdrop-blur-xl border-b border-border/50">
        <div className="px-6 md:px-12 lg:px-24 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <GraduationCap className="w-8 h-8 text-primary" />
            <span className="text-2xl font-heading font-bold text-primary">Lumina Learning</span>
          </div>
          <Button
            data-testid="back-dashboard-btn"
            onClick={() => navigate('/dashboard/instructor')}
            variant="ghost"
            className="rounded-full"
          >
            ← Back to Dashboard
          </Button>
        </div>
      </nav>

      <div className="px-6 md:px-12 lg:px-24 py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-heading font-bold mb-8" data-testid="page-title">Create New Course</h1>

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-hover space-y-6">
              <h2 className="text-2xl font-heading font-bold">Course Details</h2>

              <div>
                <Label htmlFor="title">Course Title *</Label>
                <Input
                  id="title"
                  data-testid="course-title-input"
                  required
                  value={courseData.title}
                  onChange={(e) => setCourseData({ ...courseData, title: e.target.value })}
                  className="h-12 rounded-xl mt-2"
                  placeholder="e.g., Complete Web Development Bootcamp"
                />
              </div>

              <div>
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  data-testid="course-description-input"
                  required
                  value={courseData.description}
                  onChange={(e) => setCourseData({ ...courseData, description: e.target.value })}
                  className="min-h-[120px] mt-2"
                  placeholder="Describe what students will learn..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={courseData.category}
                    onValueChange={(value) => setCourseData({ ...courseData, category: value })}
                  >
                    <SelectTrigger data-testid="category-select" className="h-12 rounded-xl mt-2">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Web Development">Web Development</SelectItem>
                      <SelectItem value="Data Science">Data Science</SelectItem>
                      <SelectItem value="Design">Design</SelectItem>
                      <SelectItem value="Business">Business</SelectItem>
                      <SelectItem value="Marketing">Marketing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="level">Level *</Label>
                  <Select
                    value={courseData.level}
                    onValueChange={(value) => setCourseData({ ...courseData, level: value })}
                  >
                    <SelectTrigger data-testid="level-select" className="h-12 rounded-xl mt-2">
                      <SelectValue placeholder="Select level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Beginner">Beginner</SelectItem>
                      <SelectItem value="Intermediate">Intermediate</SelectItem>
                      <SelectItem value="Advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="price">Price (USD) *</Label>
                  <Input
                    id="price"
                    data-testid="course-price-input"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={courseData.price}
                    onChange={(e) => setCourseData({ ...courseData, price: parseFloat(e.target.value) })}
                    className="h-12 rounded-xl mt-2"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <Label htmlFor="thumbnail">Thumbnail URL *</Label>
                  <Input
                    id="thumbnail"
                    data-testid="course-thumbnail-input"
                    required
                    value={courseData.thumbnail}
                    onChange={(e) => setCourseData({ ...courseData, thumbnail: e.target.value })}
                    className="h-12 rounded-xl mt-2"
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
              </div>
            </div>

            <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-hover space-y-6">
              <h2 className="text-2xl font-heading font-bold">Course Content</h2>

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="lesson-title">Lesson Title</Label>
                    <Input
                      id="lesson-title"
                      data-testid="lesson-title-input"
                      value={newLesson.title}
                      onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })}
                      className="h-12 rounded-xl mt-2"
                      placeholder="Introduction to the course"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lesson-duration">Duration (minutes)</Label>
                    <Input
                      id="lesson-duration"
                      data-testid="lesson-duration-input"
                      type="number"
                      min="1"
                      value={newLesson.duration}
                      onChange={(e) => setNewLesson({ ...newLesson, duration: parseInt(e.target.value) })}
                      className="h-12 rounded-xl mt-2"
                      placeholder="10"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="lesson-video">Video URL</Label>
                  <Input
                    id="lesson-video"
                    data-testid="lesson-video-input"
                    value={newLesson.video_url}
                    onChange={(e) => setNewLesson({ ...newLesson, video_url: e.target.value })}
                    className="h-12 rounded-xl mt-2"
                    placeholder="https://example.com/video.mp4"
                  />
                </div>

                <div>
                  <Label htmlFor="lesson-desc">Lesson Description (Optional)</Label>
                  <Textarea
                    id="lesson-desc"
                    data-testid="lesson-description-input"
                    value={newLesson.description}
                    onChange={(e) => setNewLesson({ ...newLesson, description: e.target.value })}
                    className="min-h-[80px] mt-2"
                    placeholder="Brief description of the lesson..."
                  />
                </div>

                <Button
                  type="button"
                  data-testid="add-lesson-btn"
                  onClick={handleAddLesson}
                  className="h-12 px-6 rounded-full bg-accent text-accent-foreground font-bold"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Add Lesson
                </Button>
              </div>

              {lessons.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-lg">Added Lessons ({lessons.length})</h3>
                  {lessons.map((lesson, index) => (
                    <div
                      key={index}
                      data-testid={`lesson-item-${index}`}
                      className="p-4 rounded-xl bg-muted flex items-center justify-between"
                    >
                      <div>
                        <h4 className="font-semibold">{lesson.title}</h4>
                        <p className="text-sm text-muted-foreground">{lesson.duration} minutes</p>
                      </div>
                      <Button
                        type="button"
                        data-testid={`remove-lesson-${index}`}
                        onClick={() => handleRemoveLesson(index)}
                        variant="ghost"
                        size="sm"
                      >
                        <X className="w-5 h-5 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Button
              type="submit"
              data-testid="create-course-submit-btn"
              disabled={loading}
              className="w-full h-14 rounded-full bg-primary text-white font-bold hover:scale-[1.02] transition-all"
            >
              {loading ? 'Creating...' : 'Create Course'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateCourse;
