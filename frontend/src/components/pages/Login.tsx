import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { toast } from 'sonner';
import { ShieldCheck, User } from 'lucide-react';

type RoleIntent = 'admin' | 'employee';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [roleIntent, setRoleIntent] = useState<RoleIntent>('employee');

  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister && !agreed) {
      toast.error('You must agree to the User Agreement and Privacy Policy');
      return;
    }

    setLoading(true);

    // Support bare usernames via synthetic email domain
    const authEmail = email.includes('@') ? email : `${email}@miaoda.com`;

    try {
      if (isRegister) {
        const { error } = await supabase.auth.signUp({ email: authEmail, password });
        if (error) throw error;
        toast.success('Registration successful! An Admin will assign your role.');
        navigate(from, { replace: true });
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: authEmail, password });
        if (error) throw error;

        // Fetch the actual role from the profiles table
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle();

        const actualRole = profileData?.role ?? 'user';
        const actualRoleLabel = actualRole === 'admin' ? 'Admin' : 'Employee';

        // Warn if role selection doesn't match actual role (informational only)
        if (roleIntent === 'admin' && actualRole !== 'admin') {
          toast.warning(`You signed in as ${actualRoleLabel}. Contact an Admin to upgrade your access.`);
        } else {
          toast.success(`Welcome back! Signed in as ${actualRoleLabel}.`);
        }

        navigate(from, { replace: true });
      }
    } catch (error: any) {
      toast.error(error.message || 'An error occurred during authentication');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center p-4">
      <Card className="w-full max-w-md border-border/50 shadow-none">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            {isRegister ? 'Create an account' : 'Welcome back'}
          </CardTitle>
          <CardDescription>
            {isRegister
              ? 'Enter your details to create your account'
              : 'Select your role and sign in'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Role selector tabs */}
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-border/60 p-1">
            <button
              type="button"
              onClick={() => setRoleIntent('employee')}
              className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors ${
                roleIntent === 'employee'
                  ? 'bg-foreground text-background shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <User className="h-4 w-4" />
              Employee
            </button>
            <button
              type="button"
              onClick={() => setRoleIntent('admin')}
              className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors ${
                roleIntent === 'admin'
                  ? 'bg-foreground text-background shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Username or Email</Label>
              <Input
                id="email"
                type="text"
                placeholder={roleIntent === 'admin' ? 'admin@company.com' : 'employee'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {isRegister && (
              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="terms"
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                />
                <Label htmlFor="terms" className="text-sm font-normal text-muted-foreground">
                  I agree to the{' '}
                  <a href="#" className="underline hover:text-foreground">User Agreement</a>{' '}
                  and{' '}
                  <a href="#" className="underline hover:text-foreground">Privacy Policy</a>
                </Label>
              </div>
            )}

            <Button type="submit" className="w-full mt-2" disabled={loading}>
              {loading
                ? 'Processing...'
                : isRegister
                  ? 'Register'
                  : `Sign in as ${roleIntent === 'admin' ? 'Admin' : 'Employee'}`}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex flex-col space-y-4 text-center text-sm text-muted-foreground">
          <div className="text-sm">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => setIsRegister(!isRegister)}
              className="underline hover:text-foreground focus:outline-none"
            >
              {isRegister ? 'Sign in' : 'Register'}
            </button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default LoginPage;
