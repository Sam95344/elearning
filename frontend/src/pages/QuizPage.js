import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { GraduationCap, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const QuizPage = () => {
  const { courseId, quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQuiz();
  }, [quizId]);

  const fetchQuiz = async () => {
    try {
      const response = await axios.get(`${API}/courses/${courseId}/quizzes`);
      const quizData = response.data.find((q) => q.id === quizId);
      setQuiz(quizData);
    } catch (error) {
      console.error('Failed to fetch quiz:', error);
      toast.error('Failed to load quiz');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    const formattedAnswers = quiz.questions.map((q) => ({
      question: q.question,
      answer: answers[q.question] || ''
    }));

    try {
      const response = await axios.post(`${API}/quizzes/${quizId}/attempt`, {
        answers: formattedAnswers
      });
      setResult(response.data);
      toast.success(`Quiz completed! Score: ${response.data.score.toFixed(0)}%`);
    } catch (error) {
      toast.error('Failed to submit quiz');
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
            data-testid="back-course-btn"
            onClick={() => navigate(`/courses/${courseId}/learn`)}
            variant="ghost"
            className="rounded-full"
          >
            ← Back to Course
          </Button>
        </div>
      </nav>

      <div className="px-6 md:px-12 lg:px-24 py-12">
        <div className="max-w-3xl mx-auto">
          <div className="p-8 rounded-3xl bg-white border border-border/40 shadow-hover">
            <h1 className="text-4xl font-heading font-bold mb-8" data-testid="quiz-title">{quiz?.title}</h1>

            {result ? (
              <div className="text-center space-y-6">
                <div className={`w-24 h-24 mx-auto rounded-full flex items-center justify-center ${
                  result.score >= 70 ? 'bg-accent/20' : 'bg-destructive/20'
                }`}>
                  {result.score >= 70 ? (
                    <CheckCircle className="w-12 h-12 text-accent-foreground" />
                  ) : (
                    <XCircle className="w-12 h-12 text-destructive" />
                  )}
                </div>
                <h2 className="text-3xl font-heading font-bold" data-testid="quiz-score">
                  Score: {result.score.toFixed(0)}%
                </h2>
                <p className="text-lg text-muted-foreground">
                  {result.score >= 70 ? 'Great job! You passed the quiz.' : 'Keep practicing and try again!'}
                </p>
                <Button
                  data-testid="back-course-result-btn"
                  onClick={() => navigate(`/courses/${courseId}/learn`)}
                  className="h-12 px-8 rounded-full bg-primary text-white"
                >
                  Back to Course
                </Button>
              </div>
            ) : (
              <div className="space-y-8">
                {quiz?.questions.map((question, index) => (
                  <div key={index} className="p-6 rounded-2xl bg-muted" data-testid={`question-${index}`}>
                    <h3 className="font-semibold text-lg mb-4">
                      {index + 1}. {question.question}
                    </h3>
                    <RadioGroup
                      value={answers[question.question]}
                      onValueChange={(value) => setAnswers({ ...answers, [question.question]: value })}
                    >
                      {question.options.map((option, optIndex) => (
                        <div key={optIndex} className="flex items-center space-x-3 p-3 rounded-xl hover:bg-white transition-colors">
                          <RadioGroupItem
                            value={option}
                            id={`q${index}-opt${optIndex}`}
                            data-testid={`question-${index}-option-${optIndex}`}
                          />
                          <Label
                            htmlFor={`q${index}-opt${optIndex}`}
                            className="flex-1 cursor-pointer"
                          >
                            {option}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                ))}
                <Button
                  data-testid="submit-quiz-btn"
                  onClick={handleSubmit}
                  disabled={Object.keys(answers).length !== quiz?.questions.length}
                  className="w-full h-14 rounded-full bg-accent text-accent-foreground font-bold hover:brightness-110 shadow-[0_0_20px_rgba(212,242,56,0.4)] transition-all"
                >
                  Submit Quiz
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizPage;
