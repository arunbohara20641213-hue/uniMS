"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Fees } from "@/lib/types";

export default function FeesPage() {
  const [fees, setFees] = useState<Fees[]>([]);
  useEffect(() => { fetch("/api/fees").then(r => r.json()).then(setFees); }, []);

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link href="/" className="link">Dashboard</Link> / Fees
      </div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Finance</span>
          <h1>Fee Accounts</h1>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Student ID</th><th>Total Due</th><th>Paid</th><th>Balance</th><th>Payments</th><th>Status</th></tr></thead>
          <tbody>
            {fees.map(f => {
              const totalDue = f.structure.tuitionFee + f.structure.labFee + f.structure.libraryFee + f.structure.sportsFee + f.structure.otherFees;
              const totalPaid = f.payments.reduce((s, p) => s + p.amount, 0);
              const balance = totalDue - totalPaid;
              return (
                <tr key={f.studentId}>
                  <td><Link href={`/fees/${f.studentId}`} className="link">{f.studentId}</Link></td>
                  <td style={{ fontWeight: 500 }}>${totalDue.toLocaleString()}</td>
                  <td style={{ color: 'var(--evergreen)', fontWeight: 500 }}>${totalPaid.toLocaleString()}</td>
                  <td style={{ fontWeight: 500 }}>${balance.toLocaleString()}</td>
                  <td>{f.payments.length}</td>
                  <td>{balance <= 0.001 ? <span className="pill">PAID</span> : <span className="pill warn">OWING ${balance.toLocaleString()}</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {fees.length === 0 && <p style={{ padding: 24, textAlign: 'center', opacity: 0.4, fontSize: 13 }}>No fee accounts. Add a charge for a student to create one.</p>}
      </div>
    </div>
  );
}
