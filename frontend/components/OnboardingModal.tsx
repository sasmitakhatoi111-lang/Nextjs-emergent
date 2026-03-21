"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/components/providers/AuthProvider';
import { 
  ChevronRight, 
  ChevronLeft, 
  Check, 
  User, 
  Sparkles,
  MessageSquare,
  Tag,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Topic {
  topic_id: string;
  name: string;
  slug: string;
  icon?: string;
  description?: string;
}

const STEPS = [
  { id: 'welcome', title: 'Welcome', icon: Sparkles },
  { id: 'profile', title: 'Your Profile', icon: User },
  { id: 'topics', title: 'Follow Topics', icon: Tag },
  { id: 'complete', title: 'All Set!', icon: Check },
];

export function OnboardingModal({ isOpen, onClose }: OnboardingModalProps) {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Profile data
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [bio, setBio] = useState(user?.bio || '');
  
  // Topics
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);

  useEffect(() => {
    if (currentStep === 2) {
      fetchTopics();
    }
  }, [currentStep]);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setBio(user.bio || '');
    }
  }, [user]);

  const fetchTopics = async () => {
    setLoadingTopics(true);
    try {
      const response = await fetch('/api/topics');
      if (response.ok) {
        const data = await response.json();
        setTopics(data.topics || []);
      }
    } catch (error) {
      console.error('Failed to fetch topics:', error);
    } finally {
      setLoadingTopics(false);
    }
  };

  const handleProfileSubmit = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/users/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ full_name: fullName, bio }),
      });

      if (response.ok) {
        await refreshUser();
        setCurrentStep(2);
      } else {
        toast.error('Failed to update profile');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTopicToggle = (topicSlug: string) => {
    setSelectedTopics(prev => 
      prev.includes(topicSlug) 
        ? prev.filter(t => t !== topicSlug)
        : [...prev, topicSlug]
    );
  };

  const handleFollowTopics = async () => {
    setIsSubmitting(true);
    try {
      // Follow selected topics
      await Promise.all(
        selectedTopics.map(slug =>
          fetch(`/api/topics/${slug}/follow`, {
            method: 'POST',
            credentials: 'include',
          })
        )
      );
      setCurrentStep(3);
    } catch (error) {
      toast.error('Failed to follow topics');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = async () => {
    // Mark onboarding as complete
    try {
      await fetch('/api/users/me/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ onboarding_complete: true }),
      });
    } catch (error) {
      console.error('Failed to mark onboarding complete:', error);
    }
    
    toast.success('Welcome to WeboAsk! 🎉');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" data-testid="onboarding-modal">
      <Card className="w-full max-w-lg mx-4 max-h-[90vh] overflow-hidden">
        {/* Progress Bar */}
        <div className="flex gap-1 p-4 bg-gray-50">
          {STEPS.map((step, index) => (
            <div
              key={step.id}
              className={`flex-1 h-2 rounded-full transition-colors ${
                index <= currentStep ? 'bg-purple-600' : 'bg-gray-200'
              }`}
            />
          ))}
        </div>

        <CardContent className="p-6 overflow-y-auto">
          {/* Step 0: Welcome */}
          {currentStep === 0 && (
            <div className="text-center py-8">
              <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl flex items-center justify-center">
                <Sparkles className="h-10 w-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Welcome to WeboAsk! 🎉</h2>
              <p className="text-gray-600 mb-6">
                Let's get you set up in just a few steps. You'll be asking and answering questions in no time!
              </p>
              <div className="flex flex-col gap-3 text-left bg-gray-50 rounded-lg p-4 mb-6">
                <div className="flex items-center gap-3">
                  <MessageSquare className="h-5 w-5 text-purple-600" />
                  <span>Ask questions and get answers from the community</span>
                </div>
                <div className="flex items-center gap-3">
                  <Tag className="h-5 w-5 text-purple-600" />
                  <span>Follow topics you're interested in</span>
                </div>
                <div className="flex items-center gap-3">
                  <Sparkles className="h-5 w-5 text-purple-600" />
                  <span>Earn reputation and achievements</span>
                </div>
              </div>
              <Button onClick={() => setCurrentStep(1)} className="w-full" data-testid="onboarding-start">
                Let's Get Started
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          )}

          {/* Step 1: Profile */}
          {currentStep === 1 && (
            <div>
              <div className="text-center mb-6">
                <div className="w-16 h-16 mx-auto mb-4 bg-purple-100 rounded-full flex items-center justify-center">
                  <User className="h-8 w-8 text-purple-600" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Tell Us About You</h2>
                <p className="text-gray-600">This helps others get to know you better.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Full Name</label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    data-testid="onboarding-fullname"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Bio (optional)</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell us a bit about yourself..."
                    className="w-full p-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[100px]"
                    maxLength={200}
                    data-testid="onboarding-bio"
                  />
                  <p className="text-xs text-gray-500 mt-1">{bio.length}/200</p>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <Button variant="outline" onClick={() => setCurrentStep(0)} className="flex-1">
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
                <Button onClick={handleProfileSubmit} disabled={isSubmitting} className="flex-1" data-testid="onboarding-profile-next">
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Continue'}
                  {!isSubmitting && <ChevronRight className="h-4 w-4 ml-2" />}
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Topics */}
          {currentStep === 2 && (
            <div>
              <div className="text-center mb-6">
                <div className="w-16 h-16 mx-auto mb-4 bg-purple-100 rounded-full flex items-center justify-center">
                  <Tag className="h-8 w-8 text-purple-600" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Follow Topics</h2>
                <p className="text-gray-600">Select topics you're interested in.</p>
              </div>

              {loadingTopics ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto">
                  {topics.map((topic) => (
                    <button
                      key={topic.topic_id}
                      onClick={() => handleTopicToggle(topic.slug)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        selectedTopics.includes(topic.slug)
                          ? 'border-purple-600 bg-purple-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      data-testid={`topic-${topic.slug}`}
                    >
                      <div className="flex items-center gap-2">
                        {selectedTopics.includes(topic.slug) && (
                          <Check className="h-4 w-4 text-purple-600" />
                        )}
                        <span className="text-sm font-medium">{topic.name}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <p className="text-sm text-gray-500 text-center mt-4">
                {selectedTopics.length} topics selected
              </p>

              <div className="flex gap-3 mt-6">
                <Button variant="outline" onClick={() => setCurrentStep(1)} className="flex-1">
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
                <Button onClick={handleFollowTopics} disabled={isSubmitting} className="flex-1" data-testid="onboarding-topics-next">
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : selectedTopics.length > 0 ? 'Follow & Continue' : 'Skip'}
                  {!isSubmitting && <ChevronRight className="h-4 w-4 ml-2" />}
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Complete */}
          {currentStep === 3 && (
            <div className="text-center py-8">
              <div className="w-20 h-20 mx-auto mb-6 bg-green-100 rounded-full flex items-center justify-center">
                <Check className="h-10 w-10 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold mb-2">You're All Set! 🚀</h2>
              <p className="text-gray-600 mb-6">
                Your account is ready. Start exploring, ask questions, and share your knowledge!
              </p>
              <div className="space-y-3">
                <Button onClick={handleComplete} className="w-full" data-testid="onboarding-complete">
                  Start Exploring
                </Button>
                <Button variant="outline" onClick={() => { handleComplete(); router.push('/ask'); }} className="w-full">
                  Ask Your First Question
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
