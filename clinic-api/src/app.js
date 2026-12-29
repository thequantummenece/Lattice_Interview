const express = require('express');
const app = express();
app.use(express.json());

app.use('/api/auth', require('./routes/auth.routes'));

app.use('/api/doctors', require('./routes/doctors.routes'));

app.use('/api/patients', require('./routes/patients.routes'));

app.use('/api/appointments', require('./routes/appointments.routes'));

app.use('/api/reports', require('./routes/reports.routes'));

app.use(require('./middleware/errorHandler'));

module.exports = app;
