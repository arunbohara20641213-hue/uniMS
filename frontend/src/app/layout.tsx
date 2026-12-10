"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import "./globals.css";

const allLinks = [
  { href: "/", label: "Dashboard", roles: ["Admin", "Faculty", "Student"] },
  { href: "/students", label: "Students", roles: ["Admin", "Faculty"] },
  { href: "/faculty", label: "Faculty", roles: ["Admin"] },
  { href: "/courses", label: "Courses", roles: ["Admin", "Faculty", "Student"] },
  { href: "/departments", label: "Departments", roles: ["Admin", "Faculty"] },
  { href: "/enrollments", label: "Enrollments", roles: ["Admin", "Faculty"] },
  { href: "/gradebooks", label: "GradeBooks", roles: ["Admin", "Faculty", "Student"] },
  { href: "/transcript", label: "Transcript", roles: ["Admin", "Student"] },
  { href: "/attendance", label: "Attendance", roles: ["Admin", "Faculty", "Student"] },
  { href: "/timetable", label: "Timetable", roles: ["Admin", "Faculty", "Student"] },
  { href: "/exams", label: "Exams", roles: ["Admin", "Faculty", "Student"] },
  { href: "/notifications", label: "Notifications", roles: ["Student"] },
  { href: "/notifications/manage", label: "Announcements", roles: ["Admin", "Faculty"] },
  { href: "/fees", label: "Fees", roles: ["Admin", "Student"] },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<{ id: string; name: string; role: string } | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => { setUser(d.user); setLoaded(true); });
  }, []);

  const isLoginPage = pathname === "/login";
  const navLinks = user ? allLinks.filter((l) => l.roles.includes(user.role)) : [];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (!loaded && !isLoginPage) {
    return (
      <html lang="en">
        <head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet" />
        </head>
        <body>
          <header className="topbar">
            <nav className="topbar-inner">
              <div className="brand"><span className="brand-mark">A</span> Atrium</div>
            </nav>
          </header>
          <div className="page"><p style={{ opacity: 0.3, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>Loading...</p></div>
        </body>
      </html>
    );
  }

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body>
        {!isLoginPage && (
          <header className="topbar">
            <nav className="topbar-inner">
              <div className="brand"><span className="brand-mark">A</span> Atrium</div>
              <div className="nav-links">
                {navLinks.map((l) => (
                  <a key={l.href} href={l.href} className={pathname === l.href || pathname.startsWith(l.href + "/") ? "active" : ""}>{l.label}</a>
                ))}
              </div>
              {user && (
                <div className="nav-user">
                  <span>{user.name} ({user.role})</span>
                  <div className="avatar">{user.name.charAt(0)}</div>
                  <button onClick={handleLogout} style={{
                    background: 'none', border: '1px solid rgba(246,244,238,0.25)', borderRadius: 2,
                    color: 'rgba(246,244,238,0.7)', fontSize: 11.5, fontFamily: "'IBM Plex Mono', monospace",
                    padding: '4px 10px', cursor: 'pointer', transition: 'color .15s'
                  }} onMouseOver={e => (e.target as HTMLElement).style.color = 'var(--paper-2)'}
                    onMouseOut={e => (e.target as HTMLElement).style.color = 'rgba(246,244,238,0.7)'}>
                    Logout
                  </button>
                </div>
              )}
            </nav>
          </header>
        )}
        {children}
      </body>
    </html>
  );
}
