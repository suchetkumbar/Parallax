import { anthropic } from '../lib/anthropic.js';

export interface UserContext {
  personality: any;
  recentPosts: string[];
  interests: string[];
  friends: string[];
}

export interface TimelineSimulation {
  probability: number;
  posts: Array<{ date: string; content: string; engagement: number }>;
  events: Array<{ date: string; description: string; impact: string }>;
  friendReactions: Array<{ name: string; reaction: string; supportLevel: number }>;
  emotionalArc: Array<{ date: string; happiness: number; stress: number }>;
}

export async function simulateTimeline(params: {
  originalPost: string;
  decision: string;
  userContext: UserContext;
}): Promise<TimelineSimulation> {
  const prompt = `You are simulating an alternate reality timeline.

DECISION POINT: "${params.originalPost}"
USER CHOSE: "${params.decision}"

USER CONTEXT:
- Personality traits: ${JSON.stringify(params.userContext.personality)}
- Recent posts: ${params.userContext.recentPosts.slice(0, 5).join(', ')}
- Interests: ${params.userContext.interests.join(', ') || 'Not specified'}
- Social circle: ${params.userContext.friends.join(', ') || 'Not specified'}

Generate a realistic 30-day timeline simulation including:
1. Probability score (0-100) that this would actually happen
2. 5-7 posts the user would make in this timeline
3. Major life events that would occur
4. How friends would react
5. Emotional trajectory

Respond with JSON ONLY:
{
  "probability": number,
  "posts": [
    { "date": "YYYY-MM-DD", "content": "string", "engagement": number }
  ],
  "events": [
    { "date": "YYYY-MM-DD", "description": "string", "impact": "positive|neutral|negative" }
  ],
  "friendReactions": [
    { "name": "string", "reaction": "string", "supportLevel": number }
  ],
  "emotionalArc": [
    { "date": "YYYY-MM-DD", "happiness": number, "stress": number }
  ]
}`;

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4000,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0].type === 'text' ? response.content[0].text : '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      throw new Error('AI response not in expected format');
    }

    const simulation = JSON.parse(jsonMatch[0]) as TimelineSimulation;

    // Validate and ensure required fields
    return {
      probability: simulation.probability || 50,
      posts: simulation.posts || [],
      events: simulation.events || [],
      friendReactions: simulation.friendReactions || [],
      emotionalArc: simulation.emotionalArc || [],
    };
  } catch (error) {
    console.error('AI simulation failed:', error);
    
    // Return fallback timeline
    return {
      probability: 50,
      posts: [{
        date: new Date().toISOString().split('T')[0],
        content: `Exploring the "${params.decision}" path...`,
        engagement: 0,
      }],
      events: [],
      friendReactions: [],
      emotionalArc: [],
    };
  }
}
