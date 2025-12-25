import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/App';
import { BookOpen, GraduationCap, Users, Zap, PlayCircle, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';

const LandingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleGetStarted = () => {
    if (user) {
      if (user.role === 'student') navigate('/dashboard/student');
      else if (user.role === 'instructor') navigate('/dashboard/instructor');
      else if (user.role === 'admin') navigate('/dashboard/admin');
    } else {
      navigate('/auth');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-xl border-b border-border/50">
        <div className="px-6 md:px-12 lg:px-24 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-8 h-8 text-primary" />
            <span className="text-2xl font-heading font-bold text-primary">Lumina Learning</span>
          </div>
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              data-testid="courses-nav-btn"
              onClick={() => navigate('/courses')}
              className="rounded-full hover:bg-muted"
            >
              Courses
            </Button>
            {user ? (
              <Button
                data-testid="dashboard-nav-btn"
                onClick={handleGetStarted}
                className="h-12 px-8 rounded-full bg-primary text-white font-semibold hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 shadow-lg shadow-primary/20"
              >
                Dashboard
              </Button>
            ) : (
              <Button
                data-testid="get-started-btn"
                onClick={() => navigate('/auth')}
                className="h-12 px-8 rounded-full bg-primary text-white font-semibold hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 shadow-lg shadow-primary/20"
              >
                Get Started
              </Button>
            )}
          </div>
        </div>
      </nav>

      <section className="pt-32 pb-24 md:pb-32 px-6 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-6 space-y-6">
              <h1 className="text-5xl md:text-7xl font-heading font-bold tracking-tight leading-[1.1] text-foreground">
                Learn Without Limits
              </h1>
              <p className="text-lg md:text-xl leading-relaxed text-muted-foreground">
                Master new skills with expert instructors. Video lessons, interactive quizzes, and certificates await you.
              </p>
              <div className="flex gap-4 pt-4">
                <Button
                  data-testid="hero-get-started-btn"
                  onClick={handleGetStarted}
                  className="h-12 px-8 rounded-full bg-accent text-accent-foreground font-bold hover:brightness-110 shadow-[0_0_20px_rgba(212,242,56,0.4)] transition-all"
                >
                  Start Learning
                </Button>
                <Button
                  data-testid="hero-explore-courses-btn"
                  onClick={() => navigate('/courses')}
                  className="h-12 px-8 rounded-full bg-secondary text-primary font-medium hover:bg-secondary/80 transition-all"
                >
                  Explore Courses
                </Button>
              </div>
            </div>
            <div className="md:col-span-6">
              <img
                src="https://images.pexels.com/photos/5940719/pexels-photo-5940719.jpeg"
                alt="Students learning"
                className="rounded-3xl shadow-hover w-full h-[400px] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32 px-6 md:px-12 lg:px-24 bg-muted">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-heading font-semibold tracking-tight mb-4">Why Choose Lumina?</h2>
            <p className="text-lg leading-relaxed text-muted-foreground">Everything you need for an exceptional learning experience</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-soft hover:shadow-hover transition-all duration-500 group" data-testid="feature-card-1">
              <div className="w-14 h-14 rounded-2xl bg-accent/20 flex items-center justify-center mb-4">
                <PlayCircle className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-2xl font-heading font-medium mb-3">Video Lessons</h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                High-quality video content with progress tracking to monitor your learning journey.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-soft hover:shadow-hover transition-all duration-500 group" data-testid="feature-card-2">
              <div className="w-14 h-14 rounded-2xl bg-accent/20 flex items-center justify-center mb-4">
                <Zap className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-2xl font-heading font-medium mb-3">Interactive Quizzes</h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                Test your knowledge with engaging quizzes and get instant feedback on your performance.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-soft hover:shadow-hover transition-all duration-500 group" data-testid="feature-card-3">
              <div className="w-14 h-14 rounded-2xl bg-accent/20 flex items-center justify-center mb-4">
                <Trophy className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-2xl font-heading font-medium mb-3">Certificates</h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                Earn professional certificates upon completion to showcase your achievements.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-soft hover:shadow-hover transition-all duration-500 group" data-testid="feature-card-4">
              <div className="w-14 h-14 rounded-2xl bg-accent/20 flex items-center justify-center mb-4">
                <Users className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-2xl font-heading font-medium mb-3">Expert Instructors</h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                Learn from industry professionals with real-world experience and expertise.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-soft hover:shadow-hover transition-all duration-500 group" data-testid="feature-card-5">
              <div className="w-14 h-14 rounded-2xl bg-accent/20 flex items-center justify-center mb-4">
                <BookOpen className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-2xl font-heading font-medium mb-3">Flexible Learning</h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                Learn at your own pace, anytime, anywhere. Access courses on any device.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-soft hover:shadow-hover transition-all duration-500 group" data-testid="feature-card-6">
              <div className="w-14 h-14 rounded-2xl bg-accent/20 flex items-center justify-center mb-4">
                <GraduationCap className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-2xl font-heading font-medium mb-3">Progress Tracking</h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                Monitor your progress and see how far you've come with detailed analytics.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32 px-6 md:px-12 lg:px-24">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-heading font-semibold tracking-tight mb-6">Ready to Start Learning?</h2>
          <p className="text-lg md:text-xl leading-relaxed text-muted-foreground mb-8">
            Join thousands of learners worldwide and transform your career today.
          </p>
          <Button
            data-testid="cta-get-started-btn"
            onClick={handleGetStarted}
            className="h-14 px-12 rounded-full bg-accent text-accent-foreground font-bold hover:brightness-110 shadow-[0_0_20px_rgba(212,242,56,0.4)] transition-all text-lg"
          >
            Get Started For Free
          </Button>
        </div>
      </section>

      <footer className="py-12 px-6 md:px-12 lg:px-24 bg-primary text-white">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <GraduationCap className="w-8 h-8" />
            <span className="text-2xl font-heading font-bold">Lumina Learning</span>
          </div>
          <p className="text-primary-foreground/80">© 2025 Lumina Learning. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
