import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { GraduationCap, CheckCircle, PlayCircle, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/App';
import { toast } from 'sonner';
import { Textarea } from '@/components/ui/textarea';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const VideoPlayer = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [currentLesson, setCurrentLesson] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [courseId]);

  useEffect(() => {
    if (currentLesson) {
      fetchComments();
    }
  }, [currentLesson]);

  const fetchData = async () => {
    try {
      const [courseRes, lessonsRes, enrollmentsRes] = await Promise.all([
        axios.get(`${API}/courses/${courseId}`),
        axios.get(`${API}/courses/${courseId}/lessons`),
        axios.get(`${API}/enrollments/my`)
      ]);

      setCourse(courseRes.data);
      setLessons(lessonsRes.data);
      
      const enrollment = enrollmentsRes.data.find((e) => e.course_id === courseId);
      setEnrollment(enrollment);

      if (lessonsRes.data.length > 0) {
        setCurrentLesson(lessonsRes.data[0]);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load course');
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    try {
      const response = await axios.get(`${API}/courses/${courseId}/comments`, {
        params: { lesson_id: currentLesson?.id }
      });
      setComments(response.data);
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    }
  };

  const markAsComplete = async () => {
    if (!enrollment || !currentLesson) return;

    try {
      await axios.put(`${API}/enrollments/${enrollment.id}/progress?lesson_id=${currentLesson.id}`);
      toast.success('Lesson marked as complete!');
      
      const enrollmentsRes = await axios.get(`${API}/enrollments/my`);
      const updatedEnrollment = enrollmentsRes.data.find((e) => e.course_id === courseId);
      setEnrollment(updatedEnrollment);

      const currentIndex = lessons.findIndex((l) => l.id === currentLesson.id);
      if (currentIndex < lessons.length - 1) {
        setCurrentLesson(lessons[currentIndex + 1]);
      }
    } catch (error) {
      toast.error('Failed to update progress');
    }
  };

  const handlePostComment = async () => {
    if (!newComment.trim()) return;

    try {
      await axios.post(`${API}/courses/${courseId}/comments`, {
        lesson_id: currentLesson?.id,
        comment: newComment
      });
      setNewComment('');
      fetchComments();
      toast.success('Comment posted!');
    } catch (error) {
      toast.error('Failed to post comment');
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
          <Button
            data-testid="back-dashboard-btn"
            onClick={() => navigate('/dashboard/student')}
            variant="ghost"
            className="rounded-full"
          >
            ← Dashboard
          </Button>
        </div>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl overflow-hidden bg-black" data-testid="video-container">
            <video
              data-testid="video-player"
              key={currentLesson?.video_url}
              src={currentLesson?.video_url}
              controls
              className="w-full h-[500px]"
            >
              Your browser does not support the video tag.
            </video>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-border/40 shadow-sm">
            <h1 className="text-3xl font-heading font-bold mb-2" data-testid="lesson-title">{currentLesson?.title}</h1>
            <p className="text-muted-foreground mb-4">{currentLesson?.description}</p>
            <Button
              data-testid="mark-complete-btn"
              onClick={markAsComplete}
              className="h-12 px-8 rounded-full bg-accent text-accent-foreground font-bold hover:brightness-110"
            >
              <CheckCircle className="w-5 h-5 mr-2" />
              Mark as Complete
            </Button>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-border/40 shadow-sm">
            <h3 className="text-xl font-heading font-semibold mb-4 flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              Discussion
            </h3>
            <div className="space-y-4 mb-6">
              <Textarea
                data-testid="comment-input"
                placeholder="Ask a question or share your thoughts..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="min-h-[100px]"
              />
              <Button
                data-testid="post-comment-btn"
                onClick={handlePostComment}
                className="h-10 px-6 rounded-full bg-primary text-white"
              >
                Post Comment
              </Button>
            </div>
            <div className="space-y-4">
              {comments.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">No comments yet. Start the discussion!</p>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="p-4 rounded-xl bg-muted">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">{comment.user_name}</span>
                      <span className="text-sm text-muted-foreground">
                        {new Date(comment.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-muted-foreground">{comment.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-border/40 shadow-sm sticky top-6">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Course Progress</span>
                <span className="text-sm font-semibold" data-testid="progress-percentage">
                  {enrollment?.progress_percentage?.toFixed(0) || 0}%
                </span>
              </div>
              <Progress value={enrollment?.progress_percentage || 0} className="h-2" />
            </div>

            <h3 className="font-heading font-semibold mb-4">Course Content</h3>
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {lessons.map((lesson, index) => (
                <div
                  key={lesson.id}
                  data-testid={`lesson-item-${index}`}
                  onClick={() => setCurrentLesson(lesson)}
                  className={`p-4 rounded-xl cursor-pointer transition-all ${
                    currentLesson?.id === lesson.id
                      ? 'bg-accent/20 border-2 border-accent'
                      : 'bg-muted hover:bg-muted/80'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <PlayCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm line-clamp-2">{lesson.title}</h4>
                      <span className="text-xs text-muted-foreground">{lesson.duration} min</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;
