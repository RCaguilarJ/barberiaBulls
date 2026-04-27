import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 4000);
const DATA_DIR = path.join(__dirname, 'data');
const APPOINTMENTS_FILE = path.join(DATA_DIR, 'appointments.json');
const DIST_DIR = path.join(__dirname, 'dist');

const app = express();

let writeQueue = Promise.resolve();

const ensureAppointmentsFile = async () => {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    await fs.access(APPOINTMENTS_FILE);
  } catch {
    await fs.writeFile(APPOINTMENTS_FILE, '[]\n', 'utf8');
  }
};

const parseAppointmentDateTime = (date, time) => {
  const [timePart, modifier] = String(time).split(' ');
  const [rawHours, minutes] = timePart.split(':').map(Number);

  let hours = rawHours;
  if (modifier === 'PM' && hours !== 12) {
    hours += 12;
  }
  if (modifier === 'AM' && hours === 12) {
    hours = 0;
  }

  const appointmentDate = new Date(`${date}T00:00:00`);
  appointmentDate.setHours(hours, minutes, 0, 0);
  return appointmentDate;
};

const sortAppointments = (appointments) =>
  [...appointments].sort(
    (a, b) =>
      parseAppointmentDateTime(a.date, a.time).getTime() -
      parseAppointmentDateTime(b.date, b.time).getTime(),
  );

const readAppointments = async () => {
  await ensureAppointmentsFile();

  try {
    const rawAppointments = await fs.readFile(APPOINTMENTS_FILE, 'utf8');
    const appointments = JSON.parse(rawAppointments);
    return Array.isArray(appointments) ? sortAppointments(appointments) : [];
  } catch {
    return [];
  }
};

const writeAppointments = async (appointments) => {
  writeQueue = writeQueue.then(() =>
    fs.writeFile(APPOINTMENTS_FILE, `${JSON.stringify(sortAppointments(appointments), null, 2)}\n`, 'utf8'),
  );

  return writeQueue;
};

const createAppointmentId = () => `appointment-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const normalizeAppointmentInput = (body) => {
  const clientName = typeof body?.clientName === 'string' ? body.clientName.trim() : '';
  const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
  const date = typeof body?.date === 'string' ? body.date.trim() : '';
  const time = typeof body?.time === 'string' ? body.time.trim() : '';
  const barberId = typeof body?.barberId === 'string' ? body.barberId.trim() : '';
  const serviceId = typeof body?.serviceId === 'string' ? body.serviceId.trim() : '';
  const addonIds = Array.isArray(body?.addonIds) ? body.addonIds.filter((id) => typeof id === 'string') : [];
  const totalPrice = Number(body?.totalPrice);

  if (!clientName || !phone || !date || !time || !serviceId || Number.isNaN(totalPrice)) {
    throw new Error('Datos de cita invalidos.');
  }

  return {
    clientName,
    phone,
    date,
    time,
    barberId,
    serviceId,
    addonIds,
    totalPrice,
  };
};

app.use(express.json());

app.get('/api/health', (_request, response) => {
  response.json({ ok: true });
});

app.get('/api/appointments', async (_request, response) => {
  const appointments = await readAppointments();
  response.json({ appointments });
});

app.post('/api/appointments', async (request, response) => {
  try {
    const normalizedAppointment = normalizeAppointmentInput(request.body);
    const appointments = await readAppointments();

    const appointment = {
      id: createAppointmentId(),
      ...normalizedAppointment,
      createdAt: new Date().toISOString(),
    };

    await writeAppointments([...appointments, appointment]);

    response.status(201).json({ appointment });
  } catch (error) {
    response.status(400).json({
      error: error instanceof Error ? error.message : 'No se pudo guardar la cita.',
    });
  }
});

app.use(express.static(DIST_DIR));

app.get('*', async (request, response, next) => {
  if (request.path.startsWith('/api/')) {
    return next();
  }

  try {
    await fs.access(path.join(DIST_DIR, 'index.html'));
    response.sendFile(path.join(DIST_DIR, 'index.html'));
  } catch {
    response.status(404).json({ error: 'Frontend no compilado. Ejecuta `npm run build`.' });
  }
});

ensureAppointmentsFile()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Barber backend listening on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('No se pudo iniciar el backend:', error);
    process.exit(1);
  });
