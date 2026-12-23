import { useEffect, useState } from 'react';
import { api, send } from './api';

const navigation = [
  { id: 'dashboard', label: 'Overview', mark: '⌂' },
  { id: 'resources', label: 'Resources', mark: '▦' },
  { id: 'bookings', label: 'Bookings', mark: '▣' },
  { id: 'emergencies', label: 'Emergency reports', mark: '!' },
  { id: 'maintenance', label: 'Maintenance', mark: '⚒' },
];

const emptyData = { stats: {}, resources: [], bookings: [], reports: [], requests: [], staff: [] };

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

function titleCase(value = '') {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function Status({ value }) {
  return <span className={`status status-${String(value || '').toLowerCase()}`}>{titleCase(value || 'Unknown')}</span>;
}

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function Empty({ children = 'Nothing to show yet.' }) {
  return <div className="empty"><span className="empty-mark">—</span><p>{children}</p></div>;
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const result = await send(`/auth/${mode}`, 'POST', values);
      localStorage.setItem('smart-campus-token', result.token);
      onAuthenticated(result.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div className="brand-lockup"><div className="brand-icon">SC</div><div><strong>Smart Campus</strong><small>Campus operations portal</small></div></div>
        <div className="auth-copy">
          <p className="eyebrow">UNIVERSITY RESOURCE PORTAL</p>
          <h1>{mode === 'login' ? 'Welcome back.' : 'Create your account.'}</h1>
          <p>{mode === 'login' ? 'Sign in to manage resources, bookings and campus requests.' : 'Student accounts can register here. Other demo roles are created by the seed script.'}</p>
        </div>
        <form className="stack-form" onSubmit={submit}>
          {mode === 'register' && <Field label="Full name"><input name="name" autoComplete="name" placeholder="Your full name" minLength="2" required /></Field>}
          <Field label="Email address"><input name="email" type="email" autoComplete="email" placeholder="name@university.edu" required /></Field>
          <Field label="Password"><input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 6 characters" minLength="6" required /></Field>
          {error && <div className="alert error">{error}</div>}
          <button className="button primary full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
        <p className="auth-switch">{mode === 'login' ? 'New to the portal?' : 'Already have an account?'} <button className="text-button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
        <div className="demo-note"><strong>Demo accounts</strong><span>admin@campus.edu · teacher@campus.edu</span><span>student@campus.edu · staff@campus.edu</span><small>Password: Campus@123 (run the backend seed script first)</small></div>
      </section>
      <aside className="auth-aside"><div className="aside-content"><span className="aside-kicker">ONE CAMPUS. ONE WORKSPACE.</span><h2>Make everyday campus operations simpler.</h2><p>A lightweight academic project for managing shared resources, bookings and campus service requests.</p><div className="aside-rule"/><div className="aside-points"><span>01 <b>Resource booking</b></span><span>02 <b>Request tracking</b></span><span>03 <b>Role-based access</b></span></div></div><span className="aside-footer">SMART CAMPUS · ACADEMIC DEMONSTRATION</span></aside>
    </main>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [tokenReady, setTokenReady] = useState(false);
  const [page, setPage] = useState('dashboard');
  const [data, setData] = useState(emptyData);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('smart-campus-token');
    if (!token) {
      setTokenReady(true);
      return;
    }
    api('/auth/me')
      .then((result) => setUser(result.user))
      .catch(() => {
        localStorage.removeItem('smart-campus-token');
        setUser(null);
      })
      .finally(() => setTokenReady(true));
  }, []);

  async function loadData() {
    if (!user) return;
    setLoading(true);
    const requests = [
      api('/dashboard').catch(() => ({ stats: {} })),
      api('/resources').catch(() => ({ resources: [] })),
      api('/bookings').catch(() => ({ bookings: [] })),
      api('/emergencies').catch(() => ({ reports: [] })),
      api('/maintenance').catch(() => ({ requests: [] })),
      user.role === 'admin' ? api('/maintenance/staff').catch(() => ({ staff: [] })) : Promise.resolve({ staff: [] }),
    ];
    const [dashboard, resources, bookings, emergencies, maintenance, staff] = await Promise.all(requests);
    setData({
      stats: dashboard.stats || {},
      resources: resources.resources || [],
      bookings: bookings.bookings || [],
      reports: emergencies.reports || [],
      requests: maintenance.requests || [],
      staff: staff.staff || [],
    });
    setLoading(false);
  }

  useEffect(() => {
    if (user) loadData();
  }, [user, page]);

  useEffect(() => {
    const expired = () => {
      setUser(null);
      setData(emptyData);
      setNotice('Your session expired. Please sign in again.');
    };
    window.addEventListener('campus-session-expired', expired);
    return () => window.removeEventListener('campus-session-expired', expired);
  }, []);

  async function act(action, successMessage) {
    setNotice('');
    try {
      await action();
      setNotice(successMessage);
      await loadData();
    } catch (error) {
      setNotice(error.message);
    }
  }

  function logout() {
    localStorage.removeItem('smart-campus-token');
    setUser(null);
    setData(emptyData);
    setPage('dashboard');
    setNotice('');
  }

  if (!tokenReady) return <div className="boot-screen">Loading Smart Campus…</div>;
  if (!user) return <AuthScreen onAuthenticated={setUser} />;

  const currentPage = navigation.find((item) => item.id === page)?.label || 'Overview';

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand-lockup sidebar-brand"><div className="brand-icon">SC</div><div><strong>Smart Campus</strong><small>Operations portal</small></div></div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav">
          {navigation.map((item) => <button key={item.id} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => { setPage(item.id); setNotice(''); }}><span className="nav-mark">{item.mark}</span>{item.label}</button>)}
        </nav>
        <div className="sidebar-bottom"><div className="demo-label"><span className="live-dot"/> Academic demo</div><div className="user-mini"><div className="avatar">{user.name?.charAt(0)?.toUpperCase() || 'U'}</div><div className="user-mini-copy"><strong>{user.name}</strong><small>{titleCase(user.role)}</small></div><button className="logout-icon" onClick={logout} title="Sign out" aria-label="Sign out">↗</button></div></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div><span className="breadcrumb">CAMPUS /</span><strong>{currentPage}</strong></div><div className="topbar-right"><span className="today-label">{new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}</span><span className="role-pill">{titleCase(user.role)}</span></div></header>
        <div className="content-wrap">
          {notice && <div className={`alert ${/could not|invalid|failed|already|must|only|not found|permission|error/i.test(notice) ? 'error' : 'success'}`}><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
          {loading && <div className="loading-line">Refreshing campus data…</div>}
          {page === 'dashboard' && <Dashboard data={data} user={user} onNavigate={setPage} />}
          {page === 'resources' && <Resources data={data} user={user} act={act} />}
          {page === 'bookings' && <Bookings data={data} user={user} act={act} />}
          {page === 'emergencies' && <Emergencies data={data} user={user} act={act} />}
          {page === 'maintenance' && <MaintenancePage data={data} user={user} act={act} />}
          <footer className="page-footer"><span>SMART CAMPUS MANAGEMENT SYSTEM</span><span>Academic demonstration project</span></footer>
        </div>
      </main>
    </div>
  );
}

function PageHeading({ eyebrow, title, description }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div></div>;
}

function Dashboard({ data, user, onNavigate }) {
  const stats = data.stats || {};
  const cards = [
    { label: 'Campus resources', value: stats.resources ?? 0, sub: 'Available in catalogue', page: 'resources', mark: '▦' },
    { label: 'My bookings', value: stats.bookings ?? 0, sub: `${stats.pendingBookings ?? 0} awaiting review`, page: 'bookings', mark: '▣' },
    { label: 'Emergency reports', value: stats.emergencies ?? 0, sub: `${stats.openEmergencies ?? 0} still open`, page: 'emergencies', mark: '!' },
    { label: 'Maintenance requests', value: stats.maintenance ?? 0, sub: `${stats.openMaintenance ?? 0} still open`, page: 'maintenance', mark: '⚒' },
  ];
  return <>
    <PageHeading eyebrow="CAMPUS OVERVIEW" title={`Good day, ${user.name.split(' ')[0]}.`} description="Here is a quick look at campus resources and service activity." />
    <section className="stats-grid">{cards.map((card) => <button key={card.label} className="stat-card" onClick={() => onNavigate(card.page)}><div className="stat-top"><span>{card.label}</span><span className="stat-mark">{card.mark}</span></div><strong className="stat-number">{card.value}</strong><span className="stat-sub">{card.sub}</span></button>)}</section>
    <section className="dashboard-lower"><div className="panel welcome-panel"><div className="panel-eyebrow">YOUR WORKSPACE</div><h2>Everything important, in one place.</h2><p>Use the workspace to find campus resources, request a booking, report a simulated emergency or submit a maintenance request.</p><div className="quick-links">{navigation.slice(1).map((item) => <button key={item.id} onClick={() => onNavigate(item.id)}><span>{item.mark}</span>{item.label}<b>→</b></button>)}</div></div><div className="panel role-panel"><div className="panel-eyebrow">ACCOUNT</div><div className="role-heading"><div className="avatar large">{user.name.charAt(0).toUpperCase()}</div><div><h3>{user.name}</h3><span className="role-pill">{titleCase(user.role)}</span></div></div><div className="account-row"><span>Email address</span><strong>{user.email}</strong></div><div className="account-row"><span>Access level</span><strong>{titleCase(user.role)}</strong></div><div className="account-note">Your available actions depend on your campus role.</div></div></section>
    <div className="disclaimer-strip"><strong>Simulation notice</strong><span>Emergency reports are for academic demonstration only and do not contact real emergency services.</span></div>
  </>;
}

function Resources({ data, user, act }) {
  return <>
    <PageHeading eyebrow="CAMPUS CATALOGUE" title="Resources" description="Browse shared campus equipment, rooms and facilities." />
    {user.role === 'admin' && <section className="panel form-panel"><div className="panel-heading"><div><h2>Add a resource</h2><p>Register a new room or equipment item.</p></div></div><form className="form-grid" onSubmit={(event) => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); act(() => send('/resources', 'POST', values), 'Resource added successfully.'); event.currentTarget.reset(); }}><Field label="Resource name"><input name="name" placeholder="e.g. Projector B" required /></Field><Field label="Category"><select name="category" defaultValue="projector"><option value="classroom">Classroom</option><option value="projector">Projector</option><option value="laptop">Laptop</option><option value="lab_equipment">Lab equipment</option><option value="other">Other</option></select></Field><Field label="Location"><input name="location" placeholder="Building · Room" /></Field><Field label="Quantity"><input name="quantity" type="number" min="1" defaultValue="1" required /></Field><div className="form-action"><button className="button primary">Add resource</button></div></form></section>}
    <section className="panel list-panel"><div className="panel-heading"><div><h2>Resource directory</h2><p>{data.resources.length} resource entries</p></div><span className="subtle-tag">CAMPUS-WIDE</span></div>{data.resources.length ? <div className="resource-grid">{data.resources.map((item) => <article className="resource-card" key={item._id}><div className="resource-icon">{item.category === 'projector' ? '▣' : item.category === 'laptop' ? '▤' : item.category === 'classroom' ? '▦' : '◇'}</div><div className="resource-main"><h3>{item.name}</h3><span className="resource-category">{titleCase(item.category)}</span><p>{item.location || 'Location not specified'}</p><div className="resource-bottom"><span>{item.quantity} {item.quantity === 1 ? 'unit' : 'units'}</span><Status value={item.status} /></div></div>{user.role === 'admin' && <button className="remove-button" title="Delete resource" onClick={() => { if (window.confirm(`Delete ${item.name}?`)) act(() => api(`/resources/${item._id}`, { method: 'DELETE' }), 'Resource deleted.'); }}>×</button>}</article>)}</div> : <Empty>No resources have been added yet.</Empty>}</section>
  </>;
}

function Bookings({ data, user, act }) {
  const canReview = ['admin', 'teacher'].includes(user.role);
  return <>
    <PageHeading eyebrow="RESOURCE SCHEDULING" title="Bookings" description="Request a resource for a time slot and follow its approval status." />
    {['student', 'teacher'].includes(user.role) && <section className="panel form-panel"><div className="panel-heading"><div><h2>New booking request</h2><p>Choose a resource and requested time.</p></div></div>{data.resources.length ? <form className="form-grid" onSubmit={(event) => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); act(() => send('/bookings', 'POST', values), 'Booking request submitted.'); event.currentTarget.reset(); }}><Field label="Resource"><select name="resource" required defaultValue=""><option value="" disabled>Select a resource</option>{data.resources.filter((item) => item.status === 'available').map((item) => <option key={item._id} value={item._id}>{item.name} · {item.location}</option>)}</select></Field><Field label="Purpose"><input name="purpose" placeholder="Why do you need it?" required /></Field><Field label="Start time"><input name="startTime" type="datetime-local" required /></Field><Field label="End time"><input name="endTime" type="datetime-local" required /></Field><div className="form-action"><button className="button primary">Submit request</button></div></form> : <Empty>Add resources before creating a booking.</Empty>}</section>}
    <section className="panel list-panel"><div className="panel-heading"><div><h2>Booking requests</h2><p>{data.bookings.length} records</p></div><span className="subtle-tag">TIME-SLOT REQUESTS</span></div>{data.bookings.length ? <div className="table-wrap"><table><thead><tr><th>Resource</th><th>Requested by</th><th>Schedule</th><th>Purpose</th><th>Status</th>{canReview && <th>Action</th>}</tr></thead><tbody>{data.bookings.map((booking) => <tr key={booking._id}><td><strong>{booking.resource?.name || 'Deleted resource'}</strong><small>{booking.resource?.location || ''}</small></td><td>{booking.user?.name || 'User'}</td><td>{formatDate(booking.startTime)}<small>to {formatDate(booking.endTime)}</small></td><td>{booking.purpose}</td><td><Status value={booking.status} /></td>{canReview && <td>{booking.status === 'pending' ? <div className="actions"><button className="mini-button approve" onClick={() => act(() => send(`/bookings/${booking._id}/status`, 'PATCH', { status: 'approved' }), 'Booking approved.')}>Approve</button><button className="mini-button reject" onClick={() => act(() => send(`/bookings/${booking._id}/status`, 'PATCH', { status: 'rejected' }), 'Booking rejected.')}>Reject</button></div> : '—'}</td>}</tr>)}</tbody></table></div> : <Empty>No booking requests yet.</Empty>}</section>
  </>;
}

function Emergencies({ data, user, act }) {
  const canUpdate = ['admin', 'staff'].includes(user.role);
  return <>
    <PageHeading eyebrow="SIMULATED REPORTING" title="Emergency reports" description="Submit a campus incident report and follow its progress." />
    <div className="disclaimer-strip warning"><strong>Academic simulation only</strong><span>Submitting a report does not contact emergency services or dispatch responders.</span></div>
    <section className="panel form-panel"><div className="panel-heading"><div><h2>Submit a report</h2><p>Provide a category, location and short description.</p></div></div><form className="form-grid" onSubmit={(event) => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); act(() => send('/emergencies', 'POST', values), 'Simulated emergency report submitted.'); event.currentTarget.reset(); }}><Field label="Category"><select name="category" defaultValue="safety"><option value="medical">Medical</option><option value="fire">Fire</option><option value="safety">Safety concern</option><option value="electrical">Electrical</option><option value="other">Other</option></select></Field><Field label="Priority"><select name="priority" defaultValue="medium"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></Field><Field label="Location"><input name="location" placeholder="Building and room" required /></Field><Field label="Description"><input name="description" placeholder="Describe what happened" required /></Field><div className="form-action"><button className="button primary">Submit simulated report</button></div></form></section>
    <section className="panel list-panel"><div className="panel-heading"><div><h2>Submitted reports</h2><p>{data.reports.length} reports</p></div></div>{data.reports.length ? <div className="record-list">{data.reports.map((report) => <article className="record-card" key={report._id}><div className="record-priority">{report.priority?.toUpperCase()}</div><div className="record-content"><div className="record-title-row"><h3>{titleCase(report.category)} report</h3><Status value={report.status} /></div><p>{report.description}</p><div className="record-meta"><span>{report.location}</span><span>Reported by {report.reportedBy?.name || 'User'}</span><span>{formatDate(report.createdAt)}</span></div></div>{canUpdate && report.status !== 'resolved' && <button className="mini-button approve" onClick={() => act(() => send(`/emergencies/${report._id}/status`, 'PATCH', { status: report.status === 'submitted' ? 'in_progress' : 'resolved' }), 'Report status updated.')}>{report.status === 'submitted' ? 'Start review' : 'Resolve'}</button>}</article>)}</div> : <Empty>No emergency reports have been submitted.</Empty>}</section>
  </>;
}

function MaintenancePage({ data, user, act }) {
  return <>
    <PageHeading eyebrow="CAMPUS SERVICES" title="Maintenance" description="Submit a repair request and track its assignment and progress." />
    {user.role !== 'staff' && <section className="panel form-panel"><div className="panel-heading"><div><h2>New maintenance request</h2><p>Describe the issue and where it needs attention.</p></div></div><form className="form-grid" onSubmit={(event) => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); act(() => send('/maintenance', 'POST', values), 'Maintenance request submitted.'); event.currentTarget.reset(); }}><Field label="Issue title"><input name="title" placeholder="e.g. Projector not turning on" required /></Field><Field label="Location"><input name="location" placeholder="Building · Room" required /></Field><Field label="Description"><input name="description" placeholder="Describe the issue" required /></Field><div className="form-action"><button className="button primary">Submit request</button></div></form></section>}
    <section className="panel list-panel"><div className="panel-heading"><div><h2>Maintenance requests</h2><p>{data.requests.length} requests</p></div></div>{data.requests.length ? <div className="record-list">{data.requests.map((request) => <article className="record-card" key={request._id}><div className="record-icon">⚒</div><div className="record-content"><div className="record-title-row"><h3>{request.title}</h3><Status value={request.status} /></div><p>{request.description}</p><div className="record-meta"><span>{request.location}</span><span>Requested by {request.requestedBy?.name || 'User'}</span><span>{request.assignedTo ? `Assigned to ${request.assignedTo.name}` : 'Not assigned'}</span></div></div>{user.role === 'admin' && <div className="maintenance-actions"><select aria-label="Assign staff" defaultValue={request.assignedTo?._id || ''} onChange={(event) => { if (event.target.value) act(() => send(`/maintenance/${request._id}`, 'PATCH', { assignedTo: event.target.value }), 'Maintenance request assigned.'); }}><option value="">Assign staff…</option>{data.staff.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}</select><select aria-label="Update maintenance status" value={request.status} onChange={(event) => act(() => send(`/maintenance/${request._id}`, 'PATCH', { status: event.target.value }), 'Maintenance status updated.')}><option value="pending">Pending</option><option value="assigned">Assigned</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select></div>}{user.role === 'staff' && request.status !== 'completed' && <button className="mini-button approve" onClick={() => act(() => send(`/maintenance/${request._id}`, 'PATCH', { status: request.status === 'assigned' ? 'in_progress' : 'completed' }), 'Maintenance status updated.')}>{request.status === 'assigned' ? 'Start task' : 'Complete task'}</button>}</article>)}</div> : <Empty>No maintenance requests yet.</Empty>}</section>
  </>;
}

export default App;
