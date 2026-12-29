const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
};

const SIGNATURES = {
  'application/pdf': Buffer.from('%PDF'),
  'image/jpeg': Buffer.from([0xff, 0xd8, 0xff]),
  'image/png': Buffer.from([0x89, 0x50, 0x4e, 0x47]),
};

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomUUID() + ext);
  },
});

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  const exts = ALLOWED[file.mimetype];
  if (!exts || !exts.includes(ext)) {
    const err = new Error('only PDF, JPG, JPEG and PNG files are allowed');
    err.status = 400;
    return cb(err);
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

function uploadSingle(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'file must be 5 MB or smaller' });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'upload exactly one file in the "file" field' });
    }
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  });
}

// The extension and mimetype come from the client, so check the first bytes of the file too.
async function checkFileContent(req, res, next) {
  if (!req.file) return next();
  const expected = SIGNATURES[req.file.mimetype];
  const actual = Buffer.alloc(expected.length);
  const handle = await fs.promises.open(req.file.path);
  try {
    await handle.read(actual, 0, actual.length, 0);
  } finally {
    await handle.close();
  }
  if (!actual.equals(expected)) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: 'file content does not match its type' });
  }
  next();
}

module.exports = { uploadSingle, checkFileContent, UPLOAD_DIR };