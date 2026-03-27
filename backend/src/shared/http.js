export function ok(res, data, status = 200) {
  res.status(status).json({ success: true, data });
}

export function fail(res, message, status = 400, details = undefined) {
  res.status(status).json({ success: false, message, details });
}
