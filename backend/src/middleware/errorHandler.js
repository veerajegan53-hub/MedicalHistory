/* Central error handler - never leaks stack traces or internals to clients */
function errorHandler(err, req, res, next) {
  console.error(err); // full detail only in server logs

  if (err.code === '23505') {
    return res.status(409).json({ error: 'A record with these details already exists.' });
  }
  if (err.name === 'MulterError') {
    return res.status(400).json({ error: 'File upload failed: ' + err.message });
  }
  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }

  return res.status(500).json({ error: 'Something went wrong on our end. Please try again.' });
}

module.exports = errorHandler;
