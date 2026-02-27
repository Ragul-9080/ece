import { useState, useEffect, createContext, useContext } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, displayName: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null; requiresOtp?: boolean; lockedUntil?: string }>;
  signOut: () => Promise<void>;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
}

interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  failed_login_attempts: number;
  locked_until: string | null;
  otp_enabled: boolean;
  otp_secret: string | null;
  otp_verified: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .single();
    setProfile(data as Profile | null);
  };

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id);
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          setTimeout(() => fetchProfile(session.user.id), 0);
        } else {
          setProfile(null);
        }
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) fetchProfile(session.user.id);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, displayName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: window.location.origin,
      },
    });
    return { error: error?.message ?? null };
  };

  const signIn = async (email: string, password: string) => {
    // Check lock status
    const { data: lockCheck } = await supabase.functions.invoke("auth-guard", {
      body: { action: "check-lock", email },
    });

    if (lockCheck?.locked) {
      return { error: `Account locked.`, lockedUntil: lockCheck.locked_until };
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      await supabase.functions.invoke("auth-guard", {
        body: { action: "record-failure", email },
      });
      return { error: error.message };
    }

    // Reset failed attempts on success
    await supabase.functions.invoke("auth-guard", {
      body: { action: "reset-failures", email },
    });

    // Check if OTP is required
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    if (currentUser) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("otp_enabled, otp_verified")
        .eq("user_id", currentUser.id)
        .single();
      
      if (prof && prof.otp_enabled && prof.otp_verified) {
        return { error: null, requiresOtp: true };
      }
    }

    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signOut, profile, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
