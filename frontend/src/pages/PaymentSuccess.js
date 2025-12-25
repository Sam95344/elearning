import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle, GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [status, setStatus] = useState('checking');
  const [transaction, setTransaction] = useState(null);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (sessionId) {
      pollPaymentStatus();
    }
  }, [sessionId]);

  const pollPaymentStatus = async () => {
    const maxAttempts = 5;
    const pollInterval = 2000;

    if (attempts >= maxAttempts) {
      setStatus('timeout');
      toast.error('Payment status check timed out');
      return;
    }

    try {
      const response = await axios.get(`${API}/payments/status/${sessionId}`);
      setTransaction(response.data);

      if (response.data.payment_status === 'paid') {
        setStatus('success');
        toast.success('Payment successful!');
        return;
      } else if (response.data.status === 'expired') {
        setStatus('failed');
        toast.error('Payment session expired');
        return;
      }

      setStatus('pending');
      setAttempts((prev) => prev + 1);
      setTimeout(pollPaymentStatus, pollInterval);
    } catch (error) {
      console.error('Error checking payment status:', error);
      setStatus('error');
      toast.error('Failed to verify payment');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="w-full max-w-md text-center">
        <div className="flex items-center justify-center gap-2 mb-8">
          <GraduationCap className="w-10 h-10 text-primary" />
          <span className="text-3xl font-heading font-bold text-primary">Lumina Learning</span>
        </div>

        <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-hover space-y-6">
          {status === 'checking' || status === 'pending' ? (
            <>
              <div className="w-16 h-16 mx-auto rounded-full border-4 border-accent border-t-transparent animate-spin" />
              <h2 className="text-2xl font-heading font-bold" data-testid="status-message">Verifying Payment...</h2>
              <p className="text-muted-foreground">Please wait while we confirm your payment.</p>
            </>
          ) : status === 'success' ? (
            <>
              <div className="w-24 h-24 mx-auto rounded-full bg-accent/20 flex items-center justify-center">
                <CheckCircle className="w-12 h-12 text-accent-foreground" />
              </div>
              <h2 className="text-3xl font-heading font-bold" data-testid="success-title">Payment Successful!</h2>
              <p className="text-lg text-muted-foreground">
                You're now enrolled in the course. Start learning right away!
              </p>
              <Button
                data-testid="go-to-course-btn"
                onClick={() => {
                  if (transaction?.course_id) {
                    navigate(`/courses/${transaction.course_id}/learn`);
                  } else {
                    navigate('/dashboard/student');
                  }
                }}
                className="w-full h-14 rounded-full bg-accent text-accent-foreground font-bold hover:brightness-110 shadow-[0_0_20px_rgba(212,242,56,0.4)] transition-all"
              >
                Go to Course
              </Button>
            </>
          ) : (
            <>
              <div className="w-24 h-24 mx-auto rounded-full bg-destructive/20 flex items-center justify-center">
                <svg className="w-12 h-12 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h2 className="text-3xl font-heading font-bold" data-testid="error-title">Payment Issue</h2>
              <p className="text-lg text-muted-foreground">
                {status === 'timeout'
                  ? 'Payment verification timed out. Please check your email for confirmation.'
                  : 'There was an issue verifying your payment. Please contact support if you were charged.'}
              </p>
              <Button
                data-testid="back-home-btn"
                onClick={() => navigate('/')}
                className="w-full h-12 rounded-full bg-primary text-white"
              >
                Back to Home
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
