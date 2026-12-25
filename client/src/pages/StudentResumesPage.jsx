import { useEffect, useRef, useState } from 'react';
import { Download, FileText, Star, Trash2, Upload } from 'lucide-react';
import { downloadResume, resumeApi } from '../services/api.js';
import { formatDate } from '../components/JobBits.jsx';

function formatSize(bytes) {
  if (!bytes) return '0 KB';
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function StudentResumesPage() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileInput = useRef(null);

  async function load() {
    try {
      const data = await resumeApi.list();
      setResumes(data.resumes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function upload(file) {
    if (!file) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const data = await resumeApi.upload(file);
      setNotice(`Resume version ${data.resume.version} uploaded. It stays private and is only shared with recruiters you apply to.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  async function act(resume, action) {
    if (action === 'delete'
      && !window.confirm(`Delete resume version ${resume.version}? This cannot be undone.`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      if (action === 'primary') await resumeApi.setPrimary(resume.id);
      if (action === 'delete') await resumeApi.remove(resume.id);
      if (action === 'download') await downloadResume(resume);
      if (action !== 'download') await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">My resumes</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Upload PDF versions of your resume. Files are private — there is no public
          link, and only recruiters you apply to can download the attached version.
        </p>
      </div>

      {notice && <p className="rounded-card border border-verified/40 bg-verified-bg px-4 py-3 text-sm text-verified-text">{notice}</p>}
      {error && <p className="rounded-card border border-error/40 bg-error-bg px-4 py-3 text-sm text-error" role="alert">{error}</p>}

      <section
        className={`rounded-card border-2 border-dashed bg-card p-8 text-center shadow-card transition duration-state ease-out ${dragging ? 'border-primary bg-primary-container/40' : 'border-line'}`}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          upload(event.dataTransfer.files[0]);
        }}
      >
        <Upload size={28} className="mx-auto text-primary" />
        <h2 className="mt-3 font-heading text-lg font-semibold">Upload a PDF resume</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted">
          Drag and drop a PDF here, or choose a file. Maximum size 5MB.
          Each upload becomes a new version.
        </p>
        <input
          ref={fileInput}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(event) => upload(event.target.files[0])}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => fileInput.current && fileInput.current.click()}
          className="btn-primary mt-4"
        >
          {busy ? 'Working…' : 'Choose PDF'}
        </button>
      </section>

      {loading ? (
        <p className="text-muted">Loading your resumes…</p>
      ) : resumes.length === 0 ? (
        <section className="rounded-card border border-line bg-card p-8 text-center shadow-card">
          <FileText size={28} className="mx-auto text-primary" />
          <h2 className="mt-3 font-heading text-lg font-semibold">No resumes yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Upload your first PDF resume so you can attach it when you apply.
          </p>
        </section>
      ) : (
        <ul className="space-y-3">
          {resumes.map((resume) => (
            <li key={resume.id} className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-heading text-base font-semibold">{resume.originalName}</h2>
                    <span className="rounded-pill bg-canvas px-2.5 py-0.5 text-xs font-semibold text-muted">
                      Version {resume.version}
                    </span>
                    {resume.isPrimary && (
                      <span className="inline-flex items-center gap-1 rounded-pill bg-verified-bg px-2.5 py-0.5 text-xs font-semibold text-verified-text">
                        <Star size={12} /> Primary
                      </span>
                    )}
                  </div>
                  <p className="metric mt-1 text-sm text-muted">
                    {formatSize(resume.size)} · Uploaded {formatDate(resume.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!resume.isPrimary && (
                    <button type="button" disabled={busy} onClick={() => act(resume, 'primary')} className="btn-secondary">
                      <Star size={15} className="mr-1.5" /> Make primary
                    </button>
                  )}
                  <button type="button" disabled={busy} onClick={() => act(resume, 'download')} className="btn-secondary">
                    <Download size={15} className="mr-1.5" /> Download
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => act(resume, 'delete')}
                    className="btn-secondary text-error hover:border-error/40 hover:text-error"
                  >
                    <Trash2 size={15} className="mr-1.5" /> Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
