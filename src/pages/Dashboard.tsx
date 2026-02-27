import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Shield, Lock, Unlock, Copy, ArrowRightLeft, LogOut, History,
  Settings, KeyRound, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import GlassCard from "@/components/GlassCard";
import FloatingMath from "@/components/FloatingMath";
import OtpSetup from "@/components/OtpSetup";
import { toast } from "sonner";

interface LogEntry {
  id: string;
  operation: string;
  algorithm: string;
  input_preview: string | null;
  created_at: string;
}

const Dashboard = () => {
  const { user, signOut, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [inputText, setInputText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [algorithm, setAlgorithm] = useState("aes-256");
  const [secretKey, setSecretKey] = useState("");
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [showOtpSetup, setShowOtpSetup] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/auth");
      return;
    }
    fetchLogs();
  }, [user]);

  const fetchLogs = async () => {
    const { data } = await supabase
      .from("encryption_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);
    setLogs((data as LogEntry[]) ?? []);
  };

  const handleCrypto = async () => {
    if (!inputText.trim() || !secretKey.trim()) {
      toast.error("Please enter text and a secret key.");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("crypto-engine", {
        body: { action: mode, text: inputText, key: secretKey, algorithm },
      });

      if (error || data?.error) {
        toast.error(data?.error || "Operation failed.");
      } else {
        setOutputText(data.result);
        toast.success(`${mode === "encrypt" ? "Encrypted" : "Decrypted"} successfully!`);
        fetchLogs();
      }
    } catch {
      toast.error("An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(outputText);
    toast.success("Copied to clipboard!");
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <div className="min-h-screen bg-background relative">
      <FloatingMath />
      {/* Header */}
      <header className="border-b border-border glass sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center overflow-hidden">
              <img src="/logo.png.webp" alt="TU VAULT Logo" className="w-full h-full object-contain" />
            </div>
            <span className="font-bold text-gradient">TU VAULT</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowOtpSetup(true)}
              className="text-muted-foreground hover:text-foreground"
            >
              <KeyRound className="w-4 h-4 mr-1" />
              2FA
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              className="text-muted-foreground hover:text-foreground"
            >
              <LogOut className="w-4 h-4 mr-1" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-2xl font-bold mb-1">
            Welcome back, <span className="text-gradient">{profile?.display_name || "Agent"}</span>
          </h1>
          <p className="text-muted-foreground text-sm">Encrypt and decrypt your data securely.</p>
        </motion.div>

        <Tabs defaultValue="crypto" className="space-y-6">
          <TabsList className="glass border border-border">
            <TabsTrigger value="crypto" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Lock className="w-4 h-4 mr-1" /> Crypto Engine
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <History className="w-4 h-4 mr-1" /> Activity Log
            </TabsTrigger>
          </TabsList>

          <TabsContent value="crypto">
            <GlassCard>
              {/* Mode Toggle */}
              <div className="flex items-center gap-3 mb-6">
                <Button
                  variant={mode === "encrypt" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMode("encrypt")}
                  className={mode === "encrypt" ? "glow-primary" : ""}
                >
                  <Lock className="w-4 h-4 mr-1" /> Encrypt
                </Button>
                <Button
                  variant={mode === "decrypt" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMode("decrypt")}
                  className={mode === "decrypt" ? "glow-primary" : ""}
                >
                  <Unlock className="w-4 h-4 mr-1" /> Decrypt
                </Button>
                <div className="flex-1" />
                <Select value={algorithm} onValueChange={setAlgorithm}>
                  <SelectTrigger className="w-40 bg-secondary border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="aes-256">AES-256</SelectItem>
                    <SelectItem value="aes-128">AES-128</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Secret Key */}
              <div className="mb-4">
                <label className="text-sm text-muted-foreground mb-1 block">Secret Key</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="password"
                    placeholder="Enter your encryption key..."
                    value={secretKey}
                    onChange={e => setSecretKey(e.target.value)}
                    className="pl-10 bg-secondary border-border font-mono"
                  />
                </div>
              </div>

              {/* Input/Output */}
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">
                    {mode === "encrypt" ? "Plain Text" : "Cipher Text"}
                  </label>
                  <Textarea
                    placeholder={mode === "encrypt" ? "Enter text to encrypt..." : "Paste cipher text..."}
                    value={inputText}
                    onChange={e => setInputText(e.target.value)}
                    className="min-h-[160px] bg-secondary border-border font-mono text-sm resize-none"
                  />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block flex items-center justify-between">
                    <span>{mode === "encrypt" ? "Cipher Text" : "Plain Text"}</span>
                    {outputText && (
                      <button onClick={copyToClipboard} className="text-primary hover:text-primary/80 transition-colors">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </label>
                  <Textarea
                    readOnly
                    value={outputText}
                    placeholder="Output will appear here..."
                    className="min-h-[160px] bg-muted border-border font-mono text-sm resize-none"
                  />
                </div>
              </div>

              <Button
                onClick={handleCrypto}
                disabled={loading || !inputText.trim() || !secretKey.trim()}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 glow-primary"
              >
                {loading ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full"
                  />
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    {mode === "encrypt" ? "Encrypt Data" : "Decrypt Data"}
                  </>
                )}
              </Button>
            </GlassCard>
          </TabsContent>

          <TabsContent value="history">
            <GlassCard>
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <History className="w-4 h-4 text-primary" />
                Recent Activity
              </h3>
              {logs.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">No activity yet. Start encrypting!</p>
              ) : (
                <div className="space-y-2">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 border border-border"
                    >
                      {log.operation === "encrypt" ? (
                        <Lock className="w-4 h-4 text-primary flex-shrink-0" />
                      ) : (
                        <Unlock className="w-4 h-4 text-accent flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium capitalize">{log.operation}</span>
                        <span className="text-muted-foreground text-xs ml-2">{log.algorithm}</span>
                        {log.input_preview && (
                          <p className="text-xs text-muted-foreground truncate font-mono mt-0.5">
                            {log.input_preview}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground flex-shrink-0">
                        {new Date(log.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </TabsContent>
        </Tabs>
      </main>

      {showOtpSetup && (
        <OtpSetup onClose={() => { setShowOtpSetup(false); refreshProfile(); }} />
      )}
    </div>
  );
};

export default Dashboard;
