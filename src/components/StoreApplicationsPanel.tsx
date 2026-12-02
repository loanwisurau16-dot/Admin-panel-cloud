import React, { useCallback, useEffect, useState } from 'react';
import { CLOUDFLARE_API_BASE, getAdminToken } from '../cloudflareAuth';

type Application = {
  id: string; name: string; email: string; phone: string; cuisine?: string;
  address: string; upi_id?: string; latitude: number; longitude: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED'; created_at: string;
};

export function StoreApplicationsPanel() {
  const [rows, setRows] = useState<Application[]>([]);
  const [filter, setFilter] = useState<'PENDING' | 'ALL'>('PENDING');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const token = getAdminToken();
      if (!token) throw new Error('Admin session expired. Sign in again.');
      const res = await fetch(`${CLOUDFLARE_API_BASE}/api/admin/store-applications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || data.success !== true) throw new Error(data.message || 'Could not load applications.');
      setRows(Array.isArray(data.applications) ? data.applications : []);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load applications.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const review = async (app: Application, decision: 'APPROVE' | 'REJECT') => {
    const verb = decision === 'APPROVE' ? 'approve' : 'reject';
    if (!window.confirm(`Are you sure you want to ${verb} ${app.name}? ${decision === 'APPROVE' ? 'This creates their Store login account.' : 'They will need to submit a new application.'}`)) return;
    setBusyId(app.id); setError(''); setNotice('');
    try {
      const token = getAdminToken();
      if (!token) throw new Error('Admin session expired. Sign in again.');
      const res = await fetch(`${CLOUDFLARE_API_BASE}/api/admin/store-applications/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ application_id: app.id, decision }),
      });
      const data = await res.json();
      if (!res.ok || data.success !== true) throw new Error(data.message || 'Review action failed.');
      setNotice(data.message || `Application ${decision.toLowerCase()}d.`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Review action failed.'); }
    finally { setBusyId(''); }
  };

  const visible = rows.filter((r) => filter === 'ALL' || r.status === 'PENDING');
  return (
    <section className="panel-section active" id="panel-store-applications">
      <div className="card">
        <div className="card-title">
          <span>Store Partner Applications <small style={{ color: 'var(--text-muted)' }}>({visible.length})</small></span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select className="form-input" value={filter} onChange={(e) => setFilter(e.target.value as 'PENDING' | 'ALL')}>
              <option value="PENDING">Pending only</option><option value="ALL">All applications</option>
            </select>
            <button className="btn btn-secondary" onClick={() => void load()} disabled={loading}>Refresh</button>
          </div>
        </div>
        <p style={{ color: 'var(--text-muted)' }}>Review partner details before creating a Store login. Approval here creates the account; operational store approval remains a separate control.</p>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {notice && <div className="alert alert-success" role="status">{notice}</div>}
        {loading ? <p>Loading applications…</p> : visible.length === 0 ? <p>No {filter === 'PENDING' ? 'pending ' : ''}store applications found.</p> : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead><tr><th>Store</th><th>Contact</th><th>Address</th><th>UPI</th><th>Submitted</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>{visible.map((app) => (
                <tr key={app.id}>
                  <td><strong>{app.name}</strong><br/><small>{app.cuisine || 'Cuisine not set'}</small></td>
                  <td>{app.email}<br/>{app.phone}</td>
                  <td>{app.address}<br/><small>{Number(app.latitude).toFixed(5)}, {Number(app.longitude).toFixed(5)}</small></td>
                  <td>{app.upi_id || '—'}</td>
                  <td>{app.created_at ? new Date(app.created_at.replace(' ', 'T') + (app.created_at.endsWith('Z') ? '' : 'Z')).toLocaleString() : '—'}</td>
                  <td><span className="badge badge-info">{app.status}</span></td>
                  <td>{app.status === 'PENDING' ? (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-primary" disabled={!!busyId} onClick={() => void review(app, 'APPROVE')}>{busyId === app.id ? 'Working…' : 'Approve'}</button>
                      <button className="btn btn-danger" disabled={!!busyId} onClick={() => void review(app, 'REJECT')}>Reject</button>
                    </div>
                  ) : 'Reviewed'}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
