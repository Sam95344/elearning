import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { GraduationCap, Star, Users, BookOpen, PlayCircle, Heart, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/App';
import { toast } from 'sonner';
import { Textarea } from '@/components/ui/textarea';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CourseDetail = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [inWishlist, setInWishlist] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reviewText, setReviewText] = useState('');
  const [rating, setRating] = useState(5);

  useEffect(() => {
    fetchCourseData();
  }, [courseId]);

  const fetchCourseData = async () => {
    try {
      const [courseRes, lessonsRes, reviewsRes] = await Promise.all([
        axios.get(`${API}/courses/${courseId}`),
        axios.get(`${API}/courses/${courseId}/lessons`),
        axios.get(`${API}/courses/${courseId}/reviews`)
      ]);

      setCourse(courseRes.data);
      setLessons(lessonsRes.data);
      setReviews(reviewsRes.data);

      if (user) {
        const enrollmentsRes = await axios.get(`${API}/enrollments/my`);
        const enrolled = enrollmentsRes.data.some((e) => e.course_id === courseId);
        setIsEnrolled(enrolled);

        const wishlistRes = await axios.get(`${API}/wishlist`);
        const inWish = wishlistRes.data.some((w) => w.course_id === courseId);
        setInWishlist(inWish);
      }
    } catch (error) {
      console.error('Failed to fetch course data:', error);
      toast.error('Failed to load course');
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async () => {
    if (!user) {
      toast.error('Please sign in to enroll');
      navigate('/auth');
      return;
    }

    if (course.price === 0) {
      try {
        await axios.post(`${API}/enrollments?course_id=${courseId}`);
        toast.success('Successfully enrolled!');
        setIsEnrolled(true);
      } catch (error) {
        toast.error(error.response?.data?.detail || 'Failed to enroll');
      }
    } else {
      try {
        const originUrl = window.location.origin;
        const response = await axios.post(`${API}/payments/checkout`, {
          course_id: courseId,
          origin_url: originUrl
        });
        window.location.href = response.data.url;
      } catch (error) {
        toast.error('Failed to initiate payment');
      }
    }
  };

  const handleWishlist = async () => {
    if (!user) {
      toast.error('Please sign in to add to wishlist');
      navigate('/auth');
      return;
    }

    try {
      if (inWishlist) {
        const wishlistRes = await axios.get(`${API}/wishlist`);
        const item = wishlistRes.data.find((w) => w.course_id === courseId);
        if (item) {
          await axios.delete(`${API}/wishlist/${item.id}`);
          setInWishlist(false);
          toast.success('Removed from wishlist');
        }
      } else {
        await axios.post(`${API}/wishlist?course_id=${courseId}`);
        setInWishlist(true);
        toast.success('Added to wishlist');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update wishlist');
    }
  };

  const handleSubmitReview = async () => {
    if (!user || !isEnrolled) {
      toast.error('You must be enrolled to review');
      return;
    }

    try {
      await axios.post(`${API}/courses/${courseId}/reviews`, {
        rating,
        comment: reviewText
      });
      toast.success('Review submitted!');
      setReviewText('');
      fetchCourseData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit review');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl font-heading">Loading...</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl">Course not found</p>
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
            data-testid="back-courses-btn"
            onClick={() => navigate('/courses')}
            variant="ghost"
            className="rounded-full"
          >
            ← Back to Courses
          </Button>
        </div>
      </nav>

      <div className="px-6 md:px-12 lg:px-24 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="md:col-span-2 space-y-8">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <span className="px-3 py-1 rounded-full bg-muted text-sm font-medium">{course.category}</span>
                  <span className="px-3 py-1 rounded-full bg-accent/20 text-sm font-medium">{course.level}</span>
                </div>
                <h1 className="text-4xl md:text-5xl font-heading font-bold tracking-tight mb-4" data-testid="course-title">
                  {course.title}
                </h1>
                <p className="text-lg text-muted-foreground mb-6">{course.description}</p>
                <div className="flex items-center gap-6 text-sm">
                  <div className="flex items-center gap-1">
                    <Star className="w-5 h-5 fill-accent text-accent" />
                    <span className="font-semibold">{course.rating_avg.toFixed(1)}</span>
                    <span className="text-muted-foreground">({course.total_reviews} reviews)</span>
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Users className="w-5 h-5" />
                    <span>{course.total_students} students</span>
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <BookOpen className="w-5 h-5" />
                    <span>{lessons.length} lessons</span>
                  </div>
                </div>
              </div>

              <Tabs defaultValue="curriculum" className="w-full">
                <TabsList className="w-full justify-start">
                  <TabsTrigger value="curriculum" data-testid="curriculum-tab">Curriculum</TabsTrigger>
                  <TabsTrigger value="reviews" data-testid="reviews-tab">Reviews</TabsTrigger>
                </TabsList>
                <TabsContent value="curriculum" className="mt-6">
                  <div className="space-y-3">
                    {lessons.map((lesson, index) => (
                      <div
                        key={lesson.id}
                        data-testid={`lesson-${index}`}
                        className="p-4 rounded-xl bg-white border border-border/40 hover:shadow-md transition-all flex items-center justify-between"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
                            <PlayCircle className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <h4 className="font-semibold">{lesson.title}</h4>
                            <p className="text-sm text-muted-foreground">{lesson.duration} min</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
                <TabsContent value="reviews" className="mt-6">
                  <div className="space-y-6">
                    {isEnrolled && (
                      <div className="p-6 rounded-2xl bg-white border border-border/40">
                        <h3 className="font-heading font-semibold text-lg mb-4">Leave a Review</h3>
                        <div className="space-y-4">
                          <div>
                            <label className="text-sm font-medium mb-2 block">Rating</label>
                            <div className="flex gap-2">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  data-testid={`rating-${star}`}
                                  onClick={() => setRating(star)}
                                  className="focus:outline-none"
                                >
                                  <Star
                                    className={`w-6 h-6 ${star <= rating ? 'fill-accent text-accent' : 'text-muted'}`}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                          <Textarea
                            data-testid="review-textarea"
                            placeholder="Share your thoughts about this course..."
                            value={reviewText}
                            onChange={(e) => setReviewText(e.target.value)}
                            className="min-h-[100px]"
                          />
                          <Button
                            data-testid="submit-review-btn"
                            onClick={handleSubmitReview}
                            className="h-10 px-6 rounded-full bg-primary text-white"
                          >
                            Submit Review
                          </Button>
                        </div>
                      </div>
                    )}

                    {reviews.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">No reviews yet. Be the first to review!</p>
                    ) : (
                      reviews.map((review) => (
                        <div key={review.id} className="p-6 rounded-2xl bg-white border border-border/40">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h4 className="font-semibold">{review.user_name}</h4>
                              <div className="flex gap-1 mt-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-4 h-4 ${star <= review.rating ? 'fill-accent text-accent' : 'text-muted'}`}
                                  />
                                ))}
                              </div>
                            </div>
                            <span className="text-sm text-muted-foreground">
                              {new Date(review.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-muted-foreground">{review.comment}</p>
                        </div>
                      ))
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            <div>
              <div className="sticky top-6 p-8 rounded-3xl bg-white border border-border/40 shadow-hover space-y-6">
                <img
                  src={course.thumbnail}
                  alt={course.title}
                  className="w-full h-48 object-cover rounded-2xl"
                />
                <div>
                  <div className="flex items-baseline gap-2 mb-4">
                    <span className="text-4xl font-heading font-bold text-primary">${course.price}</span>
                    {course.price === 0 && <span className="text-lg text-muted-foreground">Free</span>}
                  </div>
                  {isEnrolled ? (
                    <Button
                      data-testid="go-to-course-btn"
                      onClick={() => navigate(`/courses/${courseId}/learn`)}
                      className="w-full h-14 rounded-full bg-accent text-accent-foreground font-bold hover:brightness-110 shadow-[0_0_20px_rgba(212,242,56,0.4)] transition-all"
                    >
                      Go to Course
                    </Button>
                  ) : (
                    <Button
                      data-testid="enroll-btn"
                      onClick={handleEnroll}
                      className="w-full h-14 rounded-full bg-accent text-accent-foreground font-bold hover:brightness-110 shadow-[0_0_20px_rgba(212,242,56,0.4)] transition-all"
                    >
                      {course.price === 0 ? 'Enroll For Free' : 'Enroll Now'}
                    </Button>
                  )}
                </div>
                <Button
                  data-testid="wishlist-btn"
                  onClick={handleWishlist}
                  variant="outline"
                  className="w-full h-12 rounded-full"
                >
                  <Heart className={`w-5 h-5 mr-2 ${inWishlist ? 'fill-red-500 text-red-500' : ''}`} />
                  {inWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
                </Button>
                <div className="pt-6 border-t border-border">
                  <h4 className="font-heading font-semibold mb-3">Instructor</h4>
                  <p className="text-foreground font-medium">{course.instructor_name}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseDetail;
