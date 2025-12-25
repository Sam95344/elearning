import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { GraduationCap, Users, BookOpen, DollarSign, LogOut, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/App';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [analyticsRes, usersRes] = await Promise.all([
        axios.get(`${API}/admin/analytics`),
        axios.get(`${API}/admin/users`)
      ]);
      setAnalytics(analyticsRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const approveInstructor = async (instructorId) => {
    try {
      await axios.put(`${API}/admin/instructors/${instructorId}/approve`);
      toast.success('Instructor approved!');
      fetchData();
    } catch (error) {
      toast.error('Failed to approve instructor');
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
      </nav>

      <div className="px-6 md:px-12 lg:px-24 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="mb-12">
            <h1 className="text-5xl font-heading font-bold tracking-tight mb-2" data-testid="dashboard-title">
              Admin Dashboard
            </h1>
            <p className="text-lg text-muted-foreground">Platform overview and management</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-users">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Total Users</span>
                <Users className="w-5 h-5 text-primary" />
              </div>
              <span className="text-3xl font-heading font-bold">{analytics?.total_users}</span>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-courses">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Total Courses</span>
                <BookOpen className="w-5 h-5 text-accent-foreground" />
              </div>
              <span className="text-3xl font-heading font-bold">{analytics?.total_courses}</span>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-enrollments">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Enrollments</span>
                <GraduationCap className="w-5 h-5 text-primary" />
              </div>
              <span className="text-3xl font-heading font-bold">{analytics?.total_enrollments}</span>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-border/50 shadow-sm" data-testid="stat-revenue">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Revenue</span>
                <DollarSign className="w-5 h-5 text-accent-foreground" />
              </div>
              <span className="text-3xl font-heading font-bold">${analytics?.total_revenue?.toFixed(0)}</span>
            </div>
          </div>

          <Tabs defaultValue="users" className="w-full">
            <TabsList className="mb-6">
              <TabsTrigger value="users" data-testid="users-tab">Users</TabsTrigger>
              <TabsTrigger value="instructors" data-testid="instructors-tab">Pending Instructors</TabsTrigger>
            </TabsList>

            <TabsContent value="users">
              <div className="p-6 rounded-2xl bg-white border border-border/40 shadow-sm">
                <h2 className="text-2xl font-heading font-bold mb-6">All Users</h2>
                <div className="overflow-x-auto">
                  <table className="w-full" data-testid="users-table">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 font-semibold">Name</th>
                        <th className="text-left py-3 px-4 font-semibold">Email</th>
                        <th className="text-left py-3 px-4 font-semibold">Role</th>
                        <th className="text-left py-3 px-4 font-semibold">Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user, index) => (
                        <tr key={user.id} data-testid={`user-row-${index}`} className="border-b border-border/50">
                          <td className="py-3 px-4">{user.name}</td>
                          <td className="py-3 px-4">{user.email}</td>
                          <td className="py-3 px-4">
                            <span className="px-3 py-1 rounded-full bg-muted text-xs font-medium">
                              {user.role}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-muted-foreground text-sm">
                            {new Date(user.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="instructors">
              <div className="p-6 rounded-2xl bg-white border border-border/40 shadow-sm">
                <h2 className="text-2xl font-heading font-bold mb-6">Pending Instructor Approvals</h2>
                {users.filter((u) => u.role === 'instructor' && !u.instructor_approved).length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No pending instructor approvals</p>
                ) : (
                  <div className="space-y-4" data-testid="pending-instructors">
                    {users
                      .filter((u) => u.role === 'instructor' && !u.instructor_approved)
                      .map((instructor, index) => (
                        <div
                          key={instructor.id}
                          data-testid={`pending-instructor-${index}`}
                          className="p-4 rounded-xl bg-muted flex items-center justify-between"
                        >
                          <div>
                            <h3 className="font-semibold">{instructor.name}</h3>
                            <p className="text-sm text-muted-foreground">{instructor.email}</p>
                          </div>
                          <Button
                            data-testid={`approve-${instructor.id}`}
                            onClick={() => approveInstructor(instructor.id)}
                            className="h-10 px-6 rounded-full bg-accent text-accent-foreground"
                          >
                            <CheckCircle className="w-5 h-5 mr-2" />
                            Approve
                          </Button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
