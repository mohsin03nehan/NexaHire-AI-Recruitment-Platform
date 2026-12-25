const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Resumes live on private disk storage, never behind a static/public route.
// Files get random names; the original name is only metadata. On Render's
// free tier this disk is ephemeral — Phase 7 deployment notes must call
// that out (object storage is the production upgrade path).
function uploadDir() {
  return process.env.RESUME_UPLOAD_DIR
    || path.join(__dirname, '..', 'uploads', 'resumes');
}

function ensureUploadDir() {
  const dir = uploadDir();
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function randomFileName() {
  return `${crypto.randomBytes(24).toString('hex')}.pdf`;
}

// Resolve a stored file name inside the uploads dir; basename() makes path
// traversal impossible even if a stored value were tampered with.
function resolveStoredFile(fileName) {
  const dir = path.resolve(uploadDir());
  const resolved = path.resolve(dir, path.basename(String(fileName || '')));
  if (!resolved.startsWith(dir + path.sep)) return null;
  return resolved;
}

async function extractPdfText(buffer) {
  try {
    const { PDFParse } = require('pdf-parse');
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      const pages = Array.isArray(result.pages)
        ? result.pages.map((page) => page.text || '').join('\n')
        : (result.text || '');
      return pages.replace(/\s+\n/g, '\n').trim().slice(0, 200000);
    } finally {
      if (typeof parser.destroy === 'function') await parser.destroy();
    }
  } catch {
    // A PDF that passes the magic-byte check but cannot be parsed still
    // uploads; Phase 6 AI analysis reports the missing text honestly.
    return '';
  }
}

module.exports = {
  uploadDir, ensureUploadDir, randomFileName, resolveStoredFile, extractPdfText,
};
