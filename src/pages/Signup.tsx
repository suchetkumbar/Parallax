import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/lib/api';
import { useUserStore, type User } from '@/stores/userStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import AuthShell from '@/components/AuthShell';

const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  username: z.string().optional(),
});

type SignupForm = z.infer<typeof signupSchema>;

export default function Signup() {
  const navigate = useNavigate();
  const { setUser, setToken } = useUserStore();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (data: SignupForm) => {
    setLoading(true);
    try {
      const response = await api.post<{
        token: string;
        user: User;
        primeTimelineId: string;
      }>('/auth/signup', data);

      setToken(response.token);
      setUser(response.user);
      api.setToken(response.token);

      toast.success('Account created successfully!');

      if (!response.user.onboardingComplete) {
        navigate('/onboarding');
      } else {
        navigate('/timeline');
      }
    } catch (error) {
      toast.error((error instanceof Error && error.message) || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Start your prime timeline"
      intro="Every account begins with one timeline. Your first decision splits it in two."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-ink underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            className="min-h-11 bg-stock text-base"
            id="email"
            type="email"
            placeholder="you@example.com"
            {...register('email')}
          />
          {errors.email && (
            <p role="alert" className="text-sm text-destructive">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            className="min-h-11 bg-stock text-base"
            id="password"
            type="password"
            placeholder="••••••••"
            {...register('password')}
          />
          {errors.password && (
            <p role="alert" className="text-sm text-destructive">{errors.password.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="username">Username (optional)</Label>
          <Input
            className="min-h-11 bg-stock text-base"
            id="username"
            placeholder="Choose a username"
            {...register('username')}
          />
        </div>

        <Button type="submit" className="edge-plates min-h-12 w-full text-base font-semibold" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  );
}
