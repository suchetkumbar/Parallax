import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useTimelineStore } from '@/stores/timelineStore';
import { useUserStore } from '@/stores/userStore';
import { Button } from '@/components/ui/button';
import { Map, Layers, GitBranch } from 'lucide-react';
import SubwayTimeline from '@/components/SubwayTimeline';
import TimelineFeed from '@/components/TimelineFeed';
import Navbar from '@/components/Navbar';
import ConstellationBg from '@/components/ConstellationBg';
import { toast } from 'sonner';

export default function TimelinePage() {
  const navigate = useNavigate();
  const { user, token } = useUserStore();
  const {
    timelines,
    activeTimelineId,
    viewMode,
    setTimelines,
    setActiveTimeline,
    setViewMode,
  } = useTimelineStore();

  // Redirect if not authenticated
  useEffect(() => {
    if (!token || !user) {
      navigate('/login');
    }
  }, [token, user, navigate]);

  // Fetch timelines
  const { data: timelinesData, isLoading } = useQuery({
    queryKey: ['timelines'],
    queryFn: async () => {
      const data = await api.get<any[]>('/timeline/list');
      return data;
    },
    enabled: !!token,
  });

  useEffect(() => {
    if (timelinesData) {
      setTimelines(timelinesData);
      if (timelinesData.length > 0 && !activeTimelineId) {
        setActiveTimeline(timelinesData[0].id);
      }
    }
  }, [timelinesData, setTimelines, setActiveTimeline, activeTimelineId]);

  if (isLoading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center">
        <ConstellationBg />
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading timelines...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-background">
      <ConstellationBg />
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        {/* View Mode Toggle */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Your Multiverse</h1>
          
          <div className="glass flex rounded-lg overflow-hidden">
            <Button
              variant={viewMode === 'subway' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('subway')}
              className="rounded-none"
            >
              <Map className="w-4 h-4 mr-2" />
              Subway Map
            </Button>
            <Button
              variant={viewMode === 'constellation' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('constellation')}
              className="rounded-none"
            >
              <Layers className="w-4 h-4 mr-2" />
              Constellation
            </Button>
            <Button
              variant={viewMode === 'tree' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('tree')}
              className="rounded-none"
            >
              <GitBranch className="w-4 h-4 mr-2" />
              Tree View
            </Button>
          </div>
        </div>

        {/* Timeline Visualization */}
        {viewMode === 'subway' && <SubwayTimeline />}
        {viewMode === 'feed' && <TimelineFeed />}
        {viewMode === 'constellation' && (
          <div className="text-center py-20">
            <p className="text-muted-foreground">Constellation view coming soon...</p>
          </div>
        )}
        {viewMode === 'tree' && (
          <div className="text-center py-20">
            <p className="text-muted-foreground">Tree view coming soon...</p>
          </div>
        )}
      </div>
    </div>
  );
}
