import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { GraduationCap, Heart, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/App';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const WishlistPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWishlist();
  }, []);

  const fetchWishlist = async () => {
    try {
      const response = await axios.get(`${API}/wishlist`);
      setWishlist(response.data);
    } catch (error) {
      console.error('Failed to fetch wishlist:', error);
      toast.error('Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (wishlistId) => {
    try {
      await axios.delete(`${API}/wishlist/${wishlistId}`);
      toast.success('Removed from wishlist');
      fetchWishlist();
    } catch (error) {
      toast.error('Failed to remove from wishlist');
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
            ← Back to Dashboard
          </Button>
        </div>
      </nav>

      <div className="px-6 md:px-12 lg:px-24 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="mb-12">
            <h1 className="text-5xl font-heading font-bold tracking-tight mb-2" data-testid="wishlist-title">
              My Wishlist
            </h1>
            <p className="text-lg text-muted-foreground">Courses you want to take</p>
          </div>

          {wishlist.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-3xl border border-border/40">
              <Heart className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <p className="text-xl text-muted-foreground mb-4">Your wishlist is empty</p>
              <Button
                data-testid="browse-courses-btn"
                onClick={() => navigate('/courses')}
                className="h-12 px-8 rounded-full bg-accent text-accent-foreground font-bold"
              >
                Browse Courses
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" data-testid="wishlist-grid">
              {wishlist.map((item) => (
                <div
                  key={item.id}
                  data-testid={`wishlist-item-${item.id}`}
                  className="overflow-hidden rounded-2xl bg-white border border-border/20 shadow-sm hover:shadow-md transition-all"
                >
                  <img
                    src={item.course.thumbnail}
                    alt={item.course.title}
                    className="w-full h-48 object-cover cursor-pointer"
                    onClick={() => navigate(`/courses/${item.course_id}`)}
                  />
                  <div className="p-6">
                    <h3 className="text-xl font-heading font-semibold mb-3 line-clamp-2">
                      {item.course.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {item.course.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-heading font-bold text-primary">
                        ${item.course.price}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          data-testid={`view-course-${item.id}`}
                          onClick={() => navigate(`/courses/${item.course_id}`)}
                          variant="outline"
                          className="h-10 px-4 rounded-full"
                        >
                          View
                        </Button>
                        <Button
                          data-testid={`remove-${item.id}`}
                          onClick={() => handleRemove(item.id)}
                          variant="ghost"
                          size="sm"
                          className="h-10 w-10 rounded-full p-0"
                        >
                          <Trash2 className="w-5 h-5 text-destructive" />
                        </Button>
                      </div>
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

export default WishlistPage;
