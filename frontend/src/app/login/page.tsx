"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      const d = await res.json();
      setError(d.error || "Login failed");
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--paper)'
    }}>
      <div className="panel panel-slim" style={{ width: 380, padding: 40 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div className="brand" style={{ justifyContent: 'center', fontSize: 22, marginBottom: 8 }}>
            <span className="brand-mark" style={{ width: 32, height: 32, fontSize: 13 }}>A</span>
            Atrium
          </div>
          <div className="label" style={{ justifyContent: 'center' }}>University Management</div>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <p style={{
            fontSize: 12.5, color: 'var(--crimson)', marginBottom: 16,
            padding: '8px 12px', background: 'rgba(140,58,58,0.08)', borderRadius: 2
          }}>{error}</p>}

          <div style={{ marginBottom: 16 }}>
            <label>Email</label>
            <input type="text" value={email} onChange={e => setEmail(e.target.value)}
              className="input" placeholder="admin / faculty1 / student1" required autoFocus />
          </div>
          <div style={{ marginBottom: 24 }}>
            <label>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              className="input" placeholder="admin123 / faculty123 / student123" required />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div style={{ marginTop: 24, fontSize: 11.5, opacity: 0.4, textAlign: 'center' }}>
          <div style={{ fontWeight: 500, marginBottom: 4 }}>Demo accounts</div>
          <div>admin / admin123 · faculty1 / faculty123</div>
          <div>student1 / student123 · student2 / student123</div>
        </div>
      </div>
    </div>
  );
}
