import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/App';
import { GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const AuthPage = () => {
  const navigate = useNavigate();
  const { login, register, user } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    role: 'student'
  });
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (user) {
      if (user.role === 'student') navigate('/dashboard/student');
      else if (user.role === 'instructor') navigate('/dashboard/instructor');
      else if (user.role === 'admin') navigate('/dashboard/admin');
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const userData = await login(formData.email, formData.password);
        toast.success('Login successful!');
        if (userData.role === 'student') navigate('/dashboard/student');
        else if (userData.role === 'instructor') navigate('/dashboard/instructor');
        else if (userData.role === 'admin') navigate('/dashboard/admin');
      } else {
        const userData = await register(formData.email, formData.password, formData.name, formData.role);
        toast.success('Registration successful!');
        if (userData.role === 'student') navigate('/dashboard/student');
        else if (userData.role === 'instructor') navigate('/dashboard/instructor');
        else if (userData.role === 'admin') navigate('/dashboard/admin');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <GraduationCap className="w-10 h-10 text-primary" />
            <span className="text-3xl font-heading font-bold text-primary">Lumina Learning</span>
          </div>
          <h1 className="text-4xl font-heading font-bold mb-2">{isLogin ? 'Welcome Back' : 'Get Started'}</h1>
          <p className="text-muted-foreground">{isLogin ? 'Sign in to continue learning' : 'Create your account to start learning'}</p>
        </div>

        <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-hover">
          <form onSubmit={handleSubmit} className="space-y-4" data-testid="auth-form">
            {!isLogin && (
              <div>
                <Label htmlFor="name" className="text-sm font-medium">Full Name</Label>
                <Input
                  id="name"
                  data-testid="name-input"
                  type="text"
                  required={!isLogin}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="h-12 rounded-xl border-border bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary/20 transition-all mt-2"
                  placeholder="John Doe"
                />
              </div>
            )}

            <div>
              <Label htmlFor="email" className="text-sm font-medium">Email</Label>
              <Input
                id="email"
                data-testid="email-input"
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="h-12 rounded-xl border-border bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary/20 transition-all mt-2"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <Input
                id="password"
                data-testid="password-input"
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="h-12 rounded-xl border-border bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary/20 transition-all mt-2"
                placeholder="••••••••"
              />
            </div>

            {!isLogin && (
              <div>
                <Label htmlFor="role" className="text-sm font-medium">I want to</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) => setFormData({ ...formData, role: value })}
                >
                  <SelectTrigger data-testid="role-select" className="h-12 rounded-xl mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="student" data-testid="role-student">Learn (Student)</SelectItem>
                    <SelectItem value="instructor" data-testid="role-instructor">Teach (Instructor)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <Button
              type="submit"
              data-testid="auth-submit-btn"
              disabled={loading}
              className="w-full h-12 rounded-full bg-primary text-white font-semibold hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 shadow-lg shadow-primary/20"
            >
              {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              type="button"
              data-testid="toggle-auth-mode-btn"
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Button
            variant="ghost"
            data-testid="back-home-btn"
            onClick={() => navigate('/')}
            className="rounded-full hover:bg-muted"
          >
            ← Back to Home
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
