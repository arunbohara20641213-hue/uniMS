"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const FEE_TYPES = ["Tuition", "Lab", "Library", "Sports", "Other"];

export default function FeesDetail() {
  const { studentId } = useParams<{ studentId: string }>();
  const [data, setData] = useState<any>(null);
  const [chargeType, setChargeType] = useState("Tuition");
  const [chargeAmount, setChargeAmount] = useState(0);
  const [dueDate, setDueDate] = useState("");
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState("Cash");
  const [role, setRole] = useState("");

  async function load() {
    const res = await fetch(`/api/fees/${studentId}`);
    if (res.ok) setData(await res.json());
  }
  useEffect(() => { load(); }, [studentId]);
  useEffect(() => { fetch("/api/auth/me").then(r => r.json()).then(d => setRole(d.user?.role || "")); }, []);

  async function addCharge() {
    const res = await fetch("/api/fees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, type: chargeType, amount: chargeAmount, dueDate }),
    });
    if (res.ok) { setChargeAmount(0); load(); }
  }

  async function makePayment() {
    const res = await fetch(`/api/fees/${studentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "pay", date: new Date().toISOString().slice(0, 10), amount: payAmount, method: payMethod }),
    });
    if (res.ok) { setPayAmount(0); load(); }
  }

  if (!data) return <div className="page"><p style={{ opacity: 0.4 }}>Loading...</p></div>;
  const isPaid = data.balance <= 0.001;

  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <div className="breadcrumb">
        <Link href="/fees" className="link">Dashboard / Fees</Link> / {studentId}
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Finance</span>
          <h1>Fee Account</h1>
        </div>
        <div className="meta">{studentId}</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 24 }}>
        <div className="panel panel-slim" style={{ padding: 24, textAlign: 'center' }}>
          <div className="label" style={{ justifyContent: 'center' }}>Total Due</div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 600, marginTop: 4 }}>${data.totalDue.toLocaleString()}</div>
        </div>
        <div className="panel panel-slim" style={{ padding: 24, textAlign: 'center' }}>
          <div className="label" style={{ justifyContent: 'center' }}>Paid</div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 600, color: 'var(--evergreen)', marginTop: 4 }}>${data.totalPaid.toLocaleString()}</div>
        </div>
        <div className="panel panel-slim" style={{ padding: 24, textAlign: 'center' }}>
          <div className="label" style={{ justifyContent: 'center' }}>Balance</div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 600, color: isPaid ? 'var(--evergreen)' : 'var(--crimson)', marginTop: 4 }}>
            {isPaid ? "PAID" : `$${data.balance.toLocaleString()}`}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        {role === "Admin" && (
          <div className="panel panel-slim">
            <h2>Add Charge</h2>
            <select value={chargeType} onChange={e => setChargeType(e.target.value)} className="input" style={{ marginBottom: 12 }}>
              {FEE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <input type="number" placeholder="Amount" value={chargeAmount} onChange={e => setChargeAmount(Number(e.target.value))} className="input" style={{ marginBottom: 12 }} />
            <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="input" style={{ marginBottom: 12 }} />
            <button onClick={addCharge} className="btn btn-primary" style={{ width: '100%' }}>Add Charge</button>
          </div>
        )}
        <div className="panel panel-slim">
          <h2>Make Payment</h2>
          <input type="number" placeholder="Amount" value={payAmount} onChange={e => setPayAmount(Number(e.target.value))} className="input" style={{ marginBottom: 12 }} />
          <select value={payMethod} onChange={e => setPayMethod(e.target.value)} className="input" style={{ marginBottom: 12 }}>
            {["Cash", "Card", "Bank Transfer"].map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <button onClick={makePayment} className="btn btn-success" style={{ width: '100%' }}>Pay Now</button>
        </div>
      </div>

      <div className="panel panel-slim" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '24px 24px 12px' }}>
          <h2>Payment History</h2>
        </div>
        <table className="data-table">
          <thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Receipt</th><th>Notes</th></tr></thead>
          <tbody>
            {data.payments.length === 0 && <tr><td colSpan={5} style={{ padding: 16, textAlign: 'center', opacity: 0.4, fontSize: 13 }}>No payments recorded.</td></tr>}
            {data.payments.map((p: any, i: number) => (
              <tr key={i}>
                <td className="who">{p.date}</td>
                <td style={{ fontWeight: 500, color: 'var(--evergreen)' }}>+${p.amount.toFixed(2)}</td>
                <td>{p.method}</td>
                <td className="meta">{p.receiptNo}</td>
                <td className="meta">{p.notes || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 24 }}><Link href="/fees" className="link" style={{ fontSize: 13 }}>← Back to Fees</Link></div>
    </div>
  );
}
