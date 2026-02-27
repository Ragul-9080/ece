import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { X, ShieldCheck, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface OtpSetupProps {
  onClose: () => void;
}

const OtpSetup = ({ onClose }: OtpSetupProps) => {
  const { profile } = useAuth();
  const [secret, setSecret] = useState("");
  const [otpUri, setOtpUri] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"generate" | "verify">("generate");

  const generateSecret = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("auth-guard", {
        body: { action: "generate-otp-secret" },
      });
      if (error || !data?.secret) {
        toast.error("Failed to generate OTP secret.");
      } else {
        setSecret(data.secret);
        setOtpUri(data.otpUri);
        setStep("verify");
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (otp.length !== 6) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("auth-guard", {
        body: { action: "enable-otp", otp, secret },
      });
      if (error || !data?.success) {
        toast.error("Invalid code. Please try again.");
      } else {
        toast.success("2FA enabled successfully!");
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="glass rounded-xl p-6 w-full max-w-md mx-4 border-glow"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <h2 className="font-semibold">
              {profile?.otp_verified ? "2FA Enabled" : "Setup Two-Factor Auth"}
            </h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        {profile?.otp_verified ? (
          <div className="text-center py-4">
            <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-3">
              <ShieldCheck className="w-6 h-6 text-success" />
            </div>
            <p className="text-sm text-muted-foreground">
              Two-factor authentication is already enabled on your account.
            </p>
          </div>
        ) : step === "generate" ? (
          <div className="text-center">
            <QrCode className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-sm text-muted-foreground mb-6">
              Add an extra layer of security to your account with an authenticator app.
            </p>
            <Button
              onClick={generateSecret}
              disabled={loading}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {loading ? "Generating..." : "Generate Secret Key"}
            </Button>
          </div>
        ) : (
          <div>
            <div className="bg-secondary rounded-lg p-4 mb-4">
              <p className="text-xs text-muted-foreground mb-2">
                Copy this secret key into your authenticator app:
              </p>
              <code className="text-sm font-mono text-primary break-all select-all">
                {secret}
              </code>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Enter the 6-digit code from your authenticator app to verify:
            </p>
            <div className="flex justify-center mb-4">
              <InputOTP value={otp} onChange={setOtp} maxLength={6}>
                <InputOTPGroup>
                  <InputOTPSlot index={0} className="bg-secondary border-border" />
                  <InputOTPSlot index={1} className="bg-secondary border-border" />
                  <InputOTPSlot index={2} className="bg-secondary border-border" />
                  <InputOTPSlot index={3} className="bg-secondary border-border" />
                  <InputOTPSlot index={4} className="bg-secondary border-border" />
                  <InputOTPSlot index={5} className="bg-secondary border-border" />
                </InputOTPGroup>
              </InputOTP>
            </div>
            <Button
              onClick={verifyOtp}
              disabled={otp.length !== 6 || loading}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {loading ? "Verifying..." : "Verify & Enable 2FA"}
            </Button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default OtpSetup;
