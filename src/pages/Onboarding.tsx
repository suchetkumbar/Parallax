import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { api } from '@/lib/api';
import { useUserStore } from '@/stores/userStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import ConstellationBg from '@/components/ConstellationBg';

type Step = 1 | 2 | 3;

export default function Onboarding() {
  const navigate = useNavigate();
  const { user } = useUserStore();
  const [step, setStep] = useState<Step>(1);
  const [selectedChoice, setSelectedChoice] = useState<'red_pill' | 'blue_pill' | null>(null);
  const [loading, setLoading] = useState(false);
  const [timelineAlpha, setTimelineAlpha] = useState<any>(null);
  const [timelineBeta, setTimelineBeta] = useState<any>(null);

  useEffect(() => {
    if (step === 1) {
      gsap.from('.onboarding-content', {
        y: 40,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
      });
    }
  }, [step]);

  const handleChoice = async (choice: 'red_pill' | 'blue_pill') => {
    setSelectedChoice(choice);
    setLoading(true);
    setStep(2);

    try {
      const response = await api.post<{
        timelineAlpha: any;
        timelineBeta: any;
        simulatedPosts: any[];
      }>('/timeline/onboarding-split', { decision: choice });

      setTimelineAlpha(response.timelineAlpha);
      setTimelineBeta(response.timelineBeta);

      // Animate split
      gsap.timeline()
        .to('.choice-container', {
          scale: 0.95,
          opacity: 0.3,
          duration: 0.3,
        })
        .to('.timeline-split', {
          scale: 1,
          opacity: 1,
          duration: 0.5,
          ease: 'back.out(1.7)',
        }, '-=0.2');
    } catch (error: any) {
      toast.error('Failed to create timelines');
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const handleTimelineSelection = async (timelineId: string) => {
    try {
      await api.patch('/user/onboarding', { chosenTimelineId: timelineId });
      toast.success('Onboarding complete!');
      navigate('/timeline');
    } catch (error: any) {
      toast.error('Failed to complete onboarding');
    }
  };

  if (step === 1) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-4">
        <ConstellationBg />
        <Card className="w-full max-w-2xl glass relative z-10 onboarding-content">
          <CardContent className="p-12 text-center">
            <h1 className="text-4xl font-bold mb-4">Welcome to Parallax</h1>
            <p className="text-xl text-muted-foreground mb-8">
              Every choice creates a new reality
            </p>
            <Button
              onClick={() => setStep(2)}
              size="lg"
              className="holo-gradient"
            >
              Begin Your Journey
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-4">
        <ConstellationBg />
        <div className="w-full max-w-4xl relative z-10">
          {!selectedChoice ? (
            <Card className="glass choice-container">
              <CardContent className="p-12 text-center">
                <h2 className="text-3xl font-bold mb-6">
                  You're at a crossroads. What do you choose?
                </h2>
                <div className="flex gap-6 justify-center mt-8">
                  <Button
                    onClick={() => handleChoice('red_pill')}
                    size="lg"
                    className="bg-red-500 hover:bg-red-600 text-white"
                    disabled={loading}
                  >
                    🔴 Take the Red Pill
                  </Button>
                  <Button
                    onClick={() => handleChoice('blue_pill')}
                    size="lg"
                    className="bg-blue-500 hover:bg-blue-600 text-white"
                    disabled={loading}
                  >
                    🔵 Take the Blue Pill
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="timeline-split opacity-0 scale-95">
              <div className="grid grid-cols-2 gap-6">
                <Card className="glass">
                  <CardContent className="p-6">
                    <h3 className="text-xl font-bold mb-4">Timeline Alpha</h3>
                    <p className="text-muted-foreground mb-4">
                      Probability: {timelineAlpha?.probabilityScore || 0}%
                    </p>
                    <Button
                      onClick={() => handleTimelineSelection(timelineAlpha?.id)}
                      className="w-full"
                    >
                      Explore This Timeline
                    </Button>
                  </CardContent>
                </Card>
                <Card className="glass">
                  <CardContent className="p-6">
                    <h3 className="text-xl font-bold mb-4">Timeline Beta</h3>
                    <p className="text-muted-foreground mb-4">
                      Probability: {timelineBeta?.probabilityScore || 0}%
                    </p>
                    <Button
                      onClick={() => handleTimelineSelection(timelineBeta?.id)}
                      className="w-full"
                    >
                      Explore This Timeline
                    </Button>
                  </CardContent>
                </Card>
              </div>
              <div className="mt-6 text-center">
                <p className="text-muted-foreground mb-4">
                  Both realities exist. Which will you explore first?
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
