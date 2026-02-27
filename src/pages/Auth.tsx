import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Lock, Mail, User, Eye, EyeOff, AlertTriangle, Timer } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import MatrixRain from "@/components/MatrixRain";
import FloatingMath from "@/components/FloatingMath";
import GlassCard from "@/components/GlassCard";
import { toast } from "sonner";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().trim().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const signupSchema = loginSchema.extend({
  displayName: z.string().trim().min(1, "Name is required").max(100),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lockedUntil, setLockedUntil] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const updateCountdown = useCallback(() => {
    if (!lockedUntil) return;
    const diff = lockedUntil.getTime() - Date.now();
    if (diff <= 0) {
      setLockedUntil(null);
      setCountdown("");
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    setCountdown(`${mins}:${secs.toString().padStart(2, "0")}`);
  }, [lockedUntil]);

  useEffect(() => {
    if (lockedUntil) {
      updateCountdown();
      timerRef.current = setInterval(updateCountdown, 1000);
      return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }
  }, [lockedUntil, updateCountdown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);

    try {
      if (isLogin) {
        const parsed = loginSchema.safeParse({ email, password });
        if (!parsed.success) {
          const fieldErrors: Record<string, string> = {};
          parsed.error.errors.forEach(e => {
            fieldErrors[e.path[0] as string] = e.message;
          });
          setErrors(fieldErrors);
          setLoading(false);
          return;
        }

        const { error, requiresOtp, lockedUntil: lockTime } = await signIn(email, password);
        if (lockTime) {
          setLockedUntil(new Date(lockTime));
          toast.error("Account locked due to too many failed attempts.");
        } else if (error) {
          toast.error(error);
        } else if (requiresOtp) {
          navigate("/otp-verify", { state: { fromLogin: true } });
        } else {
          navigate("/dashboard");
        }
      } else {
        const parsed = signupSchema.safeParse({ email, password, confirmPassword, displayName });
        if (!parsed.success) {
          const fieldErrors: Record<string, string> = {};
          parsed.error.errors.forEach(e => {
            fieldErrors[e.path[0] as string] = e.message;
          });
          setErrors(fieldErrors);
          setLoading(false);
          return;
        }

        const { error } = await signUp(email, password, displayName);
        if (error) {
          toast.error(error);
        } else {
          toast.success("Account created! Check your email to verify.");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <MatrixRain />
      <FloatingMath />

      <div className="relative z-10 w-full max-w-md px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-2xl bg-primary/10 border border-primary/30 mb-4 glow-primary overflow-hidden">
            <img src="/logo.png.webp" alt="TU VAULT Logo" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-3xl font-bold text-gradient mb-2">TU VAULT</h1>
          <p className="text-muted-foreground text-sm">AI-Powered Encryption System</p>
        </motion.div>

        <GlassCard glow>
          <div className="flex mb-6 rounded-lg overflow-hidden border border-border">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors ${isLogin ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors ${!isLogin ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
            >
              Sign Up
            </button>
          </div>

          <AnimatePresence>
            {lockedUntil && countdown && (
              <motion.div
                key="lock-banner"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4"
              >
                <div className="flex items-center gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/30">
                  <div className="w-10 h-10 rounded-full bg-destructive/20 flex items-center justify-center flex-shrink-0">
                    <Timer className="w-5 h-5 text-destructive" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-destructive">Account Locked</p>
                    <p className="text-xs text-muted-foreground">Too many failed attempts. Try again in:</p>
                  </div>
                  <span className="text-xl font-mono font-bold text-destructive tabular-nums">
                    {countdown}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  key="name"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <div className="relative">
                    <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Display Name"
                      value={displayName}
                      onChange={e => setDisplayName(e.target.value)}
                      className="pl-10 bg-secondary border-border"
                    />
                  </div>
                  {errors.displayName && (
                    <p className="text-destructive text-xs mt-1 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> {errors.displayName}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="pl-10 bg-secondary border-border"
                />
              </div>
              {errors.email && (
                <p className="text-destructive text-xs mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {errors.email}
                </p>
              )}
            </div>

            <div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="pl-10 pr-10 bg-secondary border-border"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-destructive text-xs mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {errors.password}
                </p>
              )}
            </div>

            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                    <Input
                      type="password"
                      placeholder="Confirm Password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      className="pl-10 bg-secondary border-border"
                    />
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-destructive text-xs mt-1 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> {errors.confirmPassword}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <Button
              type="submit"
              disabled={loading || !!lockedUntil}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 glow-primary"
            >
              {loading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full"
                />
              ) : isLogin ? "Sign In" : "Create Account"}
            </Button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
};

export default Auth;
