import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import MatrixRain from "@/components/MatrixRain";
import FloatingMath from "@/components/FloatingMath";
import GlassCard from "@/components/GlassCard";
import { toast } from "sonner";

const OtpVerify = () => {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const fromLogin = location.state?.fromLogin;

  const handleVerify = async () => {
    if (otp.length !== 6) return;
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("auth-guard", {
        body: { action: "verify-otp", otp },
      });

      if (error || !data?.valid) {
        toast.error("Invalid OTP code. Please try again.");
      } else {
        toast.success("Verified successfully!");
        navigate("/dashboard");
      }
    } catch {
      toast.error("Verification failed.");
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
          className="text-center mb-8"
        >
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-2xl bg-accent/10 border border-accent/30 mb-4 glow-accent overflow-hidden">
            <img src="/logo.png.webp" alt="TU Ai powed vault Logo" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Two-Factor Authentication</h1>
          <p className="text-muted-foreground text-sm">
            Enter the 6-digit code from your authenticator app
          </p>
        </motion.div>

        <GlassCard glow>
          <div className="flex justify-center mb-6">
            <InputOTP value={otp} onChange={setOtp} maxLength={6}>
              <InputOTPGroup>
                <InputOTPSlot index={0} className="bg-secondary border-border text-lg" />
                <InputOTPSlot index={1} className="bg-secondary border-border text-lg" />
                <InputOTPSlot index={2} className="bg-secondary border-border text-lg" />
                <InputOTPSlot index={3} className="bg-secondary border-border text-lg" />
                <InputOTPSlot index={4} className="bg-secondary border-border text-lg" />
                <InputOTPSlot index={5} className="bg-secondary border-border text-lg" />
              </InputOTPGroup>
            </InputOTP>
          </div>

          <Button
            onClick={handleVerify}
            disabled={otp.length !== 6 || loading}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 glow-primary"
          >
            {loading ? "Verifying..." : "Verify Code"}
          </Button>

          {fromLogin && (
            <button
              onClick={() => navigate("/auth")}
              className="w-full mt-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Back to login
            </button>
          )}
        </GlassCard>
      </div>
    </div>
  );
};

export default OtpVerify;
