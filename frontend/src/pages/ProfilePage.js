import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, User, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/App';
import { toast } from 'sonner';

const ProfilePage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.success('Logged out successfully');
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
            onClick={() => {
              if (user.role === 'student') navigate('/dashboard/student');
              else if (user.role === 'instructor') navigate('/dashboard/instructor');
              else if (user.role === 'admin') navigate('/dashboard/admin');
            }}
            variant="ghost"
            className="rounded-full"
          >
            ← Back to Dashboard
          </Button>
        </div>
      </nav>

      <div className="px-6 md:px-12 lg:px-24 py-12">
        <div className="max-w-2xl mx-auto">
          <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-hover">
            <div className="flex items-center gap-6 mb-8">
              <div className="w-24 h-24 rounded-full bg-accent/20 flex items-center justify-center">
                <User className="w-12 h-12 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-heading font-bold mb-2" data-testid="profile-name">{user?.name}</h1>
                <p className="text-muted-foreground capitalize" data-testid="profile-role">{user?.role}</p>
              </div>
            </div>

            <div className="space-y-4 mb-8">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Email</label>
                <p className="text-lg font-medium" data-testid="profile-email">{user?.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Member Since</label>
                <p className="text-lg font-medium" data-testid="profile-joined">
                  {new Date(user?.created_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
              {user?.role === 'instructor' && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Instructor Status</label>
                  <p className="text-lg font-medium" data-testid="instructor-status">
                    {user?.instructor_approved ? (
                      <span className="text-accent-foreground">Approved</span>
                    ) : (
                      <span className="text-muted-foreground">Pending Approval</span>
                    )}
                  </p>
                </div>
              )}
            </div>

            <Button
              data-testid="logout-profile-btn"
              onClick={handleLogout}
              className="w-full h-12 rounded-full bg-destructive text-white"
            >
              <LogOut className="w-5 h-5 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
