import { useEffect, useState, type FormEvent } from "react";
import { createClient, type Session } from "@supabase/supabase-js";
import { KEAFDASDAAcademy } from "./components/generated/KEAFDASDAAcademy";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const supabase =
  supabaseUrl && supabasePublishableKey
    ? createClient(supabaseUrl, supabasePublishableKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;

type Profile = {
  display_name: string | null;
  role: "admin" | "student";
};

function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      setError(
        signInError.message.includes("Invalid login credentials")
          ? "Email or password is incorrect. Please try again."
          : signInError.message
      );
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4F7FC] px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2856A5] text-xl font-black text-white">K</div>
          <div>
            <div className="text-base font-black tracking-tight text-slate-900">KEA ACADEMY</div>
            <div className="text-[10px] font-bold tracking-[0.18em] text-slate-400">FDA · SDA PREPARATION</div>
          </div>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">Welcome back</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Sign in to open your personal KEA preparation workspace.</p>
        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-2 block text-xs font-bold text-slate-700">Email address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your registered email"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#2B59A5] focus:ring-4 focus:ring-blue-50"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="mb-2 block text-xs font-bold text-slate-700">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#2B59A5] focus:ring-4 focus:ring-blue-50"
            />
          </div>
          {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
          <button
            type="submit"
            disabled={busy || !email.trim() || !password}
            className="w-full rounded-xl bg-[#2B59A5] px-4 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#214887] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <div className="mt-6 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500">
          Access is limited to the existing Academy accounts. Contact the administrator if you need help with your account.
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setProfileError("Could not restore your session. Please sign in again.");
      setSession(data.session);
      setAuthLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setProfileError("");
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user.id) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }
    let active = true;
    setProfileLoading(true);
    setProfileError("");
    supabase
      .from("profiles")
      .select("display_name, role")
      .eq("id", session.user.id)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data || (data.role !== "admin" && data.role !== "student")) {
          setProfile(null);
          setProfileError("Your account profile could not be verified. Please contact the Academy administrator.");
        } else {
          setProfile({ display_name: data.display_name, role: data.role });
          setProfileError("");
        }
        setProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session?.user.id]);

  if (!supabase) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F4F7FC] px-4">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-6 text-sm leading-6 text-amber-800">
          The Academy sign-in service is not configured for this deployment. Please contact the administrator.
        </div>
      </main>
    );
  }

  if (authLoading || (session && profileLoading)) {
    return <main className="flex min-h-screen items-center justify-center bg-[#F4F7FC] text-sm font-semibold text-slate-500">Loading your Academy workspace…</main>;
  }

  if (!session) return <LoginScreen />;

  if (profileError || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F4F7FC] px-4">
        <div className="max-w-md rounded-2xl border border-rose-100 bg-white p-6 text-center shadow-sm">
          <p className="text-sm leading-6 text-rose-700">{profileError || "Your profile is unavailable."}</p>
          <button
            onClick={() => supabase.auth.signOut({ scope: "local" })}
            className="mt-4 rounded-xl bg-[#2B59A5] px-4 py-2.5 text-sm font-bold text-white"
          >
            Sign out
          </button>
        </div>
      </main>
    );
  }

  return (
    <KEAFDASDAAcademy
      userRole={profile.role}
      displayName={profile.display_name || session.user.email?.split("@")[0] || "Student"}
      supabaseClient={supabase}
      onSignOut={() => supabase.auth.signOut({ scope: "local" })}
    />
  );
}
